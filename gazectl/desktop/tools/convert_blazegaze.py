"""Convert WebEyeTrack's BlazeGaze (TensorFlow.js) to ONNX for onnxruntime on CPU.

Run:  python -m tools.convert_blazegaze <dir with model.json + group1-shard1of1.bin> [out.onnx]

Source: github.com/RedForestAI/WebEyeTrack (MIT licence, Davalos et al. 2025),
js/examples/minimal-example/public/web/. BlazeGaze is a ~150k-parameter BlazeFace-style
CNN over a 128x512 eye-region strip plus a small MLP that also takes the head direction
and 3D face position. It was trained on MPIIFaceGaze, so scoring it on MPIIFaceGaze is
optimistic (it has seen those faces); see tools/dataset_eval.py.

We avoid installing TensorFlow (~500 MB) just to convert: the tfjs topology is a short
list of standard layers, rebuilt here 1:1 as an ONNX graph (NCHW inside, NHWC input).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np


def convert(src: Path, out: Path) -> None:
    import onnx
    from onnx import TensorProto, helper, numpy_helper

    m = json.loads((src / "model.json").read_text())
    man = m["weightsManifest"][0]
    raw = b"".join((src / p).read_bytes() for p in man["paths"])
    W, off = {}, 0
    for w in man["weights"]:
        n = int(np.prod(w["shape"])) if w["shape"] else 1
        W[w["name"]] = np.frombuffer(raw, np.float32, n, off).reshape(w["shape"]); off += 4 * n

    nodes, inits = [], []

    def const(name, arr):
        inits.append(numpy_helper.from_array(np.ascontiguousarray(arr, np.float32), name))
        return name

    topo = m["modelTopology"]
    outer = topo.get("model_config", topo)["config"]["layers"]
    enc = next(L for L in outer if L["name"] == "cnn_encoder")["config"]["layers"]
    mlp = next(L for L in outer if L["name"] == "gaze_mlp")["config"]["layers"]

    # image: NHWC float 0..1 -> NCHW
    nodes.append(helper.make_node("Transpose", ["image"], ["input_1"], perm=[0, 3, 1, 2]))
    for L in enc[1:]:
        c, name, kind = L["config"], L["name"], L["class_name"]
        srcs = [x[0] for x in L["inbound_nodes"][0]]
        act = c.get("activation", "linear")
        o = name if act == "linear" else name + "_pre"
        if kind == "Conv2D":
            k = W[f"{name}/kernel"].transpose(3, 2, 0, 1)
            nodes.append(helper.make_node("Conv", [srcs[0], const(name + "_w", k), const(name + "_b", W[f"{name}/bias"])],
                                          [o], strides=c["strides"], auto_pad="SAME_UPPER" if c["padding"] == "same" else "VALID",
                                          kernel_shape=c["kernel_size"]))
        elif kind == "DepthwiseConv2D":
            k = W[f"{name}/depthwise_kernel"]                 # kh, kw, C, 1
            C = k.shape[2]
            nodes.append(helper.make_node("Conv", [srcs[0], const(name + "_w", k.transpose(2, 3, 0, 1)),
                                                   const(name + "_b", W[f"{name}/bias"])],
                                          [o], strides=c["strides"], group=C, kernel_shape=c["kernel_size"],
                                          auto_pad="SAME_UPPER" if c["padding"] == "same" else "VALID"))
        elif kind == "MaxPooling2D":
            nodes.append(helper.make_node("MaxPool", srcs, [o], kernel_shape=c.get("pool_size", [2, 2]),
                                          strides=c["strides"]))
        elif kind == "Add":
            nodes.append(helper.make_node("Add", srcs, [o]))
        elif kind == "Activation":
            nodes.append(helper.make_node("Relu", srcs, [name])); continue
        elif kind == "BatchNormalization":
            nodes.append(helper.make_node(
                "BatchNormalization",
                [srcs[0], const(name + "_g", W[f"{name}/gamma"]), const(name + "_be", W[f"{name}/beta"]),
                 const(name + "_m", W[f"{name}/moving_mean"]), const(name + "_v", W[f"{name}/moving_variance"])],
                [o], epsilon=float(c.get("epsilon", 1e-3))))
        elif kind == "Flatten":
            # Keras flattens NHWC: go back to that order first or the MLP reads garbage.
            nodes.append(helper.make_node("Transpose", srcs, [name + "_nhwc"], perm=[0, 2, 3, 1]))
            nodes.append(helper.make_node("Flatten", [name + "_nhwc"], [o]))
        else:
            raise ValueError(f"unsupported layer {kind}")
        if act == "relu":
            nodes.append(helper.make_node("Relu", [o], [name]))
        elif act != "linear":
            raise ValueError(act)

    nodes.append(helper.make_node("Concat", ["embedding", "head_vector", "face_origin_3d"], ["feature_concat"], axis=1))
    prev = "feature_concat"
    for L in mlp:
        if L["class_name"] != "Dense":
            continue
        name = L["name"]
        nodes.append(helper.make_node("Gemm", [prev, const(name + "_w", W[f"{name}/kernel"]), const(name + "_b", W[f"{name}/bias"])],
                                      [name + ("_pre" if L["config"]["activation"] == "relu" else "")]))
        if L["config"]["activation"] == "relu":
            nodes.append(helper.make_node("Relu", [name + "_pre"], [name]))
        prev = name

    g = helper.make_graph(
        nodes, "blazegaze",
        [helper.make_tensor_value_info("image", TensorProto.FLOAT, [None, 128, 512, 3]),
         helper.make_tensor_value_info("head_vector", TensorProto.FLOAT, [None, 3]),
         helper.make_tensor_value_info("face_origin_3d", TensorProto.FLOAT, [None, 3])],
        [helper.make_tensor_value_info(prev, TensorProto.FLOAT, [None, 2]),
         helper.make_tensor_value_info("embedding", TensorProto.FLOAT, [None, 512]),
         # last hidden layer: input to the per-user personal head (gazectl/personal.py)
         helper.make_tensor_value_info("dense_1", TensorProto.FLOAT, [None, 16])],
        inits)
    model = helper.make_model(g, opset_imports=[helper.make_opsetid("", 13)],
                              producer_name="gazectl convert_blazegaze (WebEyeTrack, MIT)")
    model.ir_version = 8
    onnx.checker.check_model(model)
    onnx.save(model, out)
    print(f"wrote {out} ({out.stat().st_size / 1e6:.2f} MB, {off // 4} weights)")


if __name__ == "__main__":
    src = Path(sys.argv[1])
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).resolve().parents[1] / "gazectl" / "assets" / "blazegaze.onnx"
    out.parent.mkdir(parents=True, exist_ok=True)
    convert(src, out)
