const _3 = [33, 133], $3 = [362, 263], w3 = 468, b3 = 473, v3 = [33, 160, 158, 133, 153, 144], x3 = [362, 385, 387, 263, 373, 380], T3 = [33, 133, 159], k3 = [362, 263, 386];
function Il(e, [t, r], i) {
  const n = e[r].x - e[t].x, s = e[r].y - e[t].y, a = Math.hypot(n, s) + 1e-6, o = n / a, u = s / a, l = e[i].x - (e[t].x + e[r].x) / 2, d = e[i].y - (e[t].y + e[r].y) / 2;
  return [(l * o + d * u) / a, (l * -u + d * o) / a];
}
function Al(e, [t, r, i]) {
  const n = e[r].x - e[t].x, s = e[r].y - e[t].y, a = Math.hypot(n, s) + 1e-6;
  return ((e[i].x - e[t].x) * s / a + (e[i].y - e[t].y) * -n / a) / a;
}
function Cl(e, t) {
  const r = (i, n) => Math.hypot(e[i].x - e[n].x, e[i].y - e[n].y);
  return (r(t[1], t[5]) + r(t[2], t[4])) / (2 * r(t[0], t[3]) + 1e-6);
}
function E3(e, t) {
  const [r, i] = Il(e, _3, w3), [n, s] = Il(e, $3, b3);
  let a = 0, o = 0, u = 0, l = 0, d = 0;
  if (t && t.length === 16) {
    const c = (f, y) => t[y * 4 + f];
    a = Math.atan2(-c(2, 0), Math.hypot(c(0, 0), c(1, 0))), o = Math.atan2(c(2, 1), c(2, 2));
    const p = c(2, 2), h = c(2, 3);
    if (p >= 0.3 && h <= -5) {
      const f = -h / p;
      u = c(0, 3) + f * c(0, 2), l = c(1, 3) + f * c(1, 2), d = -h;
    }
  }
  return {
    h: (r + n) / 2,
    v: (i + s) / 2,
    yaw: a,
    pitch: o,
    hx: u,
    hy: l,
    dist: d,
    lid: (Al(e, T3) + Al(e, k3)) / 2,
    ear: (Cl(e, v3) + Cl(e, x3)) / 2
  };
}
self.importScripts = (...e) => {
  for (const t of e) {
    const r = new XMLHttpRequest();
    if (r.open("GET", t, !1), r.send(), r.status !== 200) throw new Error(`load ${t}: ${r.status}`);
    (0, eval)(r.responseText);
  }
};
const S3 = 10;
let Kn = null, oi = null, Oi = null, zl = -1, Vs = !1, Ri = null;
async function I3(e) {
  const { FaceLandmarker: t, FilesetResolver: r } = await Promise.resolve().then(() => Jy), i = await r.forVisionTasks(new URL(e.wasmPath, e.origin).href);
  if (Kn = await t.createFromOptions(i, {
    baseOptions: { modelAssetPath: new URL(e.modelPath, e.origin).href, delegate: e.delegate || "GPU" },
    runningMode: "VIDEO",
    numFaces: 1,
    outputFacialTransformationMatrixes: !0
  }), e.eyeModel)
    try {
      const { BlazeGaze: n } = await Promise.resolve().then(() => t_);
      oi = await n.create(new URL(e.eyeModelPath, e.origin).href);
    } catch (n) {
      oi = null, postMessage({ type: "warn", message: "eye model off: " + n.message });
    }
}
function A3({ bitmap: e, t }) {
  const r = e.width, i = e.height, n = Kn.detectForVideo(e, t * 1e3), s = n.faceLandmarks?.[0];
  if (!s)
    return e.close(), postMessage({ type: "frame", t, f: null });
  const a = s.map((d) => ({ x: d.x * r, y: d.y * i })), o = n.facialTransformationMatrixes?.[0]?.data, u = E3(a, o);
  if (oi && !Vs && t - zl >= 1 / S3 && o) {
    Vs = !0, zl = t, Oi ||= new OffscreenCanvas(r, i), Oi.width !== r && (Oi.width = r, Oi.height = i);
    const d = Oi.getContext("2d", { willReadFrequently: !0 });
    d.drawImage(e, 0, 0);
    const c = d.getImageData(0, 0, r, i);
    oi.run(c, a, Array.from(o)).then((p) => {
      p && (Ri = { ...p, t });
    }).catch(() => {
    }).finally(() => {
      Vs = !1;
    });
  }
  e.close();
  const l = Ri && t - Ri.t < 0.35;
  u.cnn = l ? Ri.out : [NaN, NaN], u.hid = l ? Ri.hid : null, postMessage({ type: "frame", t, f: u, eye: !!oi });
}
onmessage = async (e) => {
  const t = e.data;
  try {
    t.type === "init" ? (await I3(t), postMessage({ type: "ready", eye: !!oi })) : t.type === "frame" ? A3(t) : t.type === "close" && (Kn?.close(), Kn = null, close());
  } catch (r) {
    t.bitmap?.close?.(), postMessage({ type: "error", message: r.message || String(r) });
  }
};
var Hr = typeof self < "u" ? self : {};
function zf(e, t) {
  e = e.split(".");
  var r, i = Hr;
  for ((e[0] in i) || i.execScript === void 0 || i.execScript("var " + e[0]); e.length && (r = e.shift()); ) e.length || t === void 0 ? i = i[r] && i[r] !== Object.prototype[r] ? i[r] : i[r] = {} : i[r] = t;
}
function Or() {
  throw Error("Invalid UTF8");
}
function Ol(e, t) {
  return t = String.fromCharCode.apply(null, t), e == null ? t : e + t;
}
let wn, qs;
const C3 = typeof TextDecoder < "u";
let z3;
const O3 = typeof TextEncoder < "u";
function Of(e) {
  if (O3) e = (z3 ||= new TextEncoder()).encode(e);
  else {
    let r = 0;
    const i = new Uint8Array(3 * e.length);
    for (let n = 0; n < e.length; n++) {
      var t = e.charCodeAt(n);
      if (t < 128) i[r++] = t;
      else {
        if (t < 2048) i[r++] = t >> 6 | 192;
        else {
          if (t >= 55296 && t <= 57343) {
            if (t <= 56319 && n < e.length) {
              const s = e.charCodeAt(++n);
              if (s >= 56320 && s <= 57343) {
                t = 1024 * (t - 55296) + s - 56320 + 65536, i[r++] = t >> 18 | 240, i[r++] = t >> 12 & 63 | 128, i[r++] = t >> 6 & 63 | 128, i[r++] = 63 & t | 128;
                continue;
              }
              n--;
            }
            t = 65533;
          }
          i[r++] = t >> 12 | 224, i[r++] = t >> 6 & 63 | 128;
        }
        i[r++] = 63 & t | 128;
      }
    }
    e = r === i.length ? i : i.subarray(0, r);
  }
  return e;
}
var Go, Xn;
e: {
  for (var Rl = ["CLOSURE_FLAGS"], Ws = Hr, js = 0; js < Rl.length; js++) if ((Ws = Ws[Rl[js]]) == null) {
    Xn = null;
    break e;
  }
  Xn = Ws;
}
var an, Ml = Xn && Xn[610401301];
Go = Ml != null && Ml;
const Bl = Hr.navigator;
function co(e) {
  return !!Go && !!an && an.brands.some((({ brand: t }) => t && t.indexOf(e) != -1));
}
function bt(e) {
  var t;
  return (t = Hr.navigator) && (t = t.userAgent) || (t = ""), t.indexOf(e) != -1;
}
function mr() {
  return !!Go && !!an && an.brands.length > 0;
}
function Hs() {
  return mr() ? co("Chromium") : (bt("Chrome") || bt("CriOS")) && !(!mr() && bt("Edge")) || bt("Silk");
}
function Vo(e) {
  return Vo[" "](e), e;
}
an = Bl && Bl.userAgentData || null, Vo[" "] = function() {
};
var R3 = !mr() && (bt("Trident") || bt("MSIE"));
!bt("Android") || Hs(), Hs(), bt("Safari") && (Hs() || !mr() && bt("Coast") || !mr() && bt("Opera") || !mr() && bt("Edge") || (mr() ? co("Microsoft Edge") : bt("Edg/")) || mr() && co("Opera"));
var Rf = {}, Yi = null;
function M3(e) {
  const t = e.length;
  let r = 3 * t / 4;
  r % 3 ? r = Math.floor(r) : "=.".indexOf(e[t - 1]) != -1 && (r = "=.".indexOf(e[t - 2]) != -1 ? r - 2 : r - 1);
  const i = new Uint8Array(r);
  let n = 0;
  return (function(s, a) {
    function o(l) {
      for (; u < s.length; ) {
        const d = s.charAt(u++), c = Yi[d];
        if (c != null) return c;
        if (!/^[\s\xa0]*$/.test(d)) throw Error("Unknown base64 encoding at char: " + d);
      }
      return l;
    }
    Mf();
    let u = 0;
    for (; ; ) {
      const l = o(-1), d = o(0), c = o(64), p = o(64);
      if (p === 64 && l === -1) break;
      a(l << 2 | d >> 4), c != 64 && (a(d << 4 & 240 | c >> 2), p != 64 && a(c << 6 & 192 | p));
    }
  })(e, (function(s) {
    i[n++] = s;
  })), n !== r ? i.subarray(0, n) : i;
}
function Mf() {
  if (!Yi) {
    Yi = {};
    var e = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split(""), t = ["+/=", "+/", "-_=", "-_.", "-_"];
    for (let r = 0; r < 5; r++) {
      const i = e.concat(t[r].split(""));
      Rf[r] = i;
      for (let n = 0; n < i.length; n++) {
        const s = i[n];
        Yi[s] === void 0 && (Yi[s] = n);
      }
    }
  }
}
var Bf = typeof Uint8Array < "u", Df = !R3 && typeof btoa == "function";
function Dl(e) {
  if (!Df) {
    var t;
    t === void 0 && (t = 0), Mf(), t = Rf[t];
    var r = Array(Math.floor(e.length / 3)), i = t[64] || "";
    let u = 0, l = 0;
    for (; u < e.length - 2; u += 3) {
      var n = e[u], s = e[u + 1], a = e[u + 2], o = t[n >> 2];
      n = t[(3 & n) << 4 | s >> 4], s = t[(15 & s) << 2 | a >> 6], a = t[63 & a], r[l++] = o + n + s + a;
    }
    switch (o = 0, a = i, e.length - u) {
      case 2:
        a = t[(15 & (o = e[u + 1])) << 2] || i;
      case 1:
        e = e[u], r[l] = t[e >> 2] + t[(3 & e) << 4 | o >> 4] + a + i;
    }
    return r.join("");
  }
  for (t = "", r = 0, i = e.length - 10240; r < i; ) t += String.fromCharCode.apply(null, e.subarray(r, r += 10240));
  return t += String.fromCharCode.apply(null, r ? e.subarray(r) : e), btoa(t);
}
const Ll = /[-_.]/g, B3 = { "-": "+", _: "/", ".": "=" };
function D3(e) {
  return B3[e] || "";
}
function Lf(e) {
  if (!Df) return M3(e);
  Ll.test(e) && (e = e.replace(Ll, D3)), e = atob(e);
  const t = new Uint8Array(e.length);
  for (let r = 0; r < e.length; r++) t[r] = e.charCodeAt(r);
  return t;
}
function hn(e) {
  return Bf && e != null && e instanceof Uint8Array;
}
var ci = {};
function Kr() {
  return L3 ||= new nr(null, ci);
}
function qo(e) {
  Pf(ci);
  var t = e.g;
  return (t = t == null || hn(t) ? t : typeof t == "string" ? Lf(t) : null) == null ? t : e.g = t;
}
var nr = class {
  h() {
    return new Uint8Array(qo(this) || 0);
  }
  constructor(e, t) {
    if (Pf(t), this.g = e, e != null && e.length === 0) throw Error("ByteString should be constructed with non-empty values");
  }
};
let L3, P3;
function Pf(e) {
  if (e !== ci) throw Error("illegal external caller");
}
function Uf(e, t) {
  e.__closure__error__context__984382 || (e.__closure__error__context__984382 = {}), e.__closure__error__context__984382.severity = t;
}
function Nf() {
  const e = Error();
  Uf(e, "incident"), (function(t) {
    Hr.setTimeout((() => {
      throw t;
    }), 0);
  })(e);
}
function po(e) {
  return Uf(e = Error(e), "warning"), e;
}
function Wo() {
  return typeof BigInt == "function";
}
function pt(e) {
  return Array.prototype.slice.call(e);
}
var bi = typeof Symbol == "function" && typeof Symbol() == "symbol";
function ms(e) {
  return typeof Symbol == "function" && typeof Symbol() == "symbol" ? Symbol() : e;
}
var fn = ms(), Pl = ms("0di"), Ks = ms("2ex"), Mi = ms("1oa"), gs = bi ? (e, t) => {
  e[fn] |= t;
} : (e, t) => {
  e.G !== void 0 ? e.G |= t : Object.defineProperties(e, { G: { value: t, configurable: !0, writable: !0, enumerable: !1 } });
}, ho = bi ? (e, t) => {
  e[fn] &= ~t;
} : (e, t) => {
  e.G !== void 0 && (e.G &= ~t);
}, Ae = bi ? (e) => 0 | e[fn] : (e) => 0 | e.G, pe = bi ? (e) => e[fn] : (e) => e.G, Re = bi ? (e, t) => {
  e[fn] = t;
} : (e, t) => {
  e.G !== void 0 ? e.G = t : Object.defineProperties(e, { G: { value: t, configurable: !0, writable: !0, enumerable: !1 } });
};
function vi(e) {
  return gs(e, 34), e;
}
function U3(e, t) {
  Re(t, -30975 & (0 | e));
}
function fo(e, t) {
  Re(t, -30941 & (34 | e));
}
var jo, mn = {}, Ff = {};
function Ul(e) {
  return !(!e || typeof e != "object" || e.Ia !== Ff);
}
function Ho(e) {
  return e !== null && typeof e == "object" && !Array.isArray(e) && e.constructor === Object;
}
function Ko(e, t) {
  if (e != null) {
    if (typeof e == "string") e = e ? new nr(e, ci) : Kr();
    else if (e.constructor !== nr) if (hn(e)) e = e.length ? new nr(new Uint8Array(e), ci) : Kr();
    else {
      if (!t) throw Error();
      e = void 0;
    }
  }
  return e;
}
function Yn(e) {
  return !(!Array.isArray(e) || e.length) && !!(1 & Ae(e));
}
const Nl = [];
function Ir(e) {
  if (2 & e) throw Error();
}
Re(Nl, 55), jo = Object.freeze(Nl);
class Zn {
  constructor(t, r, i) {
    this.l = 0, this.g = t, this.h = r, this.m = i;
  }
  next() {
    if (this.l < this.g.length) {
      const t = this.g[this.l++];
      return { done: !1, value: this.h ? this.h.call(this.m, t) : t };
    }
    return { done: !0, value: void 0 };
  }
  [Symbol.iterator]() {
    return new Zn(this.g, this.h, this.m);
  }
}
let yr;
function Gf(e, t) {
  (t = yr ? t[yr] : void 0) && (e[yr] = pt(t));
}
var N3 = Object.freeze({});
function ys(e) {
  return e.Pa = !0, e;
}
var F3 = ys(((e) => typeof e == "number")), Fl = ys(((e) => typeof e == "string")), G3 = ys(((e) => typeof e == "boolean")), _s = typeof Hr.BigInt == "function" && typeof Hr.BigInt(0) == "bigint", mo = ys(((e) => _s ? e >= q3 && e <= j3 : e[0] === "-" ? Gl(e, V3) : Gl(e, W3)));
const V3 = Number.MIN_SAFE_INTEGER.toString(), q3 = _s ? BigInt(Number.MIN_SAFE_INTEGER) : void 0, W3 = Number.MAX_SAFE_INTEGER.toString(), j3 = _s ? BigInt(Number.MAX_SAFE_INTEGER) : void 0;
function Gl(e, t) {
  if (e.length > t.length) return !1;
  if (e.length < t.length || e === t) return !0;
  for (let r = 0; r < e.length; r++) {
    const i = e[r], n = t[r];
    if (i > n) return !1;
    if (i < n) return !0;
  }
}
const H3 = typeof Uint8Array.prototype.slice == "function";
let Vf, fe = 0, ke = 0;
function Vl(e) {
  const t = e >>> 0;
  fe = t, ke = (e - t) / 4294967296 >>> 0;
}
function pi(e) {
  if (e < 0) {
    Vl(-e);
    const [t, r] = Qo(fe, ke);
    fe = t >>> 0, ke = r >>> 0;
  } else Vl(e);
}
function Xo(e) {
  const t = Vf ||= new DataView(new ArrayBuffer(8));
  t.setFloat32(0, +e, !0), ke = 0, fe = t.getUint32(0, !0);
}
function Yo(e, t) {
  const r = 4294967296 * t + (e >>> 0);
  return Number.isSafeInteger(r) ? r : on(e, t);
}
function Zo(e, t) {
  const r = 2147483648 & t;
  return r && (t = ~t >>> 0, (e = 1 + ~e >>> 0) == 0 && (t = t + 1 >>> 0)), typeof (e = Yo(e, t)) == "number" ? r ? -e : e : r ? "-" + e : e;
}
function on(e, t) {
  if (e >>>= 0, (t >>>= 0) <= 2097151) var r = "" + (4294967296 * t + e);
  else Wo() ? r = "" + (BigInt(t) << BigInt(32) | BigInt(e)) : (e = (16777215 & e) + 6777216 * (r = 16777215 & (e >>> 24 | t << 8)) + 6710656 * (t = t >> 16 & 65535), r += 8147497 * t, t *= 2, e >= 1e7 && (r += e / 1e7 >>> 0, e %= 1e7), r >= 1e7 && (t += r / 1e7 >>> 0, r %= 1e7), r = t + ql(r) + ql(e));
  return r;
}
function ql(e) {
  return e = String(e), "0000000".slice(e.length) + e;
}
function $s(e) {
  if (e.length < 16) pi(Number(e));
  else if (Wo()) e = BigInt(e), fe = Number(e & BigInt(4294967295)) >>> 0, ke = Number(e >> BigInt(32) & BigInt(4294967295));
  else {
    const t = +(e[0] === "-");
    ke = fe = 0;
    const r = e.length;
    for (let i = t, n = (r - t) % 6 + t; n <= r; i = n, n += 6) {
      const s = Number(e.slice(i, n));
      ke *= 1e6, fe = 1e6 * fe + s, fe >= 4294967296 && (ke += Math.trunc(fe / 4294967296), ke >>>= 0, fe >>>= 0);
    }
    if (t) {
      const [i, n] = Qo(fe, ke);
      fe = i, ke = n;
    }
  }
}
function Qo(e, t) {
  return t = ~t, e ? e = 1 + ~e : t += 1, [e, t];
}
function Ar(e) {
  return e == null || typeof e == "number" ? e : e === "NaN" || e === "Infinity" || e === "-Infinity" ? Number(e) : void 0;
}
function qf(e) {
  return e == null || typeof e == "boolean" ? e : typeof e == "number" ? !!e : void 0;
}
const K3 = /^-?([1-9][0-9]*|0)(\.[0-9]+)?$/;
function ws(e) {
  const t = typeof e;
  switch (t) {
    case "bigint":
      return !0;
    case "number":
      return Number.isFinite(e);
  }
  return t === "string" && K3.test(e);
}
function xi(e) {
  if (e == null) return e;
  if (typeof e == "string") {
    if (!e) return;
    e = +e;
  }
  return typeof e == "number" && Number.isFinite(e) ? 0 | e : void 0;
}
function Wf(e) {
  if (e == null) return e;
  if (typeof e == "string") {
    if (!e) return;
    e = +e;
  }
  return typeof e == "number" && Number.isFinite(e) ? e >>> 0 : void 0;
}
function Wl(e) {
  return e[0] !== "-" && (e.length < 20 || e.length === 20 && Number(e.substring(0, 6)) < 184467);
}
function Jo(e) {
  return e = Math.trunc(e), Number.isSafeInteger(e) || (pi(e), e = Zo(fe, ke)), e;
}
function eu(e) {
  var t = Math.trunc(Number(e));
  if (Number.isSafeInteger(t)) return String(t);
  if ((t = e.indexOf(".")) !== -1 && (e = e.substring(0, t)), !(e[0] === "-" ? e.length < 20 || e.length === 20 && Number(e.substring(0, 7)) > -922337 : e.length < 19 || e.length === 19 && Number(e.substring(0, 6)) < 922337)) if ($s(e), e = fe, 2147483648 & (t = ke)) if (Wo()) e = "" + (BigInt(0 | t) << BigInt(32) | BigInt(e >>> 0));
  else {
    const [r, i] = Qo(e, t);
    e = "-" + on(r, i);
  }
  else e = on(e, t);
  return e;
}
function Qn(e) {
  return e == null ? e : typeof e == "bigint" ? (mo(e) ? e = Number(e) : (e = BigInt.asIntN(64, e), e = mo(e) ? Number(e) : String(e)), e) : ws(e) ? typeof e == "number" ? Jo(e) : eu(e) : void 0;
}
function X3(e) {
  if (e == null) return e;
  var t = typeof e;
  if (t === "bigint") return String(BigInt.asUintN(64, e));
  if (ws(e)) {
    if (t === "string") return t = Math.trunc(Number(e)), Number.isSafeInteger(t) && t >= 0 ? e = String(t) : ((t = e.indexOf(".")) !== -1 && (e = e.substring(0, t)), Wl(e) || ($s(e), e = on(fe, ke))), e;
    if (t === "number") return (e = Math.trunc(e)) >= 0 && Number.isSafeInteger(e) ? e : (function(r) {
      if (r < 0) {
        pi(r);
        var i = on(fe, ke);
        return r = Number(i), Number.isSafeInteger(r) ? r : i;
      }
      return Wl(i = String(r)) ? i : (pi(r), Yo(fe, ke));
    })(e);
  }
}
function jf(e) {
  if (typeof e != "string") throw Error();
  return e;
}
function Ti(e) {
  if (e != null && typeof e != "string") throw Error();
  return e;
}
function _r(e) {
  return e == null || typeof e == "string" ? e : void 0;
}
function tu(e, t, r, i) {
  if (e != null && typeof e == "object" && e.X === mn) return e;
  if (!Array.isArray(e)) return r ? 2 & i ? (e = t[Pl]) ? t = e : (vi((e = new t()).u), t = t[Pl] = e) : t = new t() : t = void 0, t;
  let n = r = Ae(e);
  return n === 0 && (n |= 32 & i), n |= 2 & i, n !== r && Re(e, n), new t(e);
}
function Y3(e, t, r) {
  if (t) e: {
    if (!ws(t = e)) throw po("int64");
    switch (typeof t) {
      case "string":
        t = eu(t);
        break e;
      case "bigint":
        if (e = t = BigInt.asIntN(64, t), Fl(e)) {
          if (!/^\s*(?:-?[1-9]\d*|0)?\s*$/.test(e)) throw Error(String(e));
        } else if (F3(e) && !Number.isSafeInteger(e)) throw Error(String(e));
        t = _s ? BigInt(t) : G3(t) ? t ? "1" : "0" : Fl(t) ? t.trim() || "0" : String(t);
        break e;
      default:
        t = Jo(t);
    }
  }
  else t = Qn(e);
  return typeof (r = (e = t) == null ? r ? 0 : void 0 : e) == "string" && (t = +r, Number.isSafeInteger(t)) ? t : r;
}
function Hf(e) {
  var t;
  return Bi === void 0 && (Bi = typeof Proxy == "function" ? jl(Proxy) : null), (t = !Bi) || (Di === void 0 && (Di = typeof WeakMap == "function" ? jl(WeakMap) : null), t = !Di), t ? e : (t = hi?.get(e)) ? t : Math.random() > 0.01 ? e : ((function(r) {
    if (Xs === void 0) {
      const i = new Bi([], {});
      Xs = Array.prototype.concat.call([], i).length === 1;
    }
    Xs && typeof Symbol == "function" && Symbol.isConcatSpreadable && (r[Symbol.isConcatSpreadable] = !0);
  })(e), (function(r, i) {
    (hi ||= new Di()).set(r, i), (Kf ||= new Di()).set(i, r);
  })(e, t = new Bi(e, { set: (r, i, n) => (Nf(), r[i] = n, !0) })), t);
}
let hi, Kf, Bi, Di, Xs, Jn, Xf, Z3;
function jl(e) {
  try {
    return e.toString().indexOf("[native code]") !== -1 ? e : null;
  } catch {
    return null;
  }
}
function $r(e, t, r) {
  return e = Yf(e, t[0], t[1], r ? 1 : 2), t !== Xf && r && gs(e, 16384), e;
}
function Yf(e, t, r, i) {
  if (i = i ?? 0, e == null && (e = Jn), Jn = void 0, e == null) {
    var n = 96;
    r ? (e = [r], n |= 512) : e = [], t && (n = -33521665 & n | (1023 & t) << 15);
  } else {
    if (!Array.isArray(e)) throw Error("narr");
    if (2048 & (n = Ae(e))) throw Error("farr");
    if (64 & n) return e;
    if (i === 1 || i === 2 || (n |= 64), r && (n |= 512, r !== e[0])) throw Error("mid");
    e: {
      if (i = (r = e).length) {
        const s = i - 1;
        if (Ho(r[s])) {
          if ((t = s - (+!!(512 & (n |= 256)) - 1)) >= 1024) throw Error("pvtlmt");
          n = -33521665 & n | (1023 & t) << 15;
          break e;
        }
      }
      if (t) {
        if ((t = Math.max(t, i - (+!!(512 & n) - 1))) > 1024) throw Error("spvt");
        n = -33521665 & n | (1023 & t) << 15;
      }
    }
  }
  return Re(e, n), e;
}
const Q3 = {};
let J3 = (function() {
  try {
    return Vo(new class extends Map {
      constructor() {
        super();
      }
    }()), !1;
  } catch {
    return !0;
  }
})(), Ys = class {
  constructor() {
    this.g = /* @__PURE__ */ new Map();
  }
  get(t) {
    return this.g.get(t);
  }
  set(t, r) {
    return this.g.set(t, r), this.size = this.g.size, this;
  }
  delete(t) {
    return t = this.g.delete(t), this.size = this.g.size, t;
  }
  clear() {
    this.g.clear(), this.size = this.g.size;
  }
  has(t) {
    return this.g.has(t);
  }
  entries() {
    return this.g.entries();
  }
  keys() {
    return this.g.keys();
  }
  values() {
    return this.g.values();
  }
  forEach(t, r) {
    return this.g.forEach(t, r);
  }
  [Symbol.iterator]() {
    return this.entries();
  }
};
const ey = J3 ? (Object.setPrototypeOf(Ys.prototype, Map.prototype), Object.defineProperties(Ys.prototype, { size: { value: 0, configurable: !0, enumerable: !0, writable: !0 } }), Ys) : class extends Map {
  constructor() {
    super();
  }
};
function Hl(e) {
  return e;
}
function Zs(e) {
  if (2 & e.M) throw Error("Cannot mutate an immutable Map");
}
var xt = class extends ey {
  constructor(e, t, r = Hl, i = Hl) {
    super();
    let n = Ae(e);
    n |= 64, Re(e, n), this.M = n, this.T = t, this.S = r, this.Z = this.T ? ty : i;
    for (let s = 0; s < e.length; s++) {
      const a = e[s], o = r(a[0], !1, !0);
      let u = a[1];
      t ? u === void 0 && (u = null) : u = i(a[1], !1, !0, void 0, void 0, n), super.set(o, u);
    }
  }
  oa(e = Kl) {
    if (this.size !== 0) return this.Y(e);
  }
  Y(e = Kl) {
    const t = [], r = super.entries();
    for (var i; !(i = r.next()).done; ) (i = i.value)[0] = e(i[0]), i[1] = e(i[1]), t.push(i);
    return t;
  }
  clear() {
    Zs(this), super.clear();
  }
  delete(e) {
    return Zs(this), super.delete(this.S(e, !0, !1));
  }
  entries() {
    var e = this.na();
    return new Zn(e, ry, this);
  }
  keys() {
    return this.Ha();
  }
  values() {
    var e = this.na();
    return new Zn(e, xt.prototype.get, this);
  }
  forEach(e, t) {
    super.forEach(((r, i) => {
      e.call(t, this.get(i), i, this);
    }));
  }
  set(e, t) {
    return Zs(this), (e = this.S(e, !0, !1)) == null ? this : t == null ? (super.delete(e), this) : super.set(e, this.Z(t, !0, !0, this.T, !1, this.M));
  }
  Na(e) {
    const t = this.S(e[0], !1, !0);
    e = e[1], e = this.T ? e === void 0 ? null : e : this.Z(e, !1, !0, void 0, !1, this.M), super.set(t, e);
  }
  has(e) {
    return super.has(this.S(e, !1, !1));
  }
  get(e) {
    e = this.S(e, !1, !1);
    const t = super.get(e);
    if (t !== void 0) {
      var r = this.T;
      return r ? ((r = this.Z(t, !1, !0, r, this.sa, this.M)) !== t && super.set(e, r), r) : t;
    }
  }
  na() {
    return Array.from(super.keys());
  }
  Ha() {
    return super.keys();
  }
  [Symbol.iterator]() {
    return this.entries();
  }
};
function ty(e, t, r, i, n, s) {
  return e = tu(e, i, r, s), n && (e = vs(e)), e;
}
function Kl(e) {
  return e;
}
function ry(e) {
  return [e, this.get(e)];
}
let iy;
function Xl() {
  return iy ||= new xt(vi([]), void 0, void 0, void 0, Q3);
}
function ru(e, t, r, i, n) {
  if (e != null) {
    if (Array.isArray(e)) e = Yn(e) ? void 0 : n && 2 & Ae(e) ? e : bs(e, t, r, i !== void 0, n);
    else if (Ho(e)) {
      const s = {};
      for (let a in e) s[a] = ru(e[a], t, r, i, n);
      e = s;
    } else e = t(e, i);
    return e;
  }
}
function bs(e, t, r, i, n) {
  const s = i || r ? Ae(e) : 0;
  i = i ? !!(32 & s) : void 0;
  const a = pt(e);
  for (let o = 0; o < a.length; o++) a[o] = ru(a[o], t, r, i, n);
  return r && (Gf(a, e), r(s, a)), a;
}
function ny(e) {
  return ru(e, iu, void 0, void 0, !1);
}
function iu(e) {
  return e.X === mn ? e.toJSON() : e instanceof xt ? e.oa(ny) : (function(t) {
    switch (typeof t) {
      case "number":
        return isFinite(t) ? t : String(t);
      case "bigint":
        return mo(t) ? Number(t) : String(t);
      case "boolean":
        return t ? 1 : 0;
      case "object":
        if (t) if (Array.isArray(t)) {
          if (Yn(t)) return;
        } else {
          if (hn(t)) return Dl(t);
          if (t instanceof nr) {
            const r = t.g;
            return r == null ? "" : typeof r == "string" ? r : t.g = Dl(r);
          }
          if (t instanceof xt) return t.oa();
        }
    }
    return t;
  })(e);
}
function go(e, t, r = fo) {
  if (e != null) {
    if (Bf && e instanceof Uint8Array) return t ? e : new Uint8Array(e);
    if (Array.isArray(e)) {
      var i = Ae(e);
      return 2 & i ? e : (t &&= i === 0 || !!(32 & i) && !(64 & i || !(16 & i)), t ? (Re(e, -12293 & (34 | i)), e) : bs(e, go, 4 & i ? fo : r, !0, !0));
    }
    return e.X === mn ? (r = e.u, e = 2 & (i = pe(r)) ? e : nu(e, r, i, !0)) : e instanceof xt && !(2 & e.M) && (r = vi(e.Y(go)), e = new xt(r, e.T, e.S, e.Z)), e;
  }
}
function nu(e, t, r, i) {
  return e = e.constructor, Jn = t = Zf(t, r, i), t = new e(t), Jn = void 0, t;
}
function Zf(e, t, r) {
  const i = r || 2 & t ? fo : U3, n = !!(32 & t);
  return e = (function(s, a, o) {
    const u = pt(s);
    var l = u.length;
    const d = 256 & a ? u[l - 1] : void 0;
    for (l += d ? -1 : 0, a = 512 & a ? 1 : 0; a < l; a++) u[a] = o(u[a]);
    if (d) {
      a = u[a] = {};
      for (const c in d) a[c] = o(d[c]);
    }
    return Gf(u, s), u;
  })(e, t, ((s) => go(s, n, i))), gs(e, 32 | (r ? 2 : 0)), e;
}
function vs(e) {
  const t = e.u, r = pe(t);
  return 2 & r ? nu(e, t, r, !1) : e;
}
function xr(e, t) {
  return ur(e = e.u, pe(e), t);
}
function Yl(e, t, r, i) {
  if (!((t = i + (+!!(512 & t) - 1)) < 0 || t >= e.length || t >= r)) return e[t];
}
function ur(e, t, r, i) {
  if (r === -1) return null;
  const n = t >> 15 & 1023 || 536870912;
  if (!(r >= n)) {
    var s = e.length;
    return i && 256 & t && (i = e[s - 1][r]) != null ? (Yl(e, t, n, r) && Ks != null && ((t = (e = P3 ??= {})[Ks] || 0) >= 4 || (e[Ks] = t + 1, Nf())), i) : Yl(e, t, n, r);
  }
  return 256 & t ? e[e.length - 1][r] : void 0;
}
function me(e, t, r) {
  const i = e.u;
  let n = pe(i);
  return Ir(n), Te(i, n, t, r), e;
}
function Te(e, t, r, i) {
  const n = t >> 15 & 1023 || 536870912;
  if (r >= n) {
    let s, a = t;
    if (256 & t) s = e[e.length - 1];
    else {
      if (i == null) return a;
      s = e[n + (+!!(512 & t) - 1)] = {}, a |= 256;
    }
    return s[r] = i, r < n && (e[r + (+!!(512 & t) - 1)] = void 0), a !== t && Re(e, a), a;
  }
  return e[r + (+!!(512 & t) - 1)] = i, 256 & t && r in (e = e[e.length - 1]) && delete e[r], t;
}
function Un(e, t) {
  e = e.u;
  let r = pe(e);
  const i = ur(e, r, t), n = Ar(i);
  return n != null && n !== i && Te(e, r, t, n), n;
}
function Qf(e) {
  e = e.u;
  let t = pe(e);
  const r = ur(e, t, 1), i = Ko(r, !0);
  return i != null && i !== r && Te(e, t, 1, i), i;
}
function Vr() {
  return N3 === void 0 ? 2 : 4;
}
function qr(e, t, r, i, n) {
  const s = e.u, a = 2 & (e = pe(s)) ? 1 : i;
  n = !!n, i = su(s, e, t);
  var o = Ae(i);
  if (!(4 & o)) {
    4 & o && (i = pt(i), o = sr(o, e), e = Te(s, e, t, i));
    let l = 0, d = 0;
    for (; l < i.length; l++) {
      const c = r(i[l]);
      c != null && (i[d++] = c);
    }
    d < l && (i.length = d), o = -4097 & (20 | (o = au(o, e))), Re(i, o &= -8193), 2 & o && Object.freeze(i);
  }
  let u;
  return a === 1 || a === 4 && 32 & o ? Mt(o) || (n = o, (o |= 2) !== n && Re(i, o), Object.freeze(i)) : (r = a === 5 && (!!(32 & o) || Mt(o) || !!hi?.get(i)), (a === 2 || r) && Mt(o) && (i = pt(i), o = wr(o = sr(o, e), e, n), Re(i, o), e = Te(s, e, t, i)), Mt(o) || (t = o, (o = wr(o, e, n)) !== t && Re(i, o)), r ? u = Hf(i) : a !== 2 || n || hi?.delete(i)), u || i;
}
function su(e, t, r, i) {
  return e = ur(e, t, r, i), Array.isArray(e) ? e : jo;
}
function au(e, t) {
  return e === 0 && (e = sr(e, t)), 1 | e;
}
function Mt(e) {
  return !!(2 & e) && !!(4 & e) || !!(2048 & e);
}
function Jf(e) {
  e = pt(e);
  for (let t = 0; t < e.length; t++) {
    const r = e[t] = pt(e[t]);
    Array.isArray(r[1]) && (r[1] = vi(r[1]));
  }
  return e;
}
function yo(e, t, r, i) {
  e = e.u;
  let n = pe(e);
  Ir(n), Te(e, n, t, (i === "0" ? Number(r) === 0 : r === i) ? void 0 : r);
}
function ki(e, t, r, i, n) {
  Ir(t);
  var s = !(!(64 & t) && 16384 & t);
  const a = (n = su(e, t, r, n)) !== jo;
  if (s || !a) {
    let o = s = a ? Ae(n) : 0;
    (!a || 2 & o || Mt(o) || 4 & o && !(32 & o)) && (n = pt(n), o = sr(o, t), t = Te(e, t, r, n)), o = -13 & au(o, t), o = wr(i ? -17 & o : 16 | o, t, !0), o !== s && Re(n, o);
  }
  return n;
}
function Qs(e, t) {
  var r = Gm;
  return uu(ou(e = e.u), e, pe(e), r) === t ? t : -1;
}
function ou(e) {
  if (bi) return e[Mi] ?? (e[Mi] = /* @__PURE__ */ new Map());
  if (Mi in e) return e[Mi];
  const t = /* @__PURE__ */ new Map();
  return Object.defineProperty(e, Mi, { value: t }), t;
}
function em(e, t, r, i) {
  const n = ou(e), s = uu(n, e, t, r);
  return s !== i && (s && (t = Te(e, t, s)), n.set(r, i)), t;
}
function uu(e, t, r, i) {
  let n = e.get(i);
  if (n != null) return n;
  n = 0;
  for (let s = 0; s < i.length; s++) {
    const a = i[s];
    ur(t, r, a) != null && (n !== 0 && (r = Te(t, r, n)), n = a);
  }
  return e.set(i, n), n;
}
function lu(e, t, r, i) {
  let n, s = pe(e);
  if ((i = ur(e, s, r, i)) != null && i.X === mn) return (t = vs(i)) !== i && Te(e, s, r, t), t.u;
  if (Array.isArray(i)) {
    const a = Ae(i);
    n = 2 & a ? $r(Zf(i, a, !1), t, !0) : 64 & a ? i : $r(n, t, !0);
  } else n = $r(void 0, t, !0);
  return n !== i && Te(e, s, r, n), n;
}
function tm(e, t, r, i) {
  e = e.u;
  let n = pe(e);
  return (t = tu(i = ur(e, n, r, i), t, !1, n)) !== i && t != null && Te(e, n, r, t), t;
}
function ae(e, t, r, i = !1) {
  if ((t = tm(e, t, r, i)) == null) return t;
  if (e = e.u, !(2 & (i = pe(e)))) {
    const n = vs(t);
    n !== t && Te(e, i, r, t = n);
  }
  return t;
}
function rm(e, t, r, i, n, s, a) {
  e = e.u;
  var o = !!(2 & t);
  n = o ? 1 : n, s = !!s, a &&= !o, o = su(e, t, i);
  var u = Ae(o), l = !!(4 & u);
  if (!l) {
    var d = o, c = t;
    const h = !!(2 & (u = au(u, t)));
    h && (c |= 2);
    let f = !h, y = !0, _ = 0, g = 0;
    for (; _ < d.length; _++) {
      const m = tu(d[_], r, !1, c);
      if (m instanceof r) {
        if (!h) {
          const $ = !!(2 & Ae(m.u));
          f &&= !$, y &&= $;
        }
        d[g++] = m;
      }
    }
    g < _ && (d.length = g), u |= 4, u = y ? 16 | u : -17 & u, Re(d, u = f ? 8 | u : -9 & u), h && Object.freeze(d);
  }
  if (a && !(8 & u || !o.length && (n === 1 || n === 4 && 32 & u))) {
    for (Mt(u) && (o = pt(o), u = sr(u, t), t = Te(e, t, i, o)), r = o, a = u, d = 0; d < r.length; d++) (u = r[d]) !== (c = vs(u)) && (r[d] = c);
    a |= 8, a = r.length ? -17 & a : 16 | a, Re(r, a), u = a;
  }
  let p;
  return n === 1 || n === 4 && 32 & u ? Mt(u) || (t = u, (u |= !o.length || 16 & u && (!l || 32 & u) ? 2 : 2048) !== t && Re(o, u), Object.freeze(o)) : (l = n === 5 && (!!(32 & u) || Mt(u) || !!hi?.get(o)), (n === 2 || l) && Mt(u) && (o = pt(o), u = wr(u = sr(u, t), t, s), Re(o, u), t = Te(e, t, i, o)), Mt(u) || (i = u, (u = wr(u, t, s)) !== i && Re(o, u)), l ? p = Hf(o) : n !== 2 || s || hi?.delete(o)), p || o;
}
function ar(e, t, r) {
  const i = pe(e.u);
  return rm(e, i, t, r, Vr(), !1, !(2 & i));
}
function W(e, t, r, i) {
  return i == null && (i = void 0), me(e, r, i);
}
function tn(e, t, r, i) {
  i == null && (i = void 0);
  e: {
    e = e.u;
    let n = pe(e);
    if (Ir(n), i == null) {
      const s = ou(e);
      if (uu(s, e, n, r) !== t) break e;
      s.set(r, 0);
    } else n = em(e, n, r, t);
    Te(e, n, t, i);
  }
}
function sr(e, t) {
  return -2049 & (e = 32 | (2 & t ? 2 | e : -3 & e));
}
function wr(e, t, r) {
  return 32 & t && r || (e &= -33), e;
}
function es(e, t, r, i) {
  const n = pe(e.u);
  Ir(n), e = rm(e, n, r, t, 2, !0), i = i ?? new r(), e.push(i), 2 & Ae(i.u) ? ho(e, 8) : ho(e, 16);
}
function Dt(e, t) {
  return e ?? t;
}
function vt(e, t) {
  return xi(xr(e, t));
}
function Ie(e, t) {
  return Dt(Un(e, t), 0);
}
function Ht(e, t) {
  return Dt(_r(xr(e, t)), "");
}
function un(e, t, r) {
  if (r != null && typeof r != "boolean") throw e = typeof r, Error(`Expected boolean but got ${e != "object" ? e : r ? Array.isArray(r) ? "array" : e : "null"}: ${r}`);
  me(e, t, r);
}
function Kt(e, t, r) {
  if (r != null) {
    if (typeof r != "number" || !Number.isFinite(r)) throw po("int32");
    r |= 0;
  }
  me(e, t, r);
}
function N(e, t, r) {
  if (r != null && typeof r != "number") throw Error(`Value of float/double field must be a number, found ${typeof r}: ${r}`);
  me(e, t, r);
}
function ts(e, t, r) {
  {
    const a = e.u;
    let o = pe(a);
    if (Ir(o), r == null) Te(a, o, t);
    else {
      r = Kf?.get(r) || r;
      var i = e = Ae(r), n = Mt(e), s = n || Object.isFrozen(r);
      for (n || (e = 0), s || (r = pt(r), i = 0, e = wr(e = sr(e, o), o, !0), s = !1), e |= 21, n = 0; n < r.length; n++) {
        const u = r[n], l = jf(u);
        Object.is(u, l) || (s && (r = pt(r), i = 0, e = wr(e = sr(e, o), o, !0), s = !1), r[n] = l);
      }
      e !== i && (s && (r = pt(r), e = wr(e = sr(e, o), o, !0)), Re(r, e)), Te(a, o, t, r);
    }
  }
}
function xs(e, t, r) {
  Ir(pe(e.u)), qr(e, t, _r, 2, !0).push(jf(r));
}
function im(e, t) {
  return Error(`Invalid wire type: ${e} (at position ${t})`);
}
function du() {
  return Error("Failed to read varint, encoding is invalid.");
}
function nm(e, t) {
  return Error(`Tried to read past the end of the data ${t} > ${e}`);
}
function cu(e) {
  if (typeof e == "string") return { buffer: Lf(e), O: !1 };
  if (Array.isArray(e)) return { buffer: new Uint8Array(e), O: !1 };
  if (e.constructor === Uint8Array) return { buffer: e, O: !1 };
  if (e.constructor === ArrayBuffer) return { buffer: new Uint8Array(e), O: !1 };
  if (e.constructor === nr) return { buffer: qo(e) || new Uint8Array(0), O: !0 };
  if (e instanceof Uint8Array) return { buffer: new Uint8Array(e.buffer, e.byteOffset, e.byteLength), O: !1 };
  throw Error("Type not convertible to a Uint8Array, expected a Uint8Array, an ArrayBuffer, a base64 encoded string, a ByteString or an Array of numbers");
}
function pu(e, t) {
  let r, i = 0, n = 0, s = 0;
  const a = e.h;
  let o = e.g;
  do
    r = a[o++], i |= (127 & r) << s, s += 7;
  while (s < 32 && 128 & r);
  for (s > 32 && (n |= (127 & r) >> 4), s = 3; s < 32 && 128 & r; s += 7) r = a[o++], n |= (127 & r) << s;
  if (jr(e, o), r < 128) return t(i >>> 0, n >>> 0);
  throw du();
}
function hu(e) {
  let t = 0, r = e.g;
  const i = r + 10, n = e.h;
  for (; r < i; ) {
    const s = n[r++];
    if (t |= s, (128 & s) == 0) return jr(e, r), !!(127 & t);
  }
  throw du();
}
function Tr(e) {
  const t = e.h;
  let r = e.g, i = t[r++], n = 127 & i;
  if (128 & i && (i = t[r++], n |= (127 & i) << 7, 128 & i && (i = t[r++], n |= (127 & i) << 14, 128 & i && (i = t[r++], n |= (127 & i) << 21, 128 & i && (i = t[r++], n |= i << 28, 128 & i && 128 & t[r++] && 128 & t[r++] && 128 & t[r++] && 128 & t[r++] && 128 & t[r++]))))) throw du();
  return jr(e, r), n;
}
function or(e) {
  return Tr(e) >>> 0;
}
function _o(e) {
  var t = e.h;
  const r = e.g, i = t[r], n = t[r + 1], s = t[r + 2];
  return t = t[r + 3], jr(e, e.g + 4), (i << 0 | n << 8 | s << 16 | t << 24) >>> 0;
}
function $o(e) {
  var t = _o(e);
  e = 2 * (t >> 31) + 1;
  const r = t >>> 23 & 255;
  return t &= 8388607, r == 255 ? t ? NaN : e * (1 / 0) : r == 0 ? 1401298464324817e-60 * e * t : e * Math.pow(2, r - 150) * (t + 8388608);
}
function sy(e) {
  return Tr(e);
}
function Js(e, t, { ca: r = !1 } = {}) {
  e.ca = r, t && (t = cu(t), e.h = t.buffer, e.m = t.O, e.j = 0, e.l = e.h.length, e.g = e.j);
}
function jr(e, t) {
  if (e.g = t, t > e.l) throw nm(e.l, t);
}
function sm(e, t) {
  if (t < 0) throw Error(`Tried to read a negative byte length: ${t}`);
  const r = e.g, i = r + t;
  if (i > e.l) throw nm(t, e.l - r);
  return e.g = i, r;
}
function am(e, t) {
  if (t == 0) return Kr();
  var r = sm(e, t);
  return e.ca && e.m ? r = e.h.subarray(r, r + t) : (e = e.h, r = r === (t = r + t) ? new Uint8Array(0) : H3 ? e.slice(r, t) : new Uint8Array(e.subarray(r, t))), r.length == 0 ? Kr() : new nr(r, ci);
}
xt.prototype.toJSON = void 0, xt.prototype.Ia = Ff;
var Zl = [];
function om(e) {
  var t = e.g;
  if (t.g == t.l) return !1;
  e.l = e.g.g;
  var r = or(e.g);
  if (t = r >>> 3, !((r &= 7) >= 0 && r <= 5)) throw im(r, e.l);
  if (t < 1) throw Error(`Invalid field number: ${t} (at position ${e.l})`);
  return e.m = t, e.h = r, !0;
}
function Nn(e) {
  switch (e.h) {
    case 0:
      e.h != 0 ? Nn(e) : hu(e.g);
      break;
    case 1:
      jr(e = e.g, e.g + 8);
      break;
    case 2:
      if (e.h != 2) Nn(e);
      else {
        var t = or(e.g);
        jr(e = e.g, e.g + t);
      }
      break;
    case 5:
      jr(e = e.g, e.g + 4);
      break;
    case 3:
      for (t = e.m; ; ) {
        if (!om(e)) throw Error("Unmatched start-group tag: stream EOF");
        if (e.h == 4) {
          if (e.m != t) throw Error("Unmatched end-group tag");
          break;
        }
        Nn(e);
      }
      break;
    default:
      throw im(e.h, e.l);
  }
}
function gn(e, t, r) {
  const i = e.g.l, n = or(e.g), s = e.g.g + n;
  let a = s - i;
  if (a <= 0 && (e.g.l = s, r(t, e, void 0, void 0, void 0), a = s - e.g.g), a) throw Error(`Message parsing ended unexpectedly. Expected to read ${n} bytes, instead read ${n - a} bytes, either the data ended unexpectedly or the message misreported its own length`);
  return e.g.g = s, e.g.l = i, t;
}
function fu(e) {
  var t = or(e.g), r = sm(e = e.g, t);
  if (e = e.h, C3) {
    var i, n = e;
    (i = qs) || (i = qs = new TextDecoder("utf-8", { fatal: !0 })), t = r + t, n = r === 0 && t === n.length ? n : n.subarray(r, t);
    try {
      var s = i.decode(n);
    } catch (o) {
      if (wn === void 0) {
        try {
          i.decode(new Uint8Array([128]));
        } catch {
        }
        try {
          i.decode(new Uint8Array([97])), wn = !0;
        } catch {
          wn = !1;
        }
      }
      throw !wn && (qs = void 0), o;
    }
  } else {
    t = (s = r) + t, r = [];
    let o, u = null;
    for (; s < t; ) {
      var a = e[s++];
      a < 128 ? r.push(a) : a < 224 ? s >= t ? Or() : (o = e[s++], a < 194 || (192 & o) != 128 ? (s--, Or()) : r.push((31 & a) << 6 | 63 & o)) : a < 240 ? s >= t - 1 ? Or() : (o = e[s++], (192 & o) != 128 || a === 224 && o < 160 || a === 237 && o >= 160 || (192 & (i = e[s++])) != 128 ? (s--, Or()) : r.push((15 & a) << 12 | (63 & o) << 6 | 63 & i)) : a <= 244 ? s >= t - 2 ? Or() : (o = e[s++], (192 & o) != 128 || o - 144 + (a << 28) >> 30 != 0 || (192 & (i = e[s++])) != 128 || (192 & (n = e[s++])) != 128 ? (s--, Or()) : (a = (7 & a) << 18 | (63 & o) << 12 | (63 & i) << 6 | 63 & n, a -= 65536, r.push(55296 + (a >> 10 & 1023), 56320 + (1023 & a)))) : Or(), r.length >= 8192 && (u = Ol(u, r), r.length = 0);
    }
    s = Ol(u, r);
  }
  return s;
}
function um(e) {
  const t = or(e.g);
  return am(e.g, t);
}
function Ts(e, t, r) {
  var i = or(e.g);
  for (i = e.g.g + i; e.g.g < i; ) r.push(t(e.g));
}
var bn = [];
let rs;
function Pt(e, t, r) {
  t.g ? t.m(e, t.g, t.h, r, !0) : t.m(e, t.h, r, !0);
}
var U = class {
  constructor(t, r) {
    this.u = Yf(t, r);
  }
  toJSON() {
    return lm(this);
  }
  l() {
    var t = Fy;
    return t.g ? t.l(this, t.g, t.h, !0) : t.l(this, t.h, t.defaultValue, !0);
  }
  clone() {
    const t = this.u;
    return nu(this, t, pe(t), !1);
  }
  O() {
    return !!(2 & Ae(this.u));
  }
};
function lm(e) {
  e = e.u, e = rs ? e : bs(e, iu, void 0, void 0, !1);
  {
    var t = !rs;
    let l = e.length;
    if (l) {
      var r = e[l - 1], i = Ho(r);
      i ? l-- : r = void 0;
      var n = e;
      if (i) {
        e: {
          var s, a = r, o = !1;
          if (a) for (let d in a) isNaN(+d) ? (s ??= {})[d] = a[d] : (i = a[d], Array.isArray(i) && (Yn(i) || Ul(i) && i.size === 0) && (i = null), i == null && (o = !0), i != null && ((s ??= {})[d] = i));
          if (o || (s = a), s) for (let d in s) {
            o = s;
            break e;
          }
          o = null;
        }
        a = o == null ? r != null : o !== r;
      }
      for (; l > 0 && ((s = n[l - 1]) == null || Yn(s) || Ul(s) && s.size === 0); l--) var u = !0;
      (n !== e || a || u) && (t ? (u || a || o) && (n.length = l) : n = Array.prototype.slice.call(n, 0, l), o && n.push(o)), u = n;
    } else u = e;
  }
  return u;
}
function Ql(e) {
  return e ? /^\d+$/.test(e) ? ($s(e), new wo(fe, ke)) : null : ay ||= new wo(0, 0);
}
U.prototype.X = mn, U.prototype.toString = function() {
  try {
    return rs = !0, lm(this).toString();
  } finally {
    rs = !1;
  }
};
var wo = class {
  constructor(t, r) {
    this.h = t >>> 0, this.g = r >>> 0;
  }
};
let ay;
function Jl(e) {
  return e ? /^-?\d+$/.test(e) ? ($s(e), new bo(fe, ke)) : null : oy ||= new bo(0, 0);
}
var bo = class {
  constructor(t, r) {
    this.h = t >>> 0, this.g = r >>> 0;
  }
};
let oy;
function ui(e, t, r) {
  for (; r > 0 || t > 127; ) e.g.push(127 & t | 128), t = (t >>> 7 | r << 25) >>> 0, r >>>= 7;
  e.g.push(t);
}
function Ei(e, t) {
  for (; t > 127; ) e.g.push(127 & t | 128), t >>>= 7;
  e.g.push(t);
}
function ks(e, t) {
  if (t >= 0) Ei(e, t);
  else {
    for (let r = 0; r < 9; r++) e.g.push(127 & t | 128), t >>= 7;
    e.g.push(1);
  }
}
function ln(e, t) {
  e.g.push(t >>> 0 & 255), e.g.push(t >>> 8 & 255), e.g.push(t >>> 16 & 255), e.g.push(t >>> 24 & 255);
}
function fi(e, t) {
  t.length !== 0 && (e.l.push(t), e.h += t.length);
}
function gt(e, t, r) {
  Ei(e.g, 8 * t + r);
}
function mu(e, t) {
  return gt(e, t, 2), t = e.g.end(), fi(e, t), t.push(e.h), t;
}
function gu(e, t) {
  var r = t.pop();
  for (r = e.h + e.g.length() - r; r > 127; ) t.push(127 & r | 128), r >>>= 7, e.h++;
  t.push(r), e.h++;
}
function Es(e, t, r) {
  gt(e, t, 2), Ei(e.g, r.length), fi(e, e.g.end()), fi(e, r);
}
function is(e, t, r, i) {
  r != null && (t = mu(e, t), i(r, e), gu(e, t));
}
function Ut() {
  const e = class {
    constructor() {
      throw Error();
    }
  };
  return Object.setPrototypeOf(e, e.prototype), e;
}
var yu = Ut(), dm = Ut(), _u = Ut(), $u = Ut(), cm = Ut(), pm = Ut(), wu = Ut(), hm = Ut(), fm = Ut(), Si = class {
  constructor(t, r, i) {
    this.g = t, this.h = r, t = yu, this.l = !!t && i === t || !1;
  }
};
function Ss(e, t) {
  return new Si(e, t, yu);
}
function mm(e, t, r, i, n) {
  is(e, r, $m(t, i), n);
}
const uy = Ss((function(e, t, r, i, n) {
  return e.h === 2 && (gn(e, lu(t, i, r), n), !0);
}), mm), ly = Ss((function(e, t, r, i, n) {
  return e.h === 2 && (gn(e, lu(t, i, r, !0), n), !0);
}), mm);
var Is = Symbol(), bu = Symbol(), ed = Symbol(), td = Symbol();
let gm, ym;
function Qr(e, t, r, i) {
  var n = i[e];
  if (n) return n;
  (n = {}).W = (function(c) {
    switch (typeof c) {
      case "boolean":
        return Xf ||= [0, void 0, !0];
      case "number":
        return c > 0 ? void 0 : c === 0 ? Z3 ||= [0, void 0] : [-c, void 0];
      case "string":
        return [0, c];
      case "object":
        return c;
    }
  })(i[0]);
  var s = i[1];
  let a = 1;
  s && s.constructor === Object && (n.ha = s, typeof (s = i[++a]) == "function" && (n.ma = !0, gm ??= s, ym ??= i[a + 1], s = i[a += 2]));
  const o = {};
  for (; s && Array.isArray(s) && s.length && typeof s[0] == "number" && s[0] > 0; ) {
    for (var u = 0; u < s.length; u++) o[s[u]] = s;
    s = i[++a];
  }
  for (u = 1; s !== void 0; ) {
    let c;
    typeof s == "number" && (u += s, s = i[++a]);
    var l = void 0;
    if (s instanceof Si ? c = s : (c = uy, a--), c?.l) {
      s = i[++a], l = i;
      var d = a;
      typeof s == "function" && (s = s(), l[d] = s), l = s;
    }
    for (d = u + 1, typeof (s = i[++a]) == "number" && s < 0 && (d -= s, s = i[++a]); u < d; u++) {
      const p = o[u];
      l ? r(n, u, c, l, p) : t(n, u, c, p);
    }
  }
  return i[e] = n;
}
function _m(e) {
  return Array.isArray(e) ? e[0] instanceof Si ? e : [ly, e] : [e, void 0];
}
function $m(e, t) {
  return e instanceof U ? e.u : Array.isArray(e) ? $r(e, t, !1) : void 0;
}
function vu(e, t, r, i) {
  const n = r.g;
  e[t] = i ? (s, a, o) => n(s, a, o, i) : n;
}
function xu(e, t, r, i, n) {
  const s = r.g;
  let a, o;
  e[t] = (u, l, d) => s(u, l, d, o ||= Qr(bu, vu, xu, i).W, a ||= Tu(i), n);
}
function Tu(e) {
  let t = e[ed];
  if (t != null) return t;
  const r = Qr(bu, vu, xu, e);
  return t = r.ma ? (i, n) => gm(i, n, r) : (i, n) => {
    const s = pe(i);
    for (; om(n) && n.h != 4; ) {
      var a = n.m, o = r[a];
      if (o == null) {
        var u = r.ha;
        u && (u = u[a]) && (u = dy(u)) != null && (o = r[a] = u);
      }
      o != null && o(n, i, a) || (a = (o = n).l, Nn(o), o.ga ? o = void 0 : (u = o.g.g - a, o.g.g = a, o = am(o.g, u)), a = i, o && (yr ||= Symbol(), (u = a[yr]) ? u.push(o) : a[yr] = [o]));
    }
    return 16384 & s && vi(i), !0;
  }, e[ed] = t;
}
function dy(e) {
  const t = (e = _m(e))[0].g;
  if (e = e[1]) {
    const r = Tu(e), i = Qr(bu, vu, xu, e).W;
    return (n, s, a) => t(n, s, a, i, r);
  }
  return t;
}
function As(e, t, r) {
  e[t] = r.h;
}
function Cs(e, t, r, i) {
  let n, s;
  const a = r.h;
  e[t] = (o, u, l) => a(o, u, l, s ||= Qr(Is, As, Cs, i).W, n ||= wm(i));
}
function wm(e) {
  let t = e[td];
  if (!t) {
    const r = Qr(Is, As, Cs, e);
    t = (i, n) => bm(i, n, r), e[td] = t;
  }
  return t;
}
function bm(e, t, r) {
  for (var i = Ae(e), n = +!!(512 & i) - 1, s = e.length, a = 512 & i ? 1 : 0, o = s + (256 & i ? -1 : 0); a < o; a++) {
    const u = e[a];
    if (u == null) continue;
    const l = a - n, d = rd(r, l);
    d && d(t, u, l);
  }
  if (256 & i) {
    i = e[s - 1];
    for (const u in i) n = +u, Number.isNaN(n) || (s = i[n]) != null && (o = rd(r, n)) && o(t, s, n);
  }
  if (e = yr ? e[yr] : void 0) for (fi(t, t.g.end()), r = 0; r < e.length; r++) fi(t, qo(e[r]) || new Uint8Array(0));
}
function rd(e, t) {
  var r = e[t];
  if (r) return r;
  if ((r = e.ha) && (r = r[t])) {
    var i = (r = _m(r))[0].h;
    if (r = r[1]) {
      const n = wm(r), s = Qr(Is, As, Cs, r).W;
      r = e.ma ? ym(s, n) : (a, o, u) => i(a, o, u, s, n);
    } else r = i;
    return e[t] = r;
  }
}
function Ii(e, t) {
  if (Array.isArray(t)) {
    var r = Ae(t);
    if (4 & r) return t;
    for (var i = 0, n = 0; i < t.length; i++) {
      const s = e(t[i]);
      s != null && (t[n++] = s);
    }
    return n < i && (t.length = n), Re(t, -12289 & (5 | r)), 2 & r && Object.freeze(t), t;
  }
}
function Qe(e, t, r) {
  return new Si(e, t, r);
}
function Ai(e, t, r) {
  return new Si(e, t, r);
}
function Je(e, t, r) {
  Te(e, pe(e), t, r);
}
var cy = Ss((function(e, t, r, i, n) {
  return e.h === 2 && (e = gn(e, $r([void 0, void 0], i, !0), n), Ir(i = pe(t)), (n = ur(t, i, r)) instanceof xt ? (2 & n.M) != 0 ? ((n = n.Y()).push(e), Te(t, i, r, n)) : n.Na(e) : Array.isArray(n) ? (2 & Ae(n) && Te(t, i, r, n = Jf(n)), n.push(e)) : Te(t, i, r, [e]), !0);
}), (function(e, t, r, i, n) {
  if (t instanceof xt) t.forEach(((s, a) => {
    is(e, r, $r([a, s], i, !1), n);
  }));
  else if (Array.isArray(t)) for (let s = 0; s < t.length; s++) {
    const a = t[s];
    Array.isArray(a) && is(e, r, $r(a, i, !1), n);
  }
}));
function vm(e, t, r) {
  if (t = (function(i) {
    if (i == null) return i;
    const n = typeof i;
    if (n === "bigint") return String(BigInt.asIntN(64, i));
    if (ws(i)) {
      if (n === "string") return eu(i);
      if (n === "number") return Jo(i);
    }
  })(t), t != null && (typeof t == "string" && Jl(t), t != null))
    switch (gt(e, r, 0), typeof t) {
      case "number":
        e = e.g, pi(t), ui(e, fe, ke);
        break;
      case "bigint":
        r = BigInt.asUintN(64, t), r = new bo(Number(r & BigInt(4294967295)), Number(r >> BigInt(32))), ui(e.g, r.h, r.g);
        break;
      default:
        r = Jl(t), ui(e.g, r.h, r.g);
    }
}
function xm(e, t, r) {
  (t = xi(t)) != null && t != null && (gt(e, r, 0), ks(e.g, t));
}
function Tm(e, t, r) {
  (t = qf(t)) != null && (gt(e, r, 0), e.g.g.push(t ? 1 : 0));
}
function km(e, t, r) {
  (t = _r(t)) != null && Es(e, r, Of(t));
}
function Em(e, t, r, i, n) {
  is(e, r, $m(t, i), n);
}
function Sm(e, t, r) {
  (t = t == null || typeof t == "string" || hn(t) || t instanceof nr ? t : void 0) != null && Es(e, r, cu(t).buffer);
}
function Im(e, t, r) {
  return (e.h === 5 || e.h === 2) && (t = ki(t, pe(t), r, !1, !1), e.h == 2 ? Ts(e, $o, t) : t.push($o(e.g)), !0);
}
var tr = Qe((function(e, t, r) {
  if (e.h !== 1) return !1;
  var i = e.g;
  e = _o(i);
  const n = _o(i);
  i = 2 * (n >> 31) + 1;
  const s = n >>> 20 & 2047;
  return e = 4294967296 * (1048575 & n) + e, Je(t, r, s == 2047 ? e ? NaN : i * (1 / 0) : s == 0 ? 5e-324 * i * e : i * Math.pow(2, s - 1075) * (e + 4503599627370496)), !0;
}), (function(e, t, r) {
  (t = Ar(t)) != null && (gt(e, r, 1), e = e.g, (r = Vf ||= new DataView(new ArrayBuffer(8))).setFloat64(0, +t, !0), fe = r.getUint32(0, !0), ke = r.getUint32(4, !0), ln(e, fe), ln(e, ke));
}), Ut()), Pe = Qe((function(e, t, r) {
  return e.h === 5 && (Je(t, r, $o(e.g)), !0);
}), (function(e, t, r) {
  (t = Ar(t)) != null && (gt(e, r, 5), e = e.g, Xo(t), ln(e, fe));
}), wu), py = Ai(Im, (function(e, t, r) {
  if ((t = Ii(Ar, t)) != null) for (let a = 0; a < t.length; a++) {
    var i = e, n = r, s = t[a];
    s != null && (gt(i, n, 5), i = i.g, Xo(s), ln(i, fe));
  }
}), wu), ku = Ai(Im, (function(e, t, r) {
  if ((t = Ii(Ar, t)) != null && t.length) {
    gt(e, r, 2), Ei(e.g, 4 * t.length);
    for (let i = 0; i < t.length; i++) r = e.g, Xo(t[i]), ln(r, fe);
  }
}), wu), kr = Qe((function(e, t, r) {
  return e.h === 0 && (Je(t, r, pu(e.g, Zo)), !0);
}), vm, pm), ea = Qe((function(e, t, r) {
  return e.h === 0 && (Je(t, r, (e = pu(e.g, Zo)) === 0 ? void 0 : e), !0);
}), vm, pm), hy = Qe((function(e, t, r) {
  return e.h === 0 && (Je(t, r, pu(e.g, Yo)), !0);
}), (function(e, t, r) {
  if ((t = X3(t)) != null && (typeof t == "string" && Ql(t), t != null))
    switch (gt(e, r, 0), typeof t) {
      case "number":
        e = e.g, pi(t), ui(e, fe, ke);
        break;
      case "bigint":
        r = BigInt.asUintN(64, t), r = new wo(Number(r & BigInt(4294967295)), Number(r >> BigInt(32))), ui(e.g, r.h, r.g);
        break;
      default:
        r = Ql(t), ui(e.g, r.h, r.g);
    }
}), Ut()), Ee = Qe((function(e, t, r) {
  return e.h === 0 && (Je(t, r, Tr(e.g)), !0);
}), xm, $u), zs = Ai((function(e, t, r) {
  return (e.h === 0 || e.h === 2) && (t = ki(t, pe(t), r, !1, !1), e.h == 2 ? Ts(e, Tr, t) : t.push(Tr(e.g)), !0);
}), (function(e, t, r) {
  if ((t = Ii(xi, t)) != null && t.length) {
    r = mu(e, r);
    for (let i = 0; i < t.length; i++) ks(e.g, t[i]);
    gu(e, r);
  }
}), $u), si = Qe((function(e, t, r) {
  return e.h === 0 && (Je(t, r, (e = Tr(e.g)) === 0 ? void 0 : e), !0);
}), xm, $u), xe = Qe((function(e, t, r) {
  return e.h === 0 && (Je(t, r, hu(e.g)), !0);
}), Tm, dm), li = Qe((function(e, t, r) {
  return e.h === 0 && (Je(t, r, (e = hu(e.g)) === !1 ? void 0 : e), !0);
}), Tm, dm), We = Ai((function(e, t, r) {
  return e.h === 2 && (e = fu(e), ki(t, pe(t), r, !1).push(e), !0);
}), (function(e, t, r) {
  if ((t = Ii(_r, t)) != null) for (let a = 0; a < t.length; a++) {
    var i = e, n = r, s = t[a];
    s != null && Es(i, n, Of(s));
  }
}), _u), gr = Qe((function(e, t, r) {
  return e.h === 2 && (Je(t, r, (e = fu(e)) === "" ? void 0 : e), !0);
}), km, _u), de = Qe((function(e, t, r) {
  return e.h === 2 && (Je(t, r, fu(e)), !0);
}), km, _u), Le = (function(e, t, r = yu) {
  return new Si(e, t, r);
})((function(e, t, r, i, n) {
  return e.h === 2 && (i = $r(void 0, i, !0), ki(t, pe(t), r, !0).push(i), gn(e, i, n), !0);
}), (function(e, t, r, i, n) {
  if (Array.isArray(t)) for (let s = 0; s < t.length; s++) Em(e, t[s], r, i, n);
})), ce = Ss((function(e, t, r, i, n, s) {
  return e.h === 2 && (em(t, Ae(t), s, r), gn(e, t = lu(t, i, r), n), !0);
}), Em), Am = Qe((function(e, t, r) {
  return e.h === 2 && (Je(t, r, um(e)), !0);
}), Sm, hm), fy = Ai((function(e, t, r) {
  return (e.h === 0 || e.h === 2) && (t = ki(t, pe(t), r, !1, !1), e.h == 2 ? Ts(e, or, t) : t.push(or(e.g)), !0);
}), (function(e, t, r) {
  if ((t = Ii(Wf, t)) != null) for (let a = 0; a < t.length; a++) {
    var i = e, n = r, s = t[a];
    s != null && (gt(i, n, 0), Ei(i.g, s));
  }
}), cm), my = Qe((function(e, t, r) {
  return e.h === 0 && (Je(t, r, (e = or(e.g)) === 0 ? void 0 : e), !0);
}), (function(e, t, r) {
  (t = Wf(t)) != null && t != null && (gt(e, r, 0), Ei(e.g, t));
}), cm), Lt = Qe((function(e, t, r) {
  return e.h === 0 && (Je(t, r, Tr(e.g)), !0);
}), (function(e, t, r) {
  (t = xi(t)) != null && (t = parseInt(t, 10), gt(e, r, 0), ks(e.g, t));
}), fm);
let gy = class {
  constructor(t, r) {
    this.h = t, this.g = r, this.l = ae, this.m = W, this.defaultValue = void 0;
  }
};
function Nt(e, t) {
  return new gy(e, t);
}
function Cr(e, t) {
  return (r, i) => {
    if (bn.length) {
      const s = bn.pop();
      s.o(i), Js(s.g, r, i), r = s;
    } else r = new class {
      constructor(s, a) {
        if (Zl.length) {
          const o = Zl.pop();
          Js(o, s, a), s = o;
        } else s = new class {
          constructor(o, u) {
            this.h = null, this.m = !1, this.g = this.l = this.j = 0, Js(this, o, u);
          }
          clear() {
            this.h = null, this.m = !1, this.g = this.l = this.j = 0, this.ca = !1;
          }
        }(s, a);
        this.g = s, this.l = this.g.g, this.h = this.m = -1, this.o(a);
      }
      o({ ga: s = !1 } = {}) {
        this.ga = s;
      }
    }(r, i);
    try {
      const s = new e(), a = s.u;
      Tu(t)(a, r);
      var n = s;
    } finally {
      r.g.clear(), r.m = -1, r.h = -1, bn.length < 100 && bn.push(r);
    }
    return n;
  };
}
function Os(e) {
  return function() {
    const t = new class {
      constructor() {
        this.l = [], this.h = 0, this.g = new class {
          constructor() {
            this.g = [];
          }
          length() {
            return this.g.length;
          }
          end() {
            const a = this.g;
            return this.g = [], a;
          }
        }();
      }
    }();
    bm(this.u, t, Qr(Is, As, Cs, e)), fi(t, t.g.end());
    const r = new Uint8Array(t.h), i = t.l, n = i.length;
    let s = 0;
    for (let a = 0; a < n; a++) {
      const o = i[a];
      r.set(o, s), s += o.length;
    }
    return t.l = [r], r;
  };
}
var id = class extends U {
  constructor(t) {
    super(t);
  }
}, nd = [0, gr, Qe((function(e, t, r) {
  return e.h === 2 && (Je(t, r, (e = um(e)) === Kr() ? void 0 : e), !0);
}), (function(e, t, r) {
  if (t != null) {
    if (t instanceof U) {
      const i = t.Qa;
      return void (i && (t = i(t), t != null && Es(e, r, cu(t).buffer)));
    }
    if (Array.isArray(t)) return;
  }
  Sm(e, t, r);
}), hm)];
let ta, sd = globalThis.trustedTypes;
function ad(e) {
  ta === void 0 && (ta = (function() {
    let r = null;
    if (!sd) return r;
    try {
      const i = (n) => n;
      r = sd.createPolicy("goog#html", { createHTML: i, createScript: i, createScriptURL: i });
    } catch {
    }
    return r;
  })());
  var t = ta;
  return new class {
    constructor(r) {
      this.g = r;
    }
    toString() {
      return this.g + "";
    }
  }(t ? t.createScriptURL(e) : e);
}
function yy(e, ...t) {
  if (t.length === 0) return ad(e[0]);
  let r = e[0];
  for (let i = 0; i < t.length; i++) r += encodeURIComponent(t[i]) + e[i + 1];
  return ad(r);
}
var Cm = [0, Ee, Lt, xe, -1, zs, Lt, -1], _y = class extends U {
  constructor() {
    super();
  }
}, zm = [0, xe, de, xe, Lt, -1, Ai((function(e, t, r) {
  return (e.h === 0 || e.h === 2) && (t = ki(t, pe(t), r, !1, !1), e.h == 2 ? Ts(e, sy, t) : t.push(Tr(e.g)), !0);
}), (function(e, t, r) {
  if ((t = Ii(xi, t)) != null && t.length) {
    r = mu(e, r);
    for (let i = 0; i < t.length; i++) ks(e.g, t[i]);
    gu(e, r);
  }
}), fm), de, -1, [0, xe, -1], Lt, xe, -1], Om = [0, de, -2], od = class extends U {
  constructor() {
    super();
  }
}, Rm = [0], Mm = [0, Ee, xe, 1, xe, -3], ft = class extends U {
  constructor(t) {
    super(t, 2);
  }
}, Me = {};
Me[336783863] = [0, de, xe, -1, Ee, [0, [1, 2, 3, 4, 5, 6, 7], ce, Rm, ce, zm, ce, Om, ce, Mm, ce, Cm, ce, [0, de, -2], ce, [0, de, Lt]], [0, de], xe, [0, [1, 3], [2, 4], ce, [0, zs], -1, ce, [0, We], -1, Le, [0, de, -1]], de];
var ud = [0, ea, -1, li, -3, ea, zs, gr, si, ea, -1, li, si, li, -2, gr];
function yt(e, t) {
  yo(e, 2, Ti(t), "");
}
function ge(e, t) {
  xs(e, 3, t);
}
function ne(e, t) {
  xs(e, 4, t);
}
var Ye = class extends U {
  constructor(t) {
    super(t, 500);
  }
  o(t) {
    return W(this, 0, 7, t);
  }
}, rn = [-1, {}], ld = [0, de, 1, rn], dd = [0, de, We, rn];
function _t(e, t) {
  es(e, 1, Ye, t);
}
function _e(e, t) {
  xs(e, 10, t);
}
function oe(e, t) {
  xs(e, 15, t);
}
var at = class extends U {
  constructor(t) {
    super(t, 500);
  }
  o(t) {
    return W(this, 0, 1001, t);
  }
}, Bm = [-500, Le, [-500, gr, -1, We, -3, [-2, Me, xe], Le, nd, si, -1, ld, dd, Le, [0, gr, li], gr, ud, si, We, 987, We], 4, Le, [-500, de, -1, [-1, {}], 998, de], Le, [-500, de, We, -1, [-2, {}, xe], 997, We, -1], si, Le, [-500, de, We, rn, 998, We], We, si, ld, dd, Le, [0, gr, -1, rn], We, -2, ud, gr, -1, li, [0, li, my], 978, rn, Le, nd];
at.prototype.g = Os(Bm);
var $y = Cr(at, Bm), wy = class extends U {
  constructor(t) {
    super(t);
  }
}, Dm = class extends U {
  constructor(t) {
    super(t);
  }
  g() {
    return ar(this, wy, 1);
  }
}, Lm = [0, Le, [0, Ee, Pe, de, -1]], Rs = Cr(Dm, Lm), by = class extends U {
  constructor(t) {
    super(t);
  }
}, vy = class extends U {
  constructor(t) {
    super(t);
  }
}, ra = class extends U {
  constructor(t) {
    super(t);
  }
  h() {
    return ae(this, by, 2);
  }
  g() {
    return ar(this, vy, 5);
  }
}, Pm = Cr(class extends U {
  constructor(e) {
    super(e);
  }
}, [0, We, zs, ku, [0, Lt, [0, Ee, -3], [0, Pe, -3], [0, Ee, -1, [0, Le, [0, Ee, -2]]], Le, [0, Pe, -1, de, Pe]], de, -1, kr, Le, [0, Ee, Pe], We, kr]), Um = class extends U {
  constructor(t) {
    super(t);
  }
}, di = Cr(class extends U {
  constructor(e) {
    super(e);
  }
}, [0, Le, [0, Pe, -4]]), Nm = class extends U {
  constructor(t) {
    super(t);
  }
}, yn = Cr(class extends U {
  constructor(e) {
    super(e);
  }
}, [0, Le, [0, Pe, -4]]), xy = class extends U {
  constructor(t) {
    super(t);
  }
}, Ty = [0, Ee, -1, ku, Lt], Fm = class extends U {
  constructor() {
    super();
  }
};
Fm.prototype.g = Os([0, Pe, -4, kr]);
var ky = class extends U {
  constructor(t) {
    super(t);
  }
}, Ey = Cr(class extends U {
  constructor(e) {
    super(e);
  }
}, [0, Le, [0, 1, Ee, de, Lm], kr]), cd = class extends U {
  constructor(t) {
    super(t);
  }
}, Sy = class extends U {
  constructor(t) {
    super(t);
  }
  pa() {
    const t = Qf(this);
    return t ?? Kr();
  }
}, Iy = class extends U {
  constructor(t) {
    super(t);
  }
}, Gm = [1, 2], Ay = Cr(class extends U {
  constructor(e) {
    super(e);
  }
}, [0, Le, [0, Gm, ce, [0, ku], ce, [0, Am], Ee, de], kr]), Eu = class extends U {
  constructor(t) {
    super(t);
  }
}, Vm = [0, de, Ee, Pe, We, -1], pd = class extends U {
  constructor(t) {
    super(t);
  }
}, Cy = [0, xe, -1], hd = class extends U {
  constructor(t) {
    super(t);
  }
}, Fn = [1, 2, 3, 4, 5], ns = class extends U {
  constructor(t) {
    super(t);
  }
  g() {
    return Qf(this) != null;
  }
  h() {
    return _r(xr(this, 2)) != null;
  }
}, we = class extends U {
  constructor(t) {
    super(t);
  }
  g() {
    return qf(xr(this, 2)) ?? !1;
  }
}, qm = [0, Am, de, [0, Ee, kr, -1], [0, hy, kr]], Ce = [0, qm, xe, [0, Fn, ce, Mm, ce, zm, ce, Cm, ce, Rm, ce, Om], Lt], Ms = class extends U {
  constructor(t) {
    super(t);
  }
}, Su = [0, Ce, Pe, -1, Ee], zy = Nt(502141897, Ms);
Me[502141897] = Su;
var Oy = Cr(class extends U {
  constructor(e) {
    super(e);
  }
}, [0, [0, Lt, -1, py, fy], Ty]), Wm = class extends U {
  constructor(t) {
    super(t);
  }
}, jm = class extends U {
  constructor(t) {
    super(t);
  }
}, Iu = [0, Ce, Pe, [0, Ce], xe], Hm = [0, Ce, Su, Iu, Pe, [0, [0, qm]]], Ry = Nt(508968150, jm);
Me[508968150] = Hm, Me[508968149] = Iu;
var Km = class extends U {
  constructor(t) {
    super(t);
  }
}, My = Nt(513916220, Km);
Me[513916220] = [0, Ce, Hm, Ee];
var ti = class extends U {
  constructor(t) {
    super(t);
  }
  h() {
    return ae(this, Eu, 2);
  }
  g() {
    me(this, 2);
  }
}, Xm = [0, Ce, Vm];
Me[478825465] = Xm;
var By = class extends U {
  constructor(t) {
    super(t);
  }
}, Ym = class extends U {
  constructor(t) {
    super(t);
  }
}, Au = class extends U {
  constructor(t) {
    super(t);
  }
}, Cu = class extends U {
  constructor(t) {
    super(t);
  }
}, Zm = class extends U {
  constructor(t) {
    super(t);
  }
}, fd = [0, Ce, [0, Ce], Xm, -1], Qm = [0, Ce, Pe, Ee], zu = [0, Ce, Pe], Jm = [0, Ce, Qm, zu, Pe], Dy = Nt(479097054, Zm);
Me[479097054] = [0, Ce, Jm, fd], Me[463370452] = fd, Me[464864288] = Qm;
var Ly = Nt(462713202, Cu);
Me[462713202] = Jm, Me[474472470] = zu;
var Py = class extends U {
  constructor(t) {
    super(t);
  }
}, e1 = class extends U {
  constructor(t) {
    super(t);
  }
}, t1 = class extends U {
  constructor(t) {
    super(t);
  }
}, r1 = class extends U {
  constructor() {
    super();
  }
}, Ou = [0, Ce, Pe, -1, Ee], vo = [0, Ce, Pe, xe];
r1.prototype.g = Os([0, Ce, zu, [0, Ce], Su, Iu, Ou, vo]);
var i1 = class extends U {
  constructor(t) {
    super(t);
  }
}, Uy = Nt(456383383, i1);
Me[456383383] = [0, Ce, Vm];
var n1 = class extends U {
  constructor(t) {
    super(t);
  }
}, Ny = Nt(476348187, n1);
Me[476348187] = [0, Ce, Cy];
var s1 = class extends U {
  constructor(t) {
    super(t);
  }
}, md = class extends U {
  constructor(t) {
    super(t);
  }
}, a1 = [0, Lt, -1], Fy = Nt(458105876, class extends U {
  constructor(e) {
    super(e);
  }
  g() {
    var e = this.u;
    const t = pe(e), r = 2 & t;
    return e = (function(i, n, s) {
      var a = md;
      const o = 2 & n;
      let u = !1;
      if (s == null) {
        if (o) return Xl();
        s = [];
      } else if (s.constructor === xt) {
        if ((2 & s.M) == 0 || o) return s;
        s = s.Y();
      } else Array.isArray(s) ? u = !!(2 & Ae(s)) : s = [];
      if (o) {
        if (!s.length) return Xl();
        u || (u = !0, vi(s));
      } else u && (u = !1, s = Jf(s));
      return u || (64 & Ae(s) ? ho(s, 32) : 32 & n && gs(s, 32)), Te(i, n, 2, a = new xt(s, a, Y3, void 0)), a;
    })(e, t, ur(e, t, 2)), !r && md && (e.sa = !0), e;
  }
});
Me[458105876] = [0, a1, cy, [!0, kr, [0, de, -1, We]]];
var Ru = class extends U {
  constructor(t) {
    super(t);
  }
}, o1 = Nt(458105758, Ru);
Me[458105758] = [0, Ce, de, a1];
var u1 = class extends U {
  constructor(t) {
    super(t);
  }
}, Gy = Nt(443442058, u1);
Me[443442058] = [0, Ce, de, Ee, Pe, We, -1], Me[514774813] = Ou;
var l1 = class extends U {
  constructor(t) {
    super(t);
  }
}, Vy = Nt(516587230, l1);
function xo(e, t) {
  return t = t ? t.clone() : new Eu(), e.displayNamesLocale !== void 0 ? me(t, 1, Ti(e.displayNamesLocale)) : e.displayNamesLocale === void 0 && me(t, 1), e.maxResults !== void 0 ? Kt(t, 2, e.maxResults) : "maxResults" in e && me(t, 2), e.scoreThreshold !== void 0 ? N(t, 3, e.scoreThreshold) : "scoreThreshold" in e && me(t, 3), e.categoryAllowlist !== void 0 ? ts(t, 4, e.categoryAllowlist) : "categoryAllowlist" in e && me(t, 4), e.categoryDenylist !== void 0 ? ts(t, 5, e.categoryDenylist) : "categoryDenylist" in e && me(t, 5), t;
}
function Mu(e, t = -1, r = "") {
  return { categories: e.map(((i) => ({ index: Dt(vt(i, 1), 0) ?? -1, score: Ie(i, 2) ?? 0, categoryName: Ht(i, 3) ?? "", displayName: Ht(i, 4) ?? "" }))), headIndex: t, headName: r };
}
function d1(e) {
  var t = qr(e, 3, Ar, Vr()), r = qr(e, 2, xi, Vr()), i = qr(e, 1, _r, Vr()), n = qr(e, 9, _r, Vr());
  const s = { categories: [], keypoints: [] };
  for (let a = 0; a < t.length; a++) s.categories.push({ score: t[a], index: r[a] ?? -1, categoryName: i[a] ?? "", displayName: n[a] ?? "" });
  if ((t = ae(e, ra, 4)?.h()) && (s.boundingBox = { originX: vt(t, 1) ?? 0, originY: vt(t, 2) ?? 0, width: vt(t, 3) ?? 0, height: vt(t, 4) ?? 0, angle: 0 }), ae(e, ra, 4)?.g().length) for (const a of ae(e, ra, 4).g()) s.keypoints.push({ x: Un(a, 1) ?? 0, y: Un(a, 2) ?? 0, score: Un(a, 4) ?? 0, label: _r(xr(a, 3)) ?? "" });
  return s;
}
function Bs(e) {
  const t = [];
  for (const r of ar(e, Nm, 1)) t.push({ x: Ie(r, 1) ?? 0, y: Ie(r, 2) ?? 0, z: Ie(r, 3) ?? 0, visibility: Ie(r, 4) ?? 0 });
  return t;
}
function nn(e) {
  const t = [];
  for (const r of ar(e, Um, 1)) t.push({ x: Ie(r, 1) ?? 0, y: Ie(r, 2) ?? 0, z: Ie(r, 3) ?? 0, visibility: Ie(r, 4) ?? 0 });
  return t;
}
function gd(e) {
  return Array.from(e, ((t) => t > 127 ? t - 256 : t));
}
function yd(e, t) {
  if (e.length !== t.length) throw Error(`Cannot compute cosine similarity between embeddings of different sizes (${e.length} vs. ${t.length}).`);
  let r = 0, i = 0, n = 0;
  for (let s = 0; s < e.length; s++) r += e[s] * t[s], i += e[s] * e[s], n += t[s] * t[s];
  if (i <= 0 || n <= 0) throw Error("Cannot compute cosine similarity on embedding with 0 norm.");
  return r / Math.sqrt(i * n);
}
let vn;
Me[516587230] = [0, Ce, Ou, vo, Pe], Me[518928384] = vo;
const qy = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
async function c1() {
  if (vn === void 0) try {
    await WebAssembly.instantiate(qy), vn = !0;
  } catch {
    vn = !1;
  }
  return vn;
}
async function Li(e, t = yy``) {
  const r = await c1() ? "wasm_internal" : "wasm_nosimd_internal";
  return { wasmLoaderPath: `${t}/${e}_${r}.js`, wasmBinaryPath: `${t}/${e}_${r}.wasm` };
}
var Ur = class {
};
function p1() {
  var e = navigator;
  return typeof OffscreenCanvas < "u" && (!(function(t = navigator) {
    return (t = t.userAgent).includes("Safari") && !t.includes("Chrome");
  })(e) || !!((e = e.userAgent.match(/Version\/([\d]+).*Safari/)) && e.length >= 1 && Number(e[1]) >= 17));
}
async function _d(e) {
  if (typeof importScripts != "function") {
    const t = document.createElement("script");
    return t.src = e.toString(), t.crossOrigin = "anonymous", new Promise(((r, i) => {
      t.addEventListener("load", (() => {
        r();
      }), !1), t.addEventListener("error", ((n) => {
        i(n);
      }), !1), document.body.appendChild(t);
    }));
  }
  importScripts(e.toString());
}
function h1(e) {
  return e.videoWidth !== void 0 ? [e.videoWidth, e.videoHeight] : e.naturalWidth !== void 0 ? [e.naturalWidth, e.naturalHeight] : e.displayWidth !== void 0 ? [e.displayWidth, e.displayHeight] : [e.width, e.height];
}
function F(e, t, r) {
  e.m || console.error("No wasm multistream support detected: ensure dependency inclusion of :gl_graph_runner_internal_multi_input target"), r(t = e.i.stringToNewUTF8(t)), e.i._free(t);
}
function $d(e, t, r) {
  if (!e.i.canvas) throw Error("No OpenGL canvas configured.");
  if (r ? e.i._bindTextureToStream(r) : e.i._bindTextureToCanvas(), !(r = e.i.canvas.getContext("webgl2") || e.i.canvas.getContext("webgl"))) throw Error("Failed to obtain WebGL context from the provided canvas. `getContext()` should only be invoked with `webgl` or `webgl2`.");
  e.i.gpuOriginForWebTexturesIsBottomLeft && r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL, !0), r.texImage2D(r.TEXTURE_2D, 0, r.RGBA, r.RGBA, r.UNSIGNED_BYTE, t), e.i.gpuOriginForWebTexturesIsBottomLeft && r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL, !1);
  const [i, n] = h1(t);
  return !e.l || i === e.i.canvas.width && n === e.i.canvas.height || (e.i.canvas.width = i, e.i.canvas.height = n), [i, n];
}
function wd(e, t, r) {
  e.m || console.error("No wasm multistream support detected: ensure dependency inclusion of :gl_graph_runner_internal_multi_input target");
  const i = new Uint32Array(t.length);
  for (let n = 0; n < t.length; n++) i[n] = e.i.stringToNewUTF8(t[n]);
  t = e.i._malloc(4 * i.length), e.i.HEAPU32.set(i, t >> 2), r(t);
  for (const n of i) e.i._free(n);
  e.i._free(t);
}
function Gt(e, t, r) {
  e.i.simpleListeners = e.i.simpleListeners || {}, e.i.simpleListeners[t] = r;
}
function cr(e, t, r) {
  let i = [];
  e.i.simpleListeners = e.i.simpleListeners || {}, e.i.simpleListeners[t] = (n, s, a) => {
    s ? (r(i, a), i = []) : i.push(n);
  };
}
Ur.forVisionTasks = function(e) {
  return Li("vision", e);
}, Ur.forTextTasks = function(e) {
  return Li("text", e);
}, Ur.forGenAiExperimentalTasks = function(e) {
  return Li("genai_experimental", e);
}, Ur.forGenAiTasks = function(e) {
  return Li("genai", e);
}, Ur.forAudioTasks = function(e) {
  return Li("audio", e);
}, Ur.isSimdSupported = function() {
  return c1();
};
async function Wy(e, t, r, i) {
  return e = await (async (n, s, a, o, u) => {
    if (s && await _d(s), !self.ModuleFactory || a && (await _d(a), !self.ModuleFactory)) throw Error("ModuleFactory not set.");
    return self.Module && u && ((s = self.Module).locateFile = u.locateFile, u.mainScriptUrlOrBlob && (s.mainScriptUrlOrBlob = u.mainScriptUrlOrBlob)), u = await self.ModuleFactory(self.Module || u), self.ModuleFactory = self.Module = void 0, new n(u, o);
  })(e, r.wasmLoaderPath, r.assetLoaderPath, t, { locateFile: (n) => n.endsWith(".wasm") ? r.wasmBinaryPath.toString() : r.assetBinaryPath && n.endsWith(".data") ? r.assetBinaryPath.toString() : n }), await e.o(i), e;
}
function ia(e, t) {
  const r = ae(e.baseOptions, ns, 1) || new ns();
  typeof t == "string" ? (me(r, 2, Ti(t)), me(r, 1)) : t instanceof Uint8Array && (me(r, 1, Ko(t, !1)), me(r, 2)), W(e.baseOptions, 0, 1, r);
}
function bd(e) {
  try {
    const t = e.H.length;
    if (t === 1) throw Error(e.H[0].message);
    if (t > 1) throw Error("Encountered multiple errors: " + e.H.map(((r) => r.message)).join(", "));
  } finally {
    e.H = [];
  }
}
function D(e, t) {
  e.B = Math.max(e.B, t);
}
function Ds(e, t) {
  e.A = new Ye(), yt(e.A, "PassThroughCalculator"), ge(e.A, "free_memory"), ne(e.A, "free_memory_unused_out"), _e(t, "free_memory"), _t(t, e.A);
}
function mi(e, t) {
  ge(e.A, t), ne(e.A, t + "_unused_out");
}
function Ls(e) {
  e.g.addBoolToStream(!0, "free_memory", e.B);
}
var Gn = class {
  constructor(t) {
    this.g = t, this.H = [], this.B = 0, this.g.setAutoRenderToScreen(!1);
  }
  l(t, r = !0) {
    if (r) {
      const i = t.baseOptions || {};
      if (t.baseOptions?.modelAssetBuffer && t.baseOptions?.modelAssetPath) throw Error("Cannot set both baseOptions.modelAssetPath and baseOptions.modelAssetBuffer");
      if (!(ae(this.baseOptions, ns, 1)?.g() || ae(this.baseOptions, ns, 1)?.h() || t.baseOptions?.modelAssetBuffer || t.baseOptions?.modelAssetPath)) throw Error("Either baseOptions.modelAssetPath or baseOptions.modelAssetBuffer must be set");
      if ((function(n, s) {
        let a = ae(n.baseOptions, hd, 3);
        if (!a) {
          var o = a = new hd(), u = new od();
          tn(o, 4, Fn, u);
        }
        "delegate" in s && (s.delegate === "GPU" ? (s = a, o = new _y(), tn(s, 2, Fn, o)) : (s = a, o = new od(), tn(s, 4, Fn, o))), W(n.baseOptions, 0, 3, a);
      })(this, i), i.modelAssetPath) return fetch(i.modelAssetPath.toString()).then(((n) => {
        if (n.ok) return n.arrayBuffer();
        throw Error(`Failed to fetch model: ${i.modelAssetPath} (${n.status})`);
      })).then(((n) => {
        try {
          this.g.i.FS_unlink("/model.dat");
        } catch {
        }
        this.g.i.FS_createDataFile("/", "model.dat", new Uint8Array(n), !0, !1, !1), ia(this, "/model.dat"), this.m(), this.J();
      }));
      if (i.modelAssetBuffer instanceof Uint8Array) ia(this, i.modelAssetBuffer);
      else if (i.modelAssetBuffer) return (async function(n) {
        const s = [];
        for (var a = 0; ; ) {
          const { done: o, value: u } = await n.read();
          if (o) break;
          s.push(u), a += u.length;
        }
        if (s.length === 0) return new Uint8Array(0);
        if (s.length === 1) return s[0];
        n = new Uint8Array(a), a = 0;
        for (const o of s) n.set(o, a), a += o.length;
        return n;
      })(i.modelAssetBuffer).then(((n) => {
        ia(this, n), this.m(), this.J();
      }));
    }
    return this.m(), this.J(), Promise.resolve();
  }
  J() {
  }
  ea() {
    let t;
    if (this.g.ea(((r) => {
      t = $y(r);
    })), !t) throw Error("Failed to retrieve CalculatorGraphConfig");
    return t;
  }
  setGraph(t, r) {
    this.g.attachErrorListener(((i, n) => {
      this.H.push(Error(n));
    })), this.g.La(), this.g.setGraph(t, r), this.A = void 0, bd(this);
  }
  finishProcessing() {
    this.g.finishProcessing(), bd(this);
  }
  close() {
    this.A = void 0, this.g.closeGraph();
  }
};
function Xe(e, t) {
  if (!e) throw Error(`Unable to obtain required WebGL resource: ${t}`);
  return e;
}
Gn.prototype.close = Gn.prototype.close, zf("TaskRunner", Gn);
let jy = class {
  constructor(t, r, i, n) {
    this.g = t, this.h = r, this.m = i, this.l = n;
  }
  bind() {
    this.g.bindVertexArray(this.h);
  }
  close() {
    this.g.deleteVertexArray(this.h), this.g.deleteBuffer(this.m), this.g.deleteBuffer(this.l);
  }
};
function vd(e, t, r) {
  const i = e.g;
  if (r = Xe(i.createShader(r), "Failed to create WebGL shader"), i.shaderSource(r, t), i.compileShader(r), !i.getShaderParameter(r, i.COMPILE_STATUS)) throw Error(`Could not compile WebGL shader: ${i.getShaderInfoLog(r)}`);
  return i.attachShader(e.h, r), r;
}
function xd(e, t) {
  const r = e.g, i = Xe(r.createVertexArray(), "Failed to create vertex array");
  r.bindVertexArray(i);
  const n = Xe(r.createBuffer(), "Failed to create buffer");
  r.bindBuffer(r.ARRAY_BUFFER, n), r.enableVertexAttribArray(e.P), r.vertexAttribPointer(e.P, 2, r.FLOAT, !1, 0, 0), r.bufferData(r.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), r.STATIC_DRAW);
  const s = Xe(r.createBuffer(), "Failed to create buffer");
  return r.bindBuffer(r.ARRAY_BUFFER, s), r.enableVertexAttribArray(e.J), r.vertexAttribPointer(e.J, 2, r.FLOAT, !1, 0, 0), r.bufferData(r.ARRAY_BUFFER, new Float32Array(t ? [0, 1, 0, 0, 1, 0, 1, 1] : [0, 0, 0, 1, 1, 1, 1, 0]), r.STATIC_DRAW), r.bindBuffer(r.ARRAY_BUFFER, null), r.bindVertexArray(null), new jy(r, i, n, s);
}
function Bu(e, t) {
  if (e.g) {
    if (t !== e.g) throw Error("Cannot change GL context once initialized");
  } else e.g = t;
}
function _n(e, t, r, i) {
  return Bu(e, t), e.h || (e.m(), e.C()), r ? (e.s || (e.s = xd(e, !0)), r = e.s) : (e.v || (e.v = xd(e, !1)), r = e.v), t.useProgram(e.h), r.bind(), e.l(), e = i(), r.g.bindVertexArray(null), e;
}
function Er(e, t, r) {
  return Bu(e, t), e = Xe(t.createTexture(), "Failed to create texture"), t.bindTexture(t.TEXTURE_2D, e), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_S, t.CLAMP_TO_EDGE), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_T, t.CLAMP_TO_EDGE), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MIN_FILTER, r ?? t.LINEAR), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MAG_FILTER, r ?? t.LINEAR), t.bindTexture(t.TEXTURE_2D, null), e;
}
function Ps(e, t, r) {
  Bu(e, t), e.A || (e.A = Xe(t.createFramebuffer(), "Failed to create framebuffe.")), t.bindFramebuffer(t.FRAMEBUFFER, e.A), t.framebufferTexture2D(t.FRAMEBUFFER, t.COLOR_ATTACHMENT0, t.TEXTURE_2D, r, 0);
}
function Du(e) {
  e.g?.bindFramebuffer(e.g.FRAMEBUFFER, null);
}
var Ci = class {
  H() {
    return `
  precision mediump float;
  varying vec2 vTex;
  uniform sampler2D inputTexture;
  void main() {
    gl_FragColor = texture2D(inputTexture, vTex);
  }
 `;
  }
  m() {
    const t = this.g;
    if (this.h = Xe(t.createProgram(), "Failed to create WebGL program"), this.ba = vd(this, `
  attribute vec2 aVertex;
  attribute vec2 aTex;
  varying vec2 vTex;
  void main(void) {
    gl_Position = vec4(aVertex, 0.0, 1.0);
    vTex = aTex;
  }`, t.VERTEX_SHADER), this.aa = vd(this, this.H(), t.FRAGMENT_SHADER), t.linkProgram(this.h), !t.getProgramParameter(this.h, t.LINK_STATUS)) throw Error(`Error during program linking: ${t.getProgramInfoLog(this.h)}`);
    this.P = t.getAttribLocation(this.h, "aVertex"), this.J = t.getAttribLocation(this.h, "aTex");
  }
  C() {
  }
  l() {
  }
  close() {
    if (this.h) {
      const t = this.g;
      t.deleteProgram(this.h), t.deleteShader(this.ba), t.deleteShader(this.aa);
    }
    this.A && this.g.deleteFramebuffer(this.A), this.v && this.v.close(), this.s && this.s.close();
  }
}, Hy = class extends Ci {
  H() {
    return `
  precision mediump float;
  uniform sampler2D backgroundTexture;
  uniform sampler2D maskTexture;
  uniform sampler2D colorMappingTexture;
  varying vec2 vTex;
  void main() {
    vec4 backgroundColor = texture2D(backgroundTexture, vTex);
    float category = texture2D(maskTexture, vTex).r;
    vec4 categoryColor = texture2D(colorMappingTexture, vec2(category, 0.0));
    gl_FragColor = mix(backgroundColor, categoryColor, categoryColor.a);
  }
 `;
  }
  C() {
    const t = this.g;
    t.activeTexture(t.TEXTURE1), this.B = Er(this, t, t.LINEAR), t.activeTexture(t.TEXTURE2), this.j = Er(this, t, t.NEAREST);
  }
  m() {
    super.m();
    const t = this.g;
    this.L = Xe(t.getUniformLocation(this.h, "backgroundTexture"), "Uniform location"), this.U = Xe(t.getUniformLocation(this.h, "colorMappingTexture"), "Uniform location"), this.K = Xe(t.getUniformLocation(this.h, "maskTexture"), "Uniform location");
  }
  l() {
    super.l();
    const t = this.g;
    t.uniform1i(this.K, 0), t.uniform1i(this.L, 1), t.uniform1i(this.U, 2);
  }
  close() {
    this.B && this.g.deleteTexture(this.B), this.j && this.g.deleteTexture(this.j), super.close();
  }
}, Ky = class extends Ci {
  H() {
    return `
  precision mediump float;
  uniform sampler2D maskTexture;
  uniform sampler2D defaultTexture;
  uniform sampler2D overlayTexture;
  varying vec2 vTex;
  void main() {
    float confidence = texture2D(maskTexture, vTex).r;
    vec4 defaultColor = texture2D(defaultTexture, vTex);
    vec4 overlayColor = texture2D(overlayTexture, vTex);
    // Apply the alpha from the overlay and merge in the default color
    overlayColor = mix(defaultColor, overlayColor, overlayColor.a);
    gl_FragColor = mix(defaultColor, overlayColor, confidence);
  }
 `;
  }
  C() {
    const t = this.g;
    t.activeTexture(t.TEXTURE1), this.j = Er(this, t), t.activeTexture(t.TEXTURE2), this.B = Er(this, t);
  }
  m() {
    super.m();
    const t = this.g;
    this.K = Xe(t.getUniformLocation(this.h, "defaultTexture"), "Uniform location"), this.L = Xe(t.getUniformLocation(this.h, "overlayTexture"), "Uniform location"), this.I = Xe(t.getUniformLocation(this.h, "maskTexture"), "Uniform location");
  }
  l() {
    super.l();
    const t = this.g;
    t.uniform1i(this.I, 0), t.uniform1i(this.K, 1), t.uniform1i(this.L, 2);
  }
  close() {
    this.j && this.g.deleteTexture(this.j), this.B && this.g.deleteTexture(this.B), super.close();
  }
};
function rr(e, t) {
  switch (t) {
    case 0:
      return e.g.find(((r) => r instanceof Uint8Array));
    case 1:
      return e.g.find(((r) => r instanceof Float32Array));
    case 2:
      return e.g.find(((r) => typeof WebGLTexture < "u" && r instanceof WebGLTexture));
    default:
      throw Error(`Type is not supported: ${t}`);
  }
}
function To(e) {
  var t = rr(e, 1);
  if (!t) {
    if (t = rr(e, 0)) t = new Float32Array(t).map(((i) => i / 255));
    else {
      t = new Float32Array(e.width * e.height);
      const i = gi(e);
      var r = Lu(e);
      if (Ps(r, i, f1(e)), "iPad Simulator;iPhone Simulator;iPod Simulator;iPad;iPhone;iPod".split(";").includes(navigator.platform) || navigator.userAgent.includes("Mac") && "document" in self && "ontouchend" in self.document) {
        r = new Float32Array(e.width * e.height * 4), i.readPixels(0, 0, e.width, e.height, i.RGBA, i.FLOAT, r);
        for (let n = 0, s = 0; n < t.length; ++n, s += 4) t[n] = r[s];
      } else i.readPixels(0, 0, e.width, e.height, i.RED, i.FLOAT, t);
    }
    e.g.push(t);
  }
  return t;
}
function f1(e) {
  let t = rr(e, 2);
  if (!t) {
    const r = gi(e);
    t = g1(e);
    const i = To(e), n = m1(e);
    r.texImage2D(r.TEXTURE_2D, 0, n, e.width, e.height, 0, r.RED, r.FLOAT, i), ko(e);
  }
  return t;
}
function gi(e) {
  if (!e.canvas) throw Error("Conversion to different image formats require that a canvas is passed when initializing the image.");
  return e.h || (e.h = Xe(e.canvas.getContext("webgl2"), "You cannot use a canvas that is already bound to a different type of rendering context.")), e.h;
}
function m1(e) {
  if (e = gi(e), !xn) if (e.getExtension("EXT_color_buffer_float") && e.getExtension("OES_texture_float_linear") && e.getExtension("EXT_float_blend")) xn = e.R32F;
  else {
    if (!e.getExtension("EXT_color_buffer_half_float")) throw Error("GPU does not fully support 4-channel float32 or float16 formats");
    xn = e.R16F;
  }
  return xn;
}
function Lu(e) {
  return e.l || (e.l = new Ci()), e.l;
}
function g1(e) {
  const t = gi(e);
  t.viewport(0, 0, e.width, e.height), t.activeTexture(t.TEXTURE0);
  let r = rr(e, 2);
  return r || (r = Er(Lu(e), t, e.m ? t.LINEAR : t.NEAREST), e.g.push(r), e.j = !0), t.bindTexture(t.TEXTURE_2D, r), r;
}
function ko(e) {
  e.h.bindTexture(e.h.TEXTURE_2D, null);
}
var xn, Oe = class {
  constructor(t, r, i, n, s, a, o) {
    this.g = t, this.m = r, this.j = i, this.canvas = n, this.l = s, this.width = a, this.height = o, this.j && --Td === 0 && console.error("You seem to be creating MPMask instances without invoking .close(). This leaks resources.");
  }
  Ga() {
    return !!rr(this, 0);
  }
  ka() {
    return !!rr(this, 1);
  }
  R() {
    return !!rr(this, 2);
  }
  ja() {
    return (r = rr(t = this, 0)) || (r = To(t), r = new Uint8Array(r.map(((i) => 255 * i))), t.g.push(r)), r;
    var t, r;
  }
  ia() {
    return To(this);
  }
  N() {
    return f1(this);
  }
  clone() {
    const t = [];
    for (const r of this.g) {
      let i;
      if (r instanceof Uint8Array) i = new Uint8Array(r);
      else if (r instanceof Float32Array) i = new Float32Array(r);
      else {
        if (!(r instanceof WebGLTexture)) throw Error(`Type is not supported: ${r}`);
        {
          const n = gi(this), s = Lu(this);
          n.activeTexture(n.TEXTURE1), i = Er(s, n, this.m ? n.LINEAR : n.NEAREST), n.bindTexture(n.TEXTURE_2D, i);
          const a = m1(this);
          n.texImage2D(n.TEXTURE_2D, 0, a, this.width, this.height, 0, n.RED, n.FLOAT, null), n.bindTexture(n.TEXTURE_2D, null), Ps(s, n, i), _n(s, n, !1, (() => {
            g1(this), n.clearColor(0, 0, 0, 0), n.clear(n.COLOR_BUFFER_BIT), n.drawArrays(n.TRIANGLE_FAN, 0, 4), ko(this);
          })), Du(s), ko(this);
        }
      }
      t.push(i);
    }
    return new Oe(t, this.m, this.R(), this.canvas, this.l, this.width, this.height);
  }
  close() {
    this.j && gi(this).deleteTexture(rr(this, 2)), Td = -1;
  }
};
Oe.prototype.close = Oe.prototype.close, Oe.prototype.clone = Oe.prototype.clone, Oe.prototype.getAsWebGLTexture = Oe.prototype.N, Oe.prototype.getAsFloat32Array = Oe.prototype.ia, Oe.prototype.getAsUint8Array = Oe.prototype.ja, Oe.prototype.hasWebGLTexture = Oe.prototype.R, Oe.prototype.hasFloat32Array = Oe.prototype.ka, Oe.prototype.hasUint8Array = Oe.prototype.Ga;
var Td = 250;
const Xy = { color: "white", lineWidth: 4, radius: 6 };
function na(e) {
  return { ...Xy, fillColor: (e = e || {}).color, ...e };
}
function Zt(e, t) {
  return e instanceof Function ? e(t) : e;
}
function kd(e, t, r) {
  return Math.max(Math.min(t, r), Math.min(Math.max(t, r), e));
}
function Pi(e) {
  if (!e.l) throw Error("CPU rendering requested but CanvasRenderingContext2D not provided.");
  return e.l;
}
function dn(e) {
  if (!e.j) throw Error("GPU rendering requested but WebGL2RenderingContext not provided.");
  return e.j;
}
function Ed(e, t, r) {
  if (t.R()) r(t.N());
  else {
    const i = t.ka() ? t.ia() : t.ja();
    e.m = e.m ?? new Ci();
    const n = dn(e);
    r((e = new Oe([i], t.m, !1, n.canvas, e.m, t.width, t.height)).N()), e.close();
  }
}
function Sd(e, t, r, i) {
  const n = (function(o) {
    return o.g || (o.g = new Hy()), o.g;
  })(e), s = dn(e), a = Array.isArray(r) ? new ImageData(new Uint8ClampedArray(r), 1, 1) : r;
  _n(n, s, !0, (() => {
    (function(u, l, d, c) {
      const p = u.g;
      if (p.activeTexture(p.TEXTURE0), p.bindTexture(p.TEXTURE_2D, l), p.activeTexture(p.TEXTURE1), p.bindTexture(p.TEXTURE_2D, u.B), p.texImage2D(p.TEXTURE_2D, 0, p.RGBA, p.RGBA, p.UNSIGNED_BYTE, d), u.I && (function(h, f) {
        if (h !== f) return !1;
        h = h.entries(), f = f.entries();
        for (const [_, g] of h) {
          h = _;
          const m = g;
          var y = f.next();
          if (y.done) return !1;
          const [$, w] = y.value;
          if (y = w, h !== $ || m[0] !== y[0] || m[1] !== y[1] || m[2] !== y[2] || m[3] !== y[3]) return !1;
        }
        return !!f.next().done;
      })(u.I, c)) p.activeTexture(p.TEXTURE2), p.bindTexture(p.TEXTURE_2D, u.j);
      else {
        u.I = c;
        const h = Array(1024).fill(0);
        c.forEach(((f, y) => {
          if (f.length !== 4) throw Error(`Color at index ${y} is not a four-channel value.`);
          h[4 * y] = f[0], h[4 * y + 1] = f[1], h[4 * y + 2] = f[2], h[4 * y + 3] = f[3];
        })), p.activeTexture(p.TEXTURE2), p.bindTexture(p.TEXTURE_2D, u.j), p.texImage2D(p.TEXTURE_2D, 0, p.RGBA, 256, 1, 0, p.RGBA, p.UNSIGNED_BYTE, new Uint8Array(h));
      }
    })(n, t, a, i), s.clearColor(0, 0, 0, 0), s.clear(s.COLOR_BUFFER_BIT), s.drawArrays(s.TRIANGLE_FAN, 0, 4);
    const o = n.g;
    o.activeTexture(o.TEXTURE0), o.bindTexture(o.TEXTURE_2D, null), o.activeTexture(o.TEXTURE1), o.bindTexture(o.TEXTURE_2D, null), o.activeTexture(o.TEXTURE2), o.bindTexture(o.TEXTURE_2D, null);
  }));
}
function Id(e, t, r, i) {
  const n = dn(e), s = (function(u) {
    return u.h || (u.h = new Ky()), u.h;
  })(e), a = Array.isArray(r) ? new ImageData(new Uint8ClampedArray(r), 1, 1) : r, o = Array.isArray(i) ? new ImageData(new Uint8ClampedArray(i), 1, 1) : i;
  _n(s, n, !0, (() => {
    var u = s.g;
    u.activeTexture(u.TEXTURE0), u.bindTexture(u.TEXTURE_2D, t), u.activeTexture(u.TEXTURE1), u.bindTexture(u.TEXTURE_2D, s.j), u.texImage2D(u.TEXTURE_2D, 0, u.RGBA, u.RGBA, u.UNSIGNED_BYTE, a), u.activeTexture(u.TEXTURE2), u.bindTexture(u.TEXTURE_2D, s.B), u.texImage2D(u.TEXTURE_2D, 0, u.RGBA, u.RGBA, u.UNSIGNED_BYTE, o), n.clearColor(0, 0, 0, 0), n.clear(n.COLOR_BUFFER_BIT), n.drawArrays(n.TRIANGLE_FAN, 0, 4), n.bindTexture(n.TEXTURE_2D, null), (u = s.g).activeTexture(u.TEXTURE0), u.bindTexture(u.TEXTURE_2D, null), u.activeTexture(u.TEXTURE1), u.bindTexture(u.TEXTURE_2D, null), u.activeTexture(u.TEXTURE2), u.bindTexture(u.TEXTURE_2D, null);
  }));
}
var je = class {
  constructor(t, r) {
    t instanceof CanvasRenderingContext2D || t instanceof OffscreenCanvasRenderingContext2D ? (this.l = t, this.j = r) : this.j = t;
  }
  za(t, r) {
    if (t) {
      var i = Pi(this);
      r = na(r), i.save();
      var n = i.canvas, s = 0;
      for (const a of t) i.fillStyle = Zt(r.fillColor, { index: s, from: a }), i.strokeStyle = Zt(r.color, { index: s, from: a }), i.lineWidth = Zt(r.lineWidth, { index: s, from: a }), (t = new Path2D()).arc(a.x * n.width, a.y * n.height, Zt(r.radius, { index: s, from: a }), 0, 2 * Math.PI), i.fill(t), i.stroke(t), ++s;
      i.restore();
    }
  }
  ya(t, r, i) {
    if (t && r) {
      var n = Pi(this);
      i = na(i), n.save();
      var s = n.canvas, a = 0;
      for (const o of r) {
        n.beginPath(), r = t[o.start];
        const u = t[o.end];
        r && u && (n.strokeStyle = Zt(i.color, { index: a, from: r, to: u }), n.lineWidth = Zt(i.lineWidth, { index: a, from: r, to: u }), n.moveTo(r.x * s.width, r.y * s.height), n.lineTo(u.x * s.width, u.y * s.height)), ++a, n.stroke();
      }
      n.restore();
    }
  }
  va(t, r) {
    const i = Pi(this);
    r = na(r), i.save(), i.beginPath(), i.lineWidth = Zt(r.lineWidth, {}), i.strokeStyle = Zt(r.color, {}), i.fillStyle = Zt(r.fillColor, {}), i.moveTo(t.originX, t.originY), i.lineTo(t.originX + t.width, t.originY), i.lineTo(t.originX + t.width, t.originY + t.height), i.lineTo(t.originX, t.originY + t.height), i.lineTo(t.originX, t.originY), i.stroke(), i.fill(), i.restore();
  }
  wa(t, r, i = [0, 0, 0, 255]) {
    this.l ? (function(n, s, a, o) {
      const u = dn(n);
      Ed(n, s, ((l) => {
        Sd(n, l, a, o), (l = Pi(n)).drawImage(u.canvas, 0, 0, l.canvas.width, l.canvas.height);
      }));
    })(this, t, i, r) : Sd(this, t.N(), i, r);
  }
  xa(t, r, i) {
    this.l ? (function(n, s, a, o) {
      const u = dn(n);
      Ed(n, s, ((l) => {
        Id(n, l, a, o), (l = Pi(n)).drawImage(u.canvas, 0, 0, l.canvas.width, l.canvas.height);
      }));
    })(this, t, r, i) : Id(this, t.N(), r, i);
  }
  close() {
    this.g?.close(), this.g = void 0, this.h?.close(), this.h = void 0, this.m?.close(), this.m = void 0;
  }
};
function jt(e, t) {
  switch (t) {
    case 0:
      return e.g.find(((r) => r instanceof ImageData));
    case 1:
      return e.g.find(((r) => typeof ImageBitmap < "u" && r instanceof ImageBitmap));
    case 2:
      return e.g.find(((r) => typeof WebGLTexture < "u" && r instanceof WebGLTexture));
    default:
      throw Error(`Type is not supported: ${t}`);
  }
}
function y1(e) {
  var t = jt(e, 0);
  if (!t) {
    t = yi(e);
    const r = Us(e), i = new Uint8Array(e.width * e.height * 4);
    Ps(r, t, Vn(e)), t.readPixels(0, 0, e.width, e.height, t.RGBA, t.UNSIGNED_BYTE, i), Du(r), t = new ImageData(new Uint8ClampedArray(i.buffer), e.width, e.height), e.g.push(t);
  }
  return t;
}
function Vn(e) {
  let t = jt(e, 2);
  if (!t) {
    const r = yi(e);
    t = qn(e);
    const i = jt(e, 1) || y1(e);
    r.texImage2D(r.TEXTURE_2D, 0, r.RGBA, r.RGBA, r.UNSIGNED_BYTE, i), Zi(e);
  }
  return t;
}
function yi(e) {
  if (!e.canvas) throw Error("Conversion to different image formats require that a canvas is passed when iniitializing the image.");
  return e.h || (e.h = Xe(e.canvas.getContext("webgl2"), "You cannot use a canvas that is already bound to a different type of rendering context.")), e.h;
}
function Us(e) {
  return e.l || (e.l = new Ci()), e.l;
}
function qn(e) {
  const t = yi(e);
  t.viewport(0, 0, e.width, e.height), t.activeTexture(t.TEXTURE0);
  let r = jt(e, 2);
  return r || (r = Er(Us(e), t), e.g.push(r), e.m = !0), t.bindTexture(t.TEXTURE_2D, r), r;
}
function Zi(e) {
  e.h.bindTexture(e.h.TEXTURE_2D, null);
}
function Ad(e) {
  const t = yi(e);
  return _n(Us(e), t, !0, (() => (function(r, i) {
    const n = r.canvas;
    if (n.width === r.width && n.height === r.height) return i();
    const s = n.width, a = n.height;
    return n.width = r.width, n.height = r.height, r = i(), n.width = s, n.height = a, r;
  })(e, (() => {
    if (t.bindFramebuffer(t.FRAMEBUFFER, null), t.clearColor(0, 0, 0, 0), t.clear(t.COLOR_BUFFER_BIT), t.drawArrays(t.TRIANGLE_FAN, 0, 4), !(e.canvas instanceof OffscreenCanvas)) throw Error("Conversion to ImageBitmap requires that the MediaPipe Tasks is initialized with an OffscreenCanvas");
    return e.canvas.transferToImageBitmap();
  }))));
}
je.prototype.close = je.prototype.close, je.prototype.drawConfidenceMask = je.prototype.xa, je.prototype.drawCategoryMask = je.prototype.wa, je.prototype.drawBoundingBox = je.prototype.va, je.prototype.drawConnectors = je.prototype.ya, je.prototype.drawLandmarks = je.prototype.za, je.lerp = function(e, t, r, i, n) {
  return kd(i * (1 - (e - t) / (r - t)) + n * (1 - (r - e) / (r - t)), i, n);
}, je.clamp = kd, zf("DrawingUtils", je);
var Be = class {
  constructor(t, r, i, n, s, a, o) {
    this.g = t, this.j = r, this.m = i, this.canvas = n, this.l = s, this.width = a, this.height = o, (this.j || this.m) && --Cd === 0 && console.error("You seem to be creating MPImage instances without invoking .close(). This leaks resources.");
  }
  Fa() {
    return !!jt(this, 0);
  }
  la() {
    return !!jt(this, 1);
  }
  R() {
    return !!jt(this, 2);
  }
  Da() {
    return y1(this);
  }
  Ca() {
    var t = jt(this, 1);
    return t || (Vn(this), qn(this), t = Ad(this), Zi(this), this.g.push(t), this.j = !0), t;
  }
  N() {
    return Vn(this);
  }
  clone() {
    const t = [];
    for (const r of this.g) {
      let i;
      if (r instanceof ImageData) i = new ImageData(r.data, this.width, this.height);
      else if (r instanceof WebGLTexture) {
        const n = yi(this), s = Us(this);
        n.activeTexture(n.TEXTURE1), i = Er(s, n), n.bindTexture(n.TEXTURE_2D, i), n.texImage2D(n.TEXTURE_2D, 0, n.RGBA, this.width, this.height, 0, n.RGBA, n.UNSIGNED_BYTE, null), n.bindTexture(n.TEXTURE_2D, null), Ps(s, n, i), _n(s, n, !1, (() => {
          qn(this), n.clearColor(0, 0, 0, 0), n.clear(n.COLOR_BUFFER_BIT), n.drawArrays(n.TRIANGLE_FAN, 0, 4), Zi(this);
        })), Du(s), Zi(this);
      } else {
        if (!(r instanceof ImageBitmap)) throw Error(`Type is not supported: ${r}`);
        Vn(this), qn(this), i = Ad(this), Zi(this);
      }
      t.push(i);
    }
    return new Be(t, this.la(), this.R(), this.canvas, this.l, this.width, this.height);
  }
  close() {
    this.j && jt(this, 1).close(), this.m && yi(this).deleteTexture(jt(this, 2)), Cd = -1;
  }
};
Be.prototype.close = Be.prototype.close, Be.prototype.clone = Be.prototype.clone, Be.prototype.getAsWebGLTexture = Be.prototype.N, Be.prototype.getAsImageBitmap = Be.prototype.Ca, Be.prototype.getAsImageData = Be.prototype.Da, Be.prototype.hasWebGLTexture = Be.prototype.R, Be.prototype.hasImageBitmap = Be.prototype.la, Be.prototype.hasImageData = Be.prototype.Fa;
var Cd = 250;
function Ft(...e) {
  return e.map((([t, r]) => ({ start: t, end: r })));
}
const Yy = /* @__PURE__ */ (function(e) {
  return class extends e {
    La() {
      this.i._registerModelResourcesGraphService();
    }
  };
})((zd = class {
  constructor(e, t) {
    this.l = !0, this.i = e, this.g = null, this.h = 0, this.m = typeof this.i._addIntToInputStream == "function", t !== void 0 ? this.i.canvas = t : p1() ? this.i.canvas = new OffscreenCanvas(1, 1) : (console.warn("OffscreenCanvas not supported and GraphRunner constructor glCanvas parameter is undefined. Creating backup canvas."), this.i.canvas = document.createElement("canvas"));
  }
  async initializeGraph(e) {
    const t = await (await fetch(e)).arrayBuffer();
    e = !(e.endsWith(".pbtxt") || e.endsWith(".textproto")), this.setGraph(new Uint8Array(t), e);
  }
  setGraphFromString(e) {
    this.setGraph(new TextEncoder().encode(e), !1);
  }
  setGraph(e, t) {
    const r = e.length, i = this.i._malloc(r);
    this.i.HEAPU8.set(e, i), t ? this.i._changeBinaryGraph(r, i) : this.i._changeTextGraph(r, i), this.i._free(i);
  }
  configureAudio(e, t, r, i, n) {
    this.i._configureAudio || console.warn('Attempting to use configureAudio without support for input audio. Is build dep ":gl_graph_runner_audio" missing?'), F(this, i || "input_audio", ((s) => {
      F(this, n = n || "audio_header", ((a) => {
        this.i._configureAudio(s, a, e, t ?? 0, r);
      }));
    }));
  }
  setAutoResizeCanvas(e) {
    this.l = e;
  }
  setAutoRenderToScreen(e) {
    this.i._setAutoRenderToScreen(e);
  }
  setGpuBufferVerticalFlip(e) {
    this.i.gpuOriginForWebTexturesIsBottomLeft = e;
  }
  ea(e) {
    Gt(this, "__graph_config__", ((t) => {
      e(t);
    })), F(this, "__graph_config__", ((t) => {
      this.i._getGraphConfig(t, void 0);
    })), delete this.i.simpleListeners.__graph_config__;
  }
  attachErrorListener(e) {
    this.i.errorListener = e;
  }
  attachEmptyPacketListener(e, t) {
    this.i.emptyPacketListeners = this.i.emptyPacketListeners || {}, this.i.emptyPacketListeners[e] = t;
  }
  addAudioToStream(e, t, r) {
    this.addAudioToStreamWithShape(e, 0, 0, t, r);
  }
  addAudioToStreamWithShape(e, t, r, i, n) {
    const s = 4 * e.length;
    this.h !== s && (this.g && this.i._free(this.g), this.g = this.i._malloc(s), this.h = s), this.i.HEAPF32.set(e, this.g / 4), F(this, i, ((a) => {
      this.i._addAudioToInputStream(this.g, t, r, a, n);
    }));
  }
  addGpuBufferToStream(e, t, r) {
    F(this, t, ((i) => {
      const [n, s] = $d(this, e, i);
      this.i._addBoundTextureToStream(i, n, s, r);
    }));
  }
  addBoolToStream(e, t, r) {
    F(this, t, ((i) => {
      this.i._addBoolToInputStream(e, i, r);
    }));
  }
  addDoubleToStream(e, t, r) {
    F(this, t, ((i) => {
      this.i._addDoubleToInputStream(e, i, r);
    }));
  }
  addFloatToStream(e, t, r) {
    F(this, t, ((i) => {
      this.i._addFloatToInputStream(e, i, r);
    }));
  }
  addIntToStream(e, t, r) {
    F(this, t, ((i) => {
      this.i._addIntToInputStream(e, i, r);
    }));
  }
  addUintToStream(e, t, r) {
    F(this, t, ((i) => {
      this.i._addUintToInputStream(e, i, r);
    }));
  }
  addStringToStream(e, t, r) {
    F(this, t, ((i) => {
      F(this, e, ((n) => {
        this.i._addStringToInputStream(n, i, r);
      }));
    }));
  }
  addStringRecordToStream(e, t, r) {
    F(this, t, ((i) => {
      wd(this, Object.keys(e), ((n) => {
        wd(this, Object.values(e), ((s) => {
          this.i._addFlatHashMapToInputStream(n, s, Object.keys(e).length, i, r);
        }));
      }));
    }));
  }
  addProtoToStream(e, t, r, i) {
    F(this, r, ((n) => {
      F(this, t, ((s) => {
        const a = this.i._malloc(e.length);
        this.i.HEAPU8.set(e, a), this.i._addProtoToInputStream(a, e.length, s, n, i), this.i._free(a);
      }));
    }));
  }
  addEmptyPacketToStream(e, t) {
    F(this, e, ((r) => {
      this.i._addEmptyPacketToInputStream(r, t);
    }));
  }
  addBoolVectorToStream(e, t, r) {
    F(this, t, ((i) => {
      const n = this.i._allocateBoolVector(e.length);
      if (!n) throw Error("Unable to allocate new bool vector on heap.");
      for (const s of e) this.i._addBoolVectorEntry(n, s);
      this.i._addBoolVectorToInputStream(n, i, r);
    }));
  }
  addDoubleVectorToStream(e, t, r) {
    F(this, t, ((i) => {
      const n = this.i._allocateDoubleVector(e.length);
      if (!n) throw Error("Unable to allocate new double vector on heap.");
      for (const s of e) this.i._addDoubleVectorEntry(n, s);
      this.i._addDoubleVectorToInputStream(n, i, r);
    }));
  }
  addFloatVectorToStream(e, t, r) {
    F(this, t, ((i) => {
      const n = this.i._allocateFloatVector(e.length);
      if (!n) throw Error("Unable to allocate new float vector on heap.");
      for (const s of e) this.i._addFloatVectorEntry(n, s);
      this.i._addFloatVectorToInputStream(n, i, r);
    }));
  }
  addIntVectorToStream(e, t, r) {
    F(this, t, ((i) => {
      const n = this.i._allocateIntVector(e.length);
      if (!n) throw Error("Unable to allocate new int vector on heap.");
      for (const s of e) this.i._addIntVectorEntry(n, s);
      this.i._addIntVectorToInputStream(n, i, r);
    }));
  }
  addUintVectorToStream(e, t, r) {
    F(this, t, ((i) => {
      const n = this.i._allocateUintVector(e.length);
      if (!n) throw Error("Unable to allocate new unsigned int vector on heap.");
      for (const s of e) this.i._addUintVectorEntry(n, s);
      this.i._addUintVectorToInputStream(n, i, r);
    }));
  }
  addStringVectorToStream(e, t, r) {
    F(this, t, ((i) => {
      const n = this.i._allocateStringVector(e.length);
      if (!n) throw Error("Unable to allocate new string vector on heap.");
      for (const s of e) F(this, s, ((a) => {
        this.i._addStringVectorEntry(n, a);
      }));
      this.i._addStringVectorToInputStream(n, i, r);
    }));
  }
  addBoolToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      this.i._addBoolToInputSidePacket(e, r);
    }));
  }
  addDoubleToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      this.i._addDoubleToInputSidePacket(e, r);
    }));
  }
  addFloatToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      this.i._addFloatToInputSidePacket(e, r);
    }));
  }
  addIntToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      this.i._addIntToInputSidePacket(e, r);
    }));
  }
  addUintToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      this.i._addUintToInputSidePacket(e, r);
    }));
  }
  addStringToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      F(this, e, ((i) => {
        this.i._addStringToInputSidePacket(i, r);
      }));
    }));
  }
  addProtoToInputSidePacket(e, t, r) {
    F(this, r, ((i) => {
      F(this, t, ((n) => {
        const s = this.i._malloc(e.length);
        this.i.HEAPU8.set(e, s), this.i._addProtoToInputSidePacket(s, e.length, n, i), this.i._free(s);
      }));
    }));
  }
  addBoolVectorToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      const i = this.i._allocateBoolVector(e.length);
      if (!i) throw Error("Unable to allocate new bool vector on heap.");
      for (const n of e) this.i._addBoolVectorEntry(i, n);
      this.i._addBoolVectorToInputSidePacket(i, r);
    }));
  }
  addDoubleVectorToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      const i = this.i._allocateDoubleVector(e.length);
      if (!i) throw Error("Unable to allocate new double vector on heap.");
      for (const n of e) this.i._addDoubleVectorEntry(i, n);
      this.i._addDoubleVectorToInputSidePacket(i, r);
    }));
  }
  addFloatVectorToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      const i = this.i._allocateFloatVector(e.length);
      if (!i) throw Error("Unable to allocate new float vector on heap.");
      for (const n of e) this.i._addFloatVectorEntry(i, n);
      this.i._addFloatVectorToInputSidePacket(i, r);
    }));
  }
  addIntVectorToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      const i = this.i._allocateIntVector(e.length);
      if (!i) throw Error("Unable to allocate new int vector on heap.");
      for (const n of e) this.i._addIntVectorEntry(i, n);
      this.i._addIntVectorToInputSidePacket(i, r);
    }));
  }
  addUintVectorToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      const i = this.i._allocateUintVector(e.length);
      if (!i) throw Error("Unable to allocate new unsigned int vector on heap.");
      for (const n of e) this.i._addUintVectorEntry(i, n);
      this.i._addUintVectorToInputSidePacket(i, r);
    }));
  }
  addStringVectorToInputSidePacket(e, t) {
    F(this, t, ((r) => {
      const i = this.i._allocateStringVector(e.length);
      if (!i) throw Error("Unable to allocate new string vector on heap.");
      for (const n of e) F(this, n, ((s) => {
        this.i._addStringVectorEntry(i, s);
      }));
      this.i._addStringVectorToInputSidePacket(i, r);
    }));
  }
  attachBoolListener(e, t) {
    Gt(this, e, t), F(this, e, ((r) => {
      this.i._attachBoolListener(r);
    }));
  }
  attachBoolVectorListener(e, t) {
    cr(this, e, t), F(this, e, ((r) => {
      this.i._attachBoolVectorListener(r);
    }));
  }
  attachIntListener(e, t) {
    Gt(this, e, t), F(this, e, ((r) => {
      this.i._attachIntListener(r);
    }));
  }
  attachIntVectorListener(e, t) {
    cr(this, e, t), F(this, e, ((r) => {
      this.i._attachIntVectorListener(r);
    }));
  }
  attachUintListener(e, t) {
    Gt(this, e, t), F(this, e, ((r) => {
      this.i._attachUintListener(r);
    }));
  }
  attachUintVectorListener(e, t) {
    cr(this, e, t), F(this, e, ((r) => {
      this.i._attachUintVectorListener(r);
    }));
  }
  attachDoubleListener(e, t) {
    Gt(this, e, t), F(this, e, ((r) => {
      this.i._attachDoubleListener(r);
    }));
  }
  attachDoubleVectorListener(e, t) {
    cr(this, e, t), F(this, e, ((r) => {
      this.i._attachDoubleVectorListener(r);
    }));
  }
  attachFloatListener(e, t) {
    Gt(this, e, t), F(this, e, ((r) => {
      this.i._attachFloatListener(r);
    }));
  }
  attachFloatVectorListener(e, t) {
    cr(this, e, t), F(this, e, ((r) => {
      this.i._attachFloatVectorListener(r);
    }));
  }
  attachStringListener(e, t) {
    Gt(this, e, t), F(this, e, ((r) => {
      this.i._attachStringListener(r);
    }));
  }
  attachStringVectorListener(e, t) {
    cr(this, e, t), F(this, e, ((r) => {
      this.i._attachStringVectorListener(r);
    }));
  }
  attachProtoListener(e, t, r) {
    Gt(this, e, t), F(this, e, ((i) => {
      this.i._attachProtoListener(i, r || !1);
    }));
  }
  attachProtoVectorListener(e, t, r) {
    cr(this, e, t), F(this, e, ((i) => {
      this.i._attachProtoVectorListener(i, r || !1);
    }));
  }
  attachAudioListener(e, t, r) {
    this.i._attachAudioListener || console.warn('Attempting to use attachAudioListener without support for output audio. Is build dep ":gl_graph_runner_audio_out" missing?'), Gt(this, e, ((i, n) => {
      i = new Float32Array(i.buffer, i.byteOffset, i.length / 4), t(i, n);
    })), F(this, e, ((i) => {
      this.i._attachAudioListener(i, r || !1);
    }));
  }
  finishProcessing() {
    this.i._waitUntilIdle();
  }
  closeGraph() {
    this.i._closeGraph(), this.i.simpleListeners = void 0, this.i.emptyPacketListeners = void 0;
  }
}, class extends zd {
  get fa() {
    return this.i;
  }
  ra(e, t, r) {
    F(this, t, ((i) => {
      const [n, s] = $d(this, e, i);
      this.fa._addBoundTextureAsImageToStream(i, n, s, r);
    }));
  }
  V(e, t) {
    Gt(this, e, t), F(this, e, ((r) => {
      this.fa._attachImageListener(r);
    }));
  }
  da(e, t) {
    cr(this, e, t), F(this, e, ((r) => {
      this.fa._attachImageVectorListener(r);
    }));
  }
}));
var zd, Tt = class extends Yy {
};
async function te(e, t, r) {
  return (async function(i, n, s, a) {
    return Wy(i, n, s, a);
  })(e, r.canvas ?? (p1() ? void 0 : document.createElement("canvas")), t, r);
}
function _1(e, t, r, i) {
  if (e.U) {
    const s = new Fm();
    if (r?.regionOfInterest) {
      if (!e.qa) throw Error("This task doesn't support region-of-interest.");
      var n = r.regionOfInterest;
      if (n.left >= n.right || n.top >= n.bottom) throw Error("Expected RectF with left < right and top < bottom.");
      if (n.left < 0 || n.top < 0 || n.right > 1 || n.bottom > 1) throw Error("Expected RectF values to be in [0,1].");
      N(s, 1, (n.left + n.right) / 2), N(s, 2, (n.top + n.bottom) / 2), N(s, 4, n.right - n.left), N(s, 3, n.bottom - n.top);
    } else N(s, 1, 0.5), N(s, 2, 0.5), N(s, 4, 1), N(s, 3, 1);
    if (r?.rotationDegrees) {
      if (r?.rotationDegrees % 90 != 0) throw Error("Expected rotation to be a multiple of 90°.");
      if (N(s, 5, -Math.PI * r.rotationDegrees / 180), r?.rotationDegrees % 180 != 0) {
        const [a, o] = h1(t);
        r = Ie(s, 3) * o / a, n = Ie(s, 4) * a / o, N(s, 4, r), N(s, 3, n);
      }
    }
    e.g.addProtoToStream(s.g(), "mediapipe.NormalizedRect", e.U, i);
  }
  e.g.ra(t, e.ba, i ?? performance.now()), e.finishProcessing();
}
function kt(e, t, r) {
  if (e.baseOptions?.g()) throw Error("Task is not initialized with image mode. 'runningMode' must be set to 'IMAGE'.");
  _1(e, t, r, e.B + 1);
}
function Xt(e, t, r, i) {
  if (!e.baseOptions?.g()) throw Error("Task is not initialized with video mode. 'runningMode' must be set to 'VIDEO'.");
  _1(e, t, r, i);
}
function _i(e, t, r, i) {
  var n = t.data;
  const s = t.width, a = s * (t = t.height);
  if ((n instanceof Uint8Array || n instanceof Float32Array) && n.length !== a) throw Error("Unsupported channel count: " + n.length / a);
  return e = new Oe([n], r, !1, e.g.i.canvas, e.P, s, t), i ? e.clone() : e;
}
var Ze = class extends Gn {
  constructor(t, r, i, n) {
    super(t), this.g = t, this.ba = r, this.U = i, this.qa = n, this.P = new Ci();
  }
  l(t, r = !0) {
    if ("runningMode" in t && un(this.baseOptions, 2, !!t.runningMode && t.runningMode !== "IMAGE"), t.canvas !== void 0 && this.g.i.canvas !== t.canvas) throw Error("You must create a new task to reset the canvas.");
    return super.l(t, r);
  }
  close() {
    this.P.close(), super.close();
  }
};
Ze.prototype.close = Ze.prototype.close;
var ot = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "image_in", "norm_rect_in", !1), this.j = { detections: [] }, W(t = this.h = new Ms(), 0, 1, r = new we()), N(this.h, 2, 0.5), N(this.h, 3, 0.3);
  }
  get baseOptions() {
    return ae(this.h, we, 1);
  }
  set baseOptions(t) {
    W(this.h, 0, 1, t);
  }
  o(t) {
    return "minDetectionConfidence" in t && N(this.h, 2, t.minDetectionConfidence ?? 0.5), "minSuppressionThreshold" in t && N(this.h, 3, t.minSuppressionThreshold ?? 0.3), this.l(t);
  }
  D(t, r) {
    return this.j = { detections: [] }, kt(this, t, r), this.j;
  }
  F(t, r, i) {
    return this.j = { detections: [] }, Xt(this, t, i, r), this.j;
  }
  m() {
    var t = new at();
    _e(t, "image_in"), _e(t, "norm_rect_in"), oe(t, "detections");
    const r = new ft();
    Pt(r, zy, this.h);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.face_detector.FaceDetectorGraph"), ge(i, "IMAGE:image_in"), ge(i, "NORM_RECT:norm_rect_in"), ne(i, "DETECTIONS:detections"), i.o(r), _t(t, i), this.g.attachProtoVectorListener("detections", ((n, s) => {
      for (const a of n) n = Pm(a), this.j.detections.push(d1(n));
      D(this, s);
    })), this.g.attachEmptyPacketListener("detections", ((n) => {
      D(this, n);
    })), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
ot.prototype.detectForVideo = ot.prototype.F, ot.prototype.detect = ot.prototype.D, ot.prototype.setOptions = ot.prototype.o, ot.createFromModelPath = async function(e, t) {
  return te(ot, e, { baseOptions: { modelAssetPath: t } });
}, ot.createFromModelBuffer = function(e, t) {
  return te(ot, e, { baseOptions: { modelAssetBuffer: t } });
}, ot.createFromOptions = function(e, t) {
  return te(ot, e, t);
};
var Pu = Ft([61, 146], [146, 91], [91, 181], [181, 84], [84, 17], [17, 314], [314, 405], [405, 321], [321, 375], [375, 291], [61, 185], [185, 40], [40, 39], [39, 37], [37, 0], [0, 267], [267, 269], [269, 270], [270, 409], [409, 291], [78, 95], [95, 88], [88, 178], [178, 87], [87, 14], [14, 317], [317, 402], [402, 318], [318, 324], [324, 308], [78, 191], [191, 80], [80, 81], [81, 82], [82, 13], [13, 312], [312, 311], [311, 310], [310, 415], [415, 308]), Uu = Ft([263, 249], [249, 390], [390, 373], [373, 374], [374, 380], [380, 381], [381, 382], [382, 362], [263, 466], [466, 388], [388, 387], [387, 386], [386, 385], [385, 384], [384, 398], [398, 362]), Nu = Ft([276, 283], [283, 282], [282, 295], [295, 285], [300, 293], [293, 334], [334, 296], [296, 336]), $1 = Ft([474, 475], [475, 476], [476, 477], [477, 474]), Fu = Ft([33, 7], [7, 163], [163, 144], [144, 145], [145, 153], [153, 154], [154, 155], [155, 133], [33, 246], [246, 161], [161, 160], [160, 159], [159, 158], [158, 157], [157, 173], [173, 133]), Gu = Ft([46, 53], [53, 52], [52, 65], [65, 55], [70, 63], [63, 105], [105, 66], [66, 107]), w1 = Ft([469, 470], [470, 471], [471, 472], [472, 469]), Vu = Ft([10, 338], [338, 297], [297, 332], [332, 284], [284, 251], [251, 389], [389, 356], [356, 454], [454, 323], [323, 361], [361, 288], [288, 397], [397, 365], [365, 379], [379, 378], [378, 400], [400, 377], [377, 152], [152, 148], [148, 176], [176, 149], [149, 150], [150, 136], [136, 172], [172, 58], [58, 132], [132, 93], [93, 234], [234, 127], [127, 162], [162, 21], [21, 54], [54, 103], [103, 67], [67, 109], [109, 10]), b1 = [...Pu, ...Uu, ...Nu, ...Fu, ...Gu, ...Vu], v1 = Ft([127, 34], [34, 139], [139, 127], [11, 0], [0, 37], [37, 11], [232, 231], [231, 120], [120, 232], [72, 37], [37, 39], [39, 72], [128, 121], [121, 47], [47, 128], [232, 121], [121, 128], [128, 232], [104, 69], [69, 67], [67, 104], [175, 171], [171, 148], [148, 175], [118, 50], [50, 101], [101, 118], [73, 39], [39, 40], [40, 73], [9, 151], [151, 108], [108, 9], [48, 115], [115, 131], [131, 48], [194, 204], [204, 211], [211, 194], [74, 40], [40, 185], [185, 74], [80, 42], [42, 183], [183, 80], [40, 92], [92, 186], [186, 40], [230, 229], [229, 118], [118, 230], [202, 212], [212, 214], [214, 202], [83, 18], [18, 17], [17, 83], [76, 61], [61, 146], [146, 76], [160, 29], [29, 30], [30, 160], [56, 157], [157, 173], [173, 56], [106, 204], [204, 194], [194, 106], [135, 214], [214, 192], [192, 135], [203, 165], [165, 98], [98, 203], [21, 71], [71, 68], [68, 21], [51, 45], [45, 4], [4, 51], [144, 24], [24, 23], [23, 144], [77, 146], [146, 91], [91, 77], [205, 50], [50, 187], [187, 205], [201, 200], [200, 18], [18, 201], [91, 106], [106, 182], [182, 91], [90, 91], [91, 181], [181, 90], [85, 84], [84, 17], [17, 85], [206, 203], [203, 36], [36, 206], [148, 171], [171, 140], [140, 148], [92, 40], [40, 39], [39, 92], [193, 189], [189, 244], [244, 193], [159, 158], [158, 28], [28, 159], [247, 246], [246, 161], [161, 247], [236, 3], [3, 196], [196, 236], [54, 68], [68, 104], [104, 54], [193, 168], [168, 8], [8, 193], [117, 228], [228, 31], [31, 117], [189, 193], [193, 55], [55, 189], [98, 97], [97, 99], [99, 98], [126, 47], [47, 100], [100, 126], [166, 79], [79, 218], [218, 166], [155, 154], [154, 26], [26, 155], [209, 49], [49, 131], [131, 209], [135, 136], [136, 150], [150, 135], [47, 126], [126, 217], [217, 47], [223, 52], [52, 53], [53, 223], [45, 51], [51, 134], [134, 45], [211, 170], [170, 140], [140, 211], [67, 69], [69, 108], [108, 67], [43, 106], [106, 91], [91, 43], [230, 119], [119, 120], [120, 230], [226, 130], [130, 247], [247, 226], [63, 53], [53, 52], [52, 63], [238, 20], [20, 242], [242, 238], [46, 70], [70, 156], [156, 46], [78, 62], [62, 96], [96, 78], [46, 53], [53, 63], [63, 46], [143, 34], [34, 227], [227, 143], [123, 117], [117, 111], [111, 123], [44, 125], [125, 19], [19, 44], [236, 134], [134, 51], [51, 236], [216, 206], [206, 205], [205, 216], [154, 153], [153, 22], [22, 154], [39, 37], [37, 167], [167, 39], [200, 201], [201, 208], [208, 200], [36, 142], [142, 100], [100, 36], [57, 212], [212, 202], [202, 57], [20, 60], [60, 99], [99, 20], [28, 158], [158, 157], [157, 28], [35, 226], [226, 113], [113, 35], [160, 159], [159, 27], [27, 160], [204, 202], [202, 210], [210, 204], [113, 225], [225, 46], [46, 113], [43, 202], [202, 204], [204, 43], [62, 76], [76, 77], [77, 62], [137, 123], [123, 116], [116, 137], [41, 38], [38, 72], [72, 41], [203, 129], [129, 142], [142, 203], [64, 98], [98, 240], [240, 64], [49, 102], [102, 64], [64, 49], [41, 73], [73, 74], [74, 41], [212, 216], [216, 207], [207, 212], [42, 74], [74, 184], [184, 42], [169, 170], [170, 211], [211, 169], [170, 149], [149, 176], [176, 170], [105, 66], [66, 69], [69, 105], [122, 6], [6, 168], [168, 122], [123, 147], [147, 187], [187, 123], [96, 77], [77, 90], [90, 96], [65, 55], [55, 107], [107, 65], [89, 90], [90, 180], [180, 89], [101, 100], [100, 120], [120, 101], [63, 105], [105, 104], [104, 63], [93, 137], [137, 227], [227, 93], [15, 86], [86, 85], [85, 15], [129, 102], [102, 49], [49, 129], [14, 87], [87, 86], [86, 14], [55, 8], [8, 9], [9, 55], [100, 47], [47, 121], [121, 100], [145, 23], [23, 22], [22, 145], [88, 89], [89, 179], [179, 88], [6, 122], [122, 196], [196, 6], [88, 95], [95, 96], [96, 88], [138, 172], [172, 136], [136, 138], [215, 58], [58, 172], [172, 215], [115, 48], [48, 219], [219, 115], [42, 80], [80, 81], [81, 42], [195, 3], [3, 51], [51, 195], [43, 146], [146, 61], [61, 43], [171, 175], [175, 199], [199, 171], [81, 82], [82, 38], [38, 81], [53, 46], [46, 225], [225, 53], [144, 163], [163, 110], [110, 144], [52, 65], [65, 66], [66, 52], [229, 228], [228, 117], [117, 229], [34, 127], [127, 234], [234, 34], [107, 108], [108, 69], [69, 107], [109, 108], [108, 151], [151, 109], [48, 64], [64, 235], [235, 48], [62, 78], [78, 191], [191, 62], [129, 209], [209, 126], [126, 129], [111, 35], [35, 143], [143, 111], [117, 123], [123, 50], [50, 117], [222, 65], [65, 52], [52, 222], [19, 125], [125, 141], [141, 19], [221, 55], [55, 65], [65, 221], [3, 195], [195, 197], [197, 3], [25, 7], [7, 33], [33, 25], [220, 237], [237, 44], [44, 220], [70, 71], [71, 139], [139, 70], [122, 193], [193, 245], [245, 122], [247, 130], [130, 33], [33, 247], [71, 21], [21, 162], [162, 71], [170, 169], [169, 150], [150, 170], [188, 174], [174, 196], [196, 188], [216, 186], [186, 92], [92, 216], [2, 97], [97, 167], [167, 2], [141, 125], [125, 241], [241, 141], [164, 167], [167, 37], [37, 164], [72, 38], [38, 12], [12, 72], [38, 82], [82, 13], [13, 38], [63, 68], [68, 71], [71, 63], [226, 35], [35, 111], [111, 226], [101, 50], [50, 205], [205, 101], [206, 92], [92, 165], [165, 206], [209, 198], [198, 217], [217, 209], [165, 167], [167, 97], [97, 165], [220, 115], [115, 218], [218, 220], [133, 112], [112, 243], [243, 133], [239, 238], [238, 241], [241, 239], [214, 135], [135, 169], [169, 214], [190, 173], [173, 133], [133, 190], [171, 208], [208, 32], [32, 171], [125, 44], [44, 237], [237, 125], [86, 87], [87, 178], [178, 86], [85, 86], [86, 179], [179, 85], [84, 85], [85, 180], [180, 84], [83, 84], [84, 181], [181, 83], [201, 83], [83, 182], [182, 201], [137, 93], [93, 132], [132, 137], [76, 62], [62, 183], [183, 76], [61, 76], [76, 184], [184, 61], [57, 61], [61, 185], [185, 57], [212, 57], [57, 186], [186, 212], [214, 207], [207, 187], [187, 214], [34, 143], [143, 156], [156, 34], [79, 239], [239, 237], [237, 79], [123, 137], [137, 177], [177, 123], [44, 1], [1, 4], [4, 44], [201, 194], [194, 32], [32, 201], [64, 102], [102, 129], [129, 64], [213, 215], [215, 138], [138, 213], [59, 166], [166, 219], [219, 59], [242, 99], [99, 97], [97, 242], [2, 94], [94, 141], [141, 2], [75, 59], [59, 235], [235, 75], [24, 110], [110, 228], [228, 24], [25, 130], [130, 226], [226, 25], [23, 24], [24, 229], [229, 23], [22, 23], [23, 230], [230, 22], [26, 22], [22, 231], [231, 26], [112, 26], [26, 232], [232, 112], [189, 190], [190, 243], [243, 189], [221, 56], [56, 190], [190, 221], [28, 56], [56, 221], [221, 28], [27, 28], [28, 222], [222, 27], [29, 27], [27, 223], [223, 29], [30, 29], [29, 224], [224, 30], [247, 30], [30, 225], [225, 247], [238, 79], [79, 20], [20, 238], [166, 59], [59, 75], [75, 166], [60, 75], [75, 240], [240, 60], [147, 177], [177, 215], [215, 147], [20, 79], [79, 166], [166, 20], [187, 147], [147, 213], [213, 187], [112, 233], [233, 244], [244, 112], [233, 128], [128, 245], [245, 233], [128, 114], [114, 188], [188, 128], [114, 217], [217, 174], [174, 114], [131, 115], [115, 220], [220, 131], [217, 198], [198, 236], [236, 217], [198, 131], [131, 134], [134, 198], [177, 132], [132, 58], [58, 177], [143, 35], [35, 124], [124, 143], [110, 163], [163, 7], [7, 110], [228, 110], [110, 25], [25, 228], [356, 389], [389, 368], [368, 356], [11, 302], [302, 267], [267, 11], [452, 350], [350, 349], [349, 452], [302, 303], [303, 269], [269, 302], [357, 343], [343, 277], [277, 357], [452, 453], [453, 357], [357, 452], [333, 332], [332, 297], [297, 333], [175, 152], [152, 377], [377, 175], [347, 348], [348, 330], [330, 347], [303, 304], [304, 270], [270, 303], [9, 336], [336, 337], [337, 9], [278, 279], [279, 360], [360, 278], [418, 262], [262, 431], [431, 418], [304, 408], [408, 409], [409, 304], [310, 415], [415, 407], [407, 310], [270, 409], [409, 410], [410, 270], [450, 348], [348, 347], [347, 450], [422, 430], [430, 434], [434, 422], [313, 314], [314, 17], [17, 313], [306, 307], [307, 375], [375, 306], [387, 388], [388, 260], [260, 387], [286, 414], [414, 398], [398, 286], [335, 406], [406, 418], [418, 335], [364, 367], [367, 416], [416, 364], [423, 358], [358, 327], [327, 423], [251, 284], [284, 298], [298, 251], [281, 5], [5, 4], [4, 281], [373, 374], [374, 253], [253, 373], [307, 320], [320, 321], [321, 307], [425, 427], [427, 411], [411, 425], [421, 313], [313, 18], [18, 421], [321, 405], [405, 406], [406, 321], [320, 404], [404, 405], [405, 320], [315, 16], [16, 17], [17, 315], [426, 425], [425, 266], [266, 426], [377, 400], [400, 369], [369, 377], [322, 391], [391, 269], [269, 322], [417, 465], [465, 464], [464, 417], [386, 257], [257, 258], [258, 386], [466, 260], [260, 388], [388, 466], [456, 399], [399, 419], [419, 456], [284, 332], [332, 333], [333, 284], [417, 285], [285, 8], [8, 417], [346, 340], [340, 261], [261, 346], [413, 441], [441, 285], [285, 413], [327, 460], [460, 328], [328, 327], [355, 371], [371, 329], [329, 355], [392, 439], [439, 438], [438, 392], [382, 341], [341, 256], [256, 382], [429, 420], [420, 360], [360, 429], [364, 394], [394, 379], [379, 364], [277, 343], [343, 437], [437, 277], [443, 444], [444, 283], [283, 443], [275, 440], [440, 363], [363, 275], [431, 262], [262, 369], [369, 431], [297, 338], [338, 337], [337, 297], [273, 375], [375, 321], [321, 273], [450, 451], [451, 349], [349, 450], [446, 342], [342, 467], [467, 446], [293, 334], [334, 282], [282, 293], [458, 461], [461, 462], [462, 458], [276, 353], [353, 383], [383, 276], [308, 324], [324, 325], [325, 308], [276, 300], [300, 293], [293, 276], [372, 345], [345, 447], [447, 372], [352, 345], [345, 340], [340, 352], [274, 1], [1, 19], [19, 274], [456, 248], [248, 281], [281, 456], [436, 427], [427, 425], [425, 436], [381, 256], [256, 252], [252, 381], [269, 391], [391, 393], [393, 269], [200, 199], [199, 428], [428, 200], [266, 330], [330, 329], [329, 266], [287, 273], [273, 422], [422, 287], [250, 462], [462, 328], [328, 250], [258, 286], [286, 384], [384, 258], [265, 353], [353, 342], [342, 265], [387, 259], [259, 257], [257, 387], [424, 431], [431, 430], [430, 424], [342, 353], [353, 276], [276, 342], [273, 335], [335, 424], [424, 273], [292, 325], [325, 307], [307, 292], [366, 447], [447, 345], [345, 366], [271, 303], [303, 302], [302, 271], [423, 266], [266, 371], [371, 423], [294, 455], [455, 460], [460, 294], [279, 278], [278, 294], [294, 279], [271, 272], [272, 304], [304, 271], [432, 434], [434, 427], [427, 432], [272, 407], [407, 408], [408, 272], [394, 430], [430, 431], [431, 394], [395, 369], [369, 400], [400, 395], [334, 333], [333, 299], [299, 334], [351, 417], [417, 168], [168, 351], [352, 280], [280, 411], [411, 352], [325, 319], [319, 320], [320, 325], [295, 296], [296, 336], [336, 295], [319, 403], [403, 404], [404, 319], [330, 348], [348, 349], [349, 330], [293, 298], [298, 333], [333, 293], [323, 454], [454, 447], [447, 323], [15, 16], [16, 315], [315, 15], [358, 429], [429, 279], [279, 358], [14, 15], [15, 316], [316, 14], [285, 336], [336, 9], [9, 285], [329, 349], [349, 350], [350, 329], [374, 380], [380, 252], [252, 374], [318, 402], [402, 403], [403, 318], [6, 197], [197, 419], [419, 6], [318, 319], [319, 325], [325, 318], [367, 364], [364, 365], [365, 367], [435, 367], [367, 397], [397, 435], [344, 438], [438, 439], [439, 344], [272, 271], [271, 311], [311, 272], [195, 5], [5, 281], [281, 195], [273, 287], [287, 291], [291, 273], [396, 428], [428, 199], [199, 396], [311, 271], [271, 268], [268, 311], [283, 444], [444, 445], [445, 283], [373, 254], [254, 339], [339, 373], [282, 334], [334, 296], [296, 282], [449, 347], [347, 346], [346, 449], [264, 447], [447, 454], [454, 264], [336, 296], [296, 299], [299, 336], [338, 10], [10, 151], [151, 338], [278, 439], [439, 455], [455, 278], [292, 407], [407, 415], [415, 292], [358, 371], [371, 355], [355, 358], [340, 345], [345, 372], [372, 340], [346, 347], [347, 280], [280, 346], [442, 443], [443, 282], [282, 442], [19, 94], [94, 370], [370, 19], [441, 442], [442, 295], [295, 441], [248, 419], [419, 197], [197, 248], [263, 255], [255, 359], [359, 263], [440, 275], [275, 274], [274, 440], [300, 383], [383, 368], [368, 300], [351, 412], [412, 465], [465, 351], [263, 467], [467, 466], [466, 263], [301, 368], [368, 389], [389, 301], [395, 378], [378, 379], [379, 395], [412, 351], [351, 419], [419, 412], [436, 426], [426, 322], [322, 436], [2, 164], [164, 393], [393, 2], [370, 462], [462, 461], [461, 370], [164, 0], [0, 267], [267, 164], [302, 11], [11, 12], [12, 302], [268, 12], [12, 13], [13, 268], [293, 300], [300, 301], [301, 293], [446, 261], [261, 340], [340, 446], [330, 266], [266, 425], [425, 330], [426, 423], [423, 391], [391, 426], [429, 355], [355, 437], [437, 429], [391, 327], [327, 326], [326, 391], [440, 457], [457, 438], [438, 440], [341, 382], [382, 362], [362, 341], [459, 457], [457, 461], [461, 459], [434, 430], [430, 394], [394, 434], [414, 463], [463, 362], [362, 414], [396, 369], [369, 262], [262, 396], [354, 461], [461, 457], [457, 354], [316, 403], [403, 402], [402, 316], [315, 404], [404, 403], [403, 315], [314, 405], [405, 404], [404, 314], [313, 406], [406, 405], [405, 313], [421, 418], [418, 406], [406, 421], [366, 401], [401, 361], [361, 366], [306, 408], [408, 407], [407, 306], [291, 409], [409, 408], [408, 291], [287, 410], [410, 409], [409, 287], [432, 436], [436, 410], [410, 432], [434, 416], [416, 411], [411, 434], [264, 368], [368, 383], [383, 264], [309, 438], [438, 457], [457, 309], [352, 376], [376, 401], [401, 352], [274, 275], [275, 4], [4, 274], [421, 428], [428, 262], [262, 421], [294, 327], [327, 358], [358, 294], [433, 416], [416, 367], [367, 433], [289, 455], [455, 439], [439, 289], [462, 370], [370, 326], [326, 462], [2, 326], [326, 370], [370, 2], [305, 460], [460, 455], [455, 305], [254, 449], [449, 448], [448, 254], [255, 261], [261, 446], [446, 255], [253, 450], [450, 449], [449, 253], [252, 451], [451, 450], [450, 252], [256, 452], [452, 451], [451, 256], [341, 453], [453, 452], [452, 341], [413, 464], [464, 463], [463, 413], [441, 413], [413, 414], [414, 441], [258, 442], [442, 441], [441, 258], [257, 443], [443, 442], [442, 257], [259, 444], [444, 443], [443, 259], [260, 445], [445, 444], [444, 260], [467, 342], [342, 445], [445, 467], [459, 458], [458, 250], [250, 459], [289, 392], [392, 290], [290, 289], [290, 328], [328, 460], [460, 290], [376, 433], [433, 435], [435, 376], [250, 290], [290, 392], [392, 250], [411, 416], [416, 433], [433, 411], [341, 463], [463, 464], [464, 341], [453, 464], [464, 465], [465, 453], [357, 465], [465, 412], [412, 357], [343, 412], [412, 399], [399, 343], [360, 363], [363, 440], [440, 360], [437, 399], [399, 456], [456, 437], [420, 456], [456, 363], [363, 420], [401, 435], [435, 288], [288, 401], [372, 383], [383, 353], [353, 372], [339, 255], [255, 249], [249, 339], [448, 261], [261, 255], [255, 448], [133, 243], [243, 190], [190, 133], [133, 155], [155, 112], [112, 133], [33, 246], [246, 247], [247, 33], [33, 130], [130, 25], [25, 33], [398, 384], [384, 286], [286, 398], [362, 398], [398, 414], [414, 362], [362, 463], [463, 341], [341, 362], [263, 359], [359, 467], [467, 263], [263, 249], [249, 255], [255, 263], [466, 467], [467, 260], [260, 466], [75, 60], [60, 166], [166, 75], [238, 239], [239, 79], [79, 238], [162, 127], [127, 139], [139, 162], [72, 11], [11, 37], [37, 72], [121, 232], [232, 120], [120, 121], [73, 72], [72, 39], [39, 73], [114, 128], [128, 47], [47, 114], [233, 232], [232, 128], [128, 233], [103, 104], [104, 67], [67, 103], [152, 175], [175, 148], [148, 152], [119, 118], [118, 101], [101, 119], [74, 73], [73, 40], [40, 74], [107, 9], [9, 108], [108, 107], [49, 48], [48, 131], [131, 49], [32, 194], [194, 211], [211, 32], [184, 74], [74, 185], [185, 184], [191, 80], [80, 183], [183, 191], [185, 40], [40, 186], [186, 185], [119, 230], [230, 118], [118, 119], [210, 202], [202, 214], [214, 210], [84, 83], [83, 17], [17, 84], [77, 76], [76, 146], [146, 77], [161, 160], [160, 30], [30, 161], [190, 56], [56, 173], [173, 190], [182, 106], [106, 194], [194, 182], [138, 135], [135, 192], [192, 138], [129, 203], [203, 98], [98, 129], [54, 21], [21, 68], [68, 54], [5, 51], [51, 4], [4, 5], [145, 144], [144, 23], [23, 145], [90, 77], [77, 91], [91, 90], [207, 205], [205, 187], [187, 207], [83, 201], [201, 18], [18, 83], [181, 91], [91, 182], [182, 181], [180, 90], [90, 181], [181, 180], [16, 85], [85, 17], [17, 16], [205, 206], [206, 36], [36, 205], [176, 148], [148, 140], [140, 176], [165, 92], [92, 39], [39, 165], [245, 193], [193, 244], [244, 245], [27, 159], [159, 28], [28, 27], [30, 247], [247, 161], [161, 30], [174, 236], [236, 196], [196, 174], [103, 54], [54, 104], [104, 103], [55, 193], [193, 8], [8, 55], [111, 117], [117, 31], [31, 111], [221, 189], [189, 55], [55, 221], [240, 98], [98, 99], [99, 240], [142, 126], [126, 100], [100, 142], [219, 166], [166, 218], [218, 219], [112, 155], [155, 26], [26, 112], [198, 209], [209, 131], [131, 198], [169, 135], [135, 150], [150, 169], [114, 47], [47, 217], [217, 114], [224, 223], [223, 53], [53, 224], [220, 45], [45, 134], [134, 220], [32, 211], [211, 140], [140, 32], [109, 67], [67, 108], [108, 109], [146, 43], [43, 91], [91, 146], [231, 230], [230, 120], [120, 231], [113, 226], [226, 247], [247, 113], [105, 63], [63, 52], [52, 105], [241, 238], [238, 242], [242, 241], [124, 46], [46, 156], [156, 124], [95, 78], [78, 96], [96, 95], [70, 46], [46, 63], [63, 70], [116, 143], [143, 227], [227, 116], [116, 123], [123, 111], [111, 116], [1, 44], [44, 19], [19, 1], [3, 236], [236, 51], [51, 3], [207, 216], [216, 205], [205, 207], [26, 154], [154, 22], [22, 26], [165, 39], [39, 167], [167, 165], [199, 200], [200, 208], [208, 199], [101, 36], [36, 100], [100, 101], [43, 57], [57, 202], [202, 43], [242, 20], [20, 99], [99, 242], [56, 28], [28, 157], [157, 56], [124, 35], [35, 113], [113, 124], [29, 160], [160, 27], [27, 29], [211, 204], [204, 210], [210, 211], [124, 113], [113, 46], [46, 124], [106, 43], [43, 204], [204, 106], [96, 62], [62, 77], [77, 96], [227, 137], [137, 116], [116, 227], [73, 41], [41, 72], [72, 73], [36, 203], [203, 142], [142, 36], [235, 64], [64, 240], [240, 235], [48, 49], [49, 64], [64, 48], [42, 41], [41, 74], [74, 42], [214, 212], [212, 207], [207, 214], [183, 42], [42, 184], [184, 183], [210, 169], [169, 211], [211, 210], [140, 170], [170, 176], [176, 140], [104, 105], [105, 69], [69, 104], [193, 122], [122, 168], [168, 193], [50, 123], [123, 187], [187, 50], [89, 96], [96, 90], [90, 89], [66, 65], [65, 107], [107, 66], [179, 89], [89, 180], [180, 179], [119, 101], [101, 120], [120, 119], [68, 63], [63, 104], [104, 68], [234, 93], [93, 227], [227, 234], [16, 15], [15, 85], [85, 16], [209, 129], [129, 49], [49, 209], [15, 14], [14, 86], [86, 15], [107, 55], [55, 9], [9, 107], [120, 100], [100, 121], [121, 120], [153, 145], [145, 22], [22, 153], [178, 88], [88, 179], [179, 178], [197, 6], [6, 196], [196, 197], [89, 88], [88, 96], [96, 89], [135, 138], [138, 136], [136, 135], [138, 215], [215, 172], [172, 138], [218, 115], [115, 219], [219, 218], [41, 42], [42, 81], [81, 41], [5, 195], [195, 51], [51, 5], [57, 43], [43, 61], [61, 57], [208, 171], [171, 199], [199, 208], [41, 81], [81, 38], [38, 41], [224, 53], [53, 225], [225, 224], [24, 144], [144, 110], [110, 24], [105, 52], [52, 66], [66, 105], [118, 229], [229, 117], [117, 118], [227, 34], [34, 234], [234, 227], [66, 107], [107, 69], [69, 66], [10, 109], [109, 151], [151, 10], [219, 48], [48, 235], [235, 219], [183, 62], [62, 191], [191, 183], [142, 129], [129, 126], [126, 142], [116, 111], [111, 143], [143, 116], [118, 117], [117, 50], [50, 118], [223, 222], [222, 52], [52, 223], [94, 19], [19, 141], [141, 94], [222, 221], [221, 65], [65, 222], [196, 3], [3, 197], [197, 196], [45, 220], [220, 44], [44, 45], [156, 70], [70, 139], [139, 156], [188, 122], [122, 245], [245, 188], [139, 71], [71, 162], [162, 139], [149, 170], [170, 150], [150, 149], [122, 188], [188, 196], [196, 122], [206, 216], [216, 92], [92, 206], [164, 2], [2, 167], [167, 164], [242, 141], [141, 241], [241, 242], [0, 164], [164, 37], [37, 0], [11, 72], [72, 12], [12, 11], [12, 38], [38, 13], [13, 12], [70, 63], [63, 71], [71, 70], [31, 226], [226, 111], [111, 31], [36, 101], [101, 205], [205, 36], [203, 206], [206, 165], [165, 203], [126, 209], [209, 217], [217, 126], [98, 165], [165, 97], [97, 98], [237, 220], [220, 218], [218, 237], [237, 239], [239, 241], [241, 237], [210, 214], [214, 169], [169, 210], [140, 171], [171, 32], [32, 140], [241, 125], [125, 237], [237, 241], [179, 86], [86, 178], [178, 179], [180, 85], [85, 179], [179, 180], [181, 84], [84, 180], [180, 181], [182, 83], [83, 181], [181, 182], [194, 201], [201, 182], [182, 194], [177, 137], [137, 132], [132, 177], [184, 76], [76, 183], [183, 184], [185, 61], [61, 184], [184, 185], [186, 57], [57, 185], [185, 186], [216, 212], [212, 186], [186, 216], [192, 214], [214, 187], [187, 192], [139, 34], [34, 156], [156, 139], [218, 79], [79, 237], [237, 218], [147, 123], [123, 177], [177, 147], [45, 44], [44, 4], [4, 45], [208, 201], [201, 32], [32, 208], [98, 64], [64, 129], [129, 98], [192, 213], [213, 138], [138, 192], [235, 59], [59, 219], [219, 235], [141, 242], [242, 97], [97, 141], [97, 2], [2, 141], [141, 97], [240, 75], [75, 235], [235, 240], [229, 24], [24, 228], [228, 229], [31, 25], [25, 226], [226, 31], [230, 23], [23, 229], [229, 230], [231, 22], [22, 230], [230, 231], [232, 26], [26, 231], [231, 232], [233, 112], [112, 232], [232, 233], [244, 189], [189, 243], [243, 244], [189, 221], [221, 190], [190, 189], [222, 28], [28, 221], [221, 222], [223, 27], [27, 222], [222, 223], [224, 29], [29, 223], [223, 224], [225, 30], [30, 224], [224, 225], [113, 247], [247, 225], [225, 113], [99, 60], [60, 240], [240, 99], [213, 147], [147, 215], [215, 213], [60, 20], [20, 166], [166, 60], [192, 187], [187, 213], [213, 192], [243, 112], [112, 244], [244, 243], [244, 233], [233, 245], [245, 244], [245, 128], [128, 188], [188, 245], [188, 114], [114, 174], [174, 188], [134, 131], [131, 220], [220, 134], [174, 217], [217, 236], [236, 174], [236, 198], [198, 134], [134, 236], [215, 177], [177, 58], [58, 215], [156, 143], [143, 124], [124, 156], [25, 110], [110, 7], [7, 25], [31, 228], [228, 25], [25, 31], [264, 356], [356, 368], [368, 264], [0, 11], [11, 267], [267, 0], [451, 452], [452, 349], [349, 451], [267, 302], [302, 269], [269, 267], [350, 357], [357, 277], [277, 350], [350, 452], [452, 357], [357, 350], [299, 333], [333, 297], [297, 299], [396, 175], [175, 377], [377, 396], [280, 347], [347, 330], [330, 280], [269, 303], [303, 270], [270, 269], [151, 9], [9, 337], [337, 151], [344, 278], [278, 360], [360, 344], [424, 418], [418, 431], [431, 424], [270, 304], [304, 409], [409, 270], [272, 310], [310, 407], [407, 272], [322, 270], [270, 410], [410, 322], [449, 450], [450, 347], [347, 449], [432, 422], [422, 434], [434, 432], [18, 313], [313, 17], [17, 18], [291, 306], [306, 375], [375, 291], [259, 387], [387, 260], [260, 259], [424, 335], [335, 418], [418, 424], [434, 364], [364, 416], [416, 434], [391, 423], [423, 327], [327, 391], [301, 251], [251, 298], [298, 301], [275, 281], [281, 4], [4, 275], [254, 373], [373, 253], [253, 254], [375, 307], [307, 321], [321, 375], [280, 425], [425, 411], [411, 280], [200, 421], [421, 18], [18, 200], [335, 321], [321, 406], [406, 335], [321, 320], [320, 405], [405, 321], [314, 315], [315, 17], [17, 314], [423, 426], [426, 266], [266, 423], [396, 377], [377, 369], [369, 396], [270, 322], [322, 269], [269, 270], [413, 417], [417, 464], [464, 413], [385, 386], [386, 258], [258, 385], [248, 456], [456, 419], [419, 248], [298, 284], [284, 333], [333, 298], [168, 417], [417, 8], [8, 168], [448, 346], [346, 261], [261, 448], [417, 413], [413, 285], [285, 417], [326, 327], [327, 328], [328, 326], [277, 355], [355, 329], [329, 277], [309, 392], [392, 438], [438, 309], [381, 382], [382, 256], [256, 381], [279, 429], [429, 360], [360, 279], [365, 364], [364, 379], [379, 365], [355, 277], [277, 437], [437, 355], [282, 443], [443, 283], [283, 282], [281, 275], [275, 363], [363, 281], [395, 431], [431, 369], [369, 395], [299, 297], [297, 337], [337, 299], [335, 273], [273, 321], [321, 335], [348, 450], [450, 349], [349, 348], [359, 446], [446, 467], [467, 359], [283, 293], [293, 282], [282, 283], [250, 458], [458, 462], [462, 250], [300, 276], [276, 383], [383, 300], [292, 308], [308, 325], [325, 292], [283, 276], [276, 293], [293, 283], [264, 372], [372, 447], [447, 264], [346, 352], [352, 340], [340, 346], [354, 274], [274, 19], [19, 354], [363, 456], [456, 281], [281, 363], [426, 436], [436, 425], [425, 426], [380, 381], [381, 252], [252, 380], [267, 269], [269, 393], [393, 267], [421, 200], [200, 428], [428, 421], [371, 266], [266, 329], [329, 371], [432, 287], [287, 422], [422, 432], [290, 250], [250, 328], [328, 290], [385, 258], [258, 384], [384, 385], [446, 265], [265, 342], [342, 446], [386, 387], [387, 257], [257, 386], [422, 424], [424, 430], [430, 422], [445, 342], [342, 276], [276, 445], [422, 273], [273, 424], [424, 422], [306, 292], [292, 307], [307, 306], [352, 366], [366, 345], [345, 352], [268, 271], [271, 302], [302, 268], [358, 423], [423, 371], [371, 358], [327, 294], [294, 460], [460, 327], [331, 279], [279, 294], [294, 331], [303, 271], [271, 304], [304, 303], [436, 432], [432, 427], [427, 436], [304, 272], [272, 408], [408, 304], [395, 394], [394, 431], [431, 395], [378, 395], [395, 400], [400, 378], [296, 334], [334, 299], [299, 296], [6, 351], [351, 168], [168, 6], [376, 352], [352, 411], [411, 376], [307, 325], [325, 320], [320, 307], [285, 295], [295, 336], [336, 285], [320, 319], [319, 404], [404, 320], [329, 330], [330, 349], [349, 329], [334, 293], [293, 333], [333, 334], [366, 323], [323, 447], [447, 366], [316, 15], [15, 315], [315, 316], [331, 358], [358, 279], [279, 331], [317, 14], [14, 316], [316, 317], [8, 285], [285, 9], [9, 8], [277, 329], [329, 350], [350, 277], [253, 374], [374, 252], [252, 253], [319, 318], [318, 403], [403, 319], [351, 6], [6, 419], [419, 351], [324, 318], [318, 325], [325, 324], [397, 367], [367, 365], [365, 397], [288, 435], [435, 397], [397, 288], [278, 344], [344, 439], [439, 278], [310, 272], [272, 311], [311, 310], [248, 195], [195, 281], [281, 248], [375, 273], [273, 291], [291, 375], [175, 396], [396, 199], [199, 175], [312, 311], [311, 268], [268, 312], [276, 283], [283, 445], [445, 276], [390, 373], [373, 339], [339, 390], [295, 282], [282, 296], [296, 295], [448, 449], [449, 346], [346, 448], [356, 264], [264, 454], [454, 356], [337, 336], [336, 299], [299, 337], [337, 338], [338, 151], [151, 337], [294, 278], [278, 455], [455, 294], [308, 292], [292, 415], [415, 308], [429, 358], [358, 355], [355, 429], [265, 340], [340, 372], [372, 265], [352, 346], [346, 280], [280, 352], [295, 442], [442, 282], [282, 295], [354, 19], [19, 370], [370, 354], [285, 441], [441, 295], [295, 285], [195, 248], [248, 197], [197, 195], [457, 440], [440, 274], [274, 457], [301, 300], [300, 368], [368, 301], [417, 351], [351, 465], [465, 417], [251, 301], [301, 389], [389, 251], [394, 395], [395, 379], [379, 394], [399, 412], [412, 419], [419, 399], [410, 436], [436, 322], [322, 410], [326, 2], [2, 393], [393, 326], [354, 370], [370, 461], [461, 354], [393, 164], [164, 267], [267, 393], [268, 302], [302, 12], [12, 268], [312, 268], [268, 13], [13, 312], [298, 293], [293, 301], [301, 298], [265, 446], [446, 340], [340, 265], [280, 330], [330, 425], [425, 280], [322, 426], [426, 391], [391, 322], [420, 429], [429, 437], [437, 420], [393, 391], [391, 326], [326, 393], [344, 440], [440, 438], [438, 344], [458, 459], [459, 461], [461, 458], [364, 434], [434, 394], [394, 364], [428, 396], [396, 262], [262, 428], [274, 354], [354, 457], [457, 274], [317, 316], [316, 402], [402, 317], [316, 315], [315, 403], [403, 316], [315, 314], [314, 404], [404, 315], [314, 313], [313, 405], [405, 314], [313, 421], [421, 406], [406, 313], [323, 366], [366, 361], [361, 323], [292, 306], [306, 407], [407, 292], [306, 291], [291, 408], [408, 306], [291, 287], [287, 409], [409, 291], [287, 432], [432, 410], [410, 287], [427, 434], [434, 411], [411, 427], [372, 264], [264, 383], [383, 372], [459, 309], [309, 457], [457, 459], [366, 352], [352, 401], [401, 366], [1, 274], [274, 4], [4, 1], [418, 421], [421, 262], [262, 418], [331, 294], [294, 358], [358, 331], [435, 433], [433, 367], [367, 435], [392, 289], [289, 439], [439, 392], [328, 462], [462, 326], [326, 328], [94, 2], [2, 370], [370, 94], [289, 305], [305, 455], [455, 289], [339, 254], [254, 448], [448, 339], [359, 255], [255, 446], [446, 359], [254, 253], [253, 449], [449, 254], [253, 252], [252, 450], [450, 253], [252, 256], [256, 451], [451, 252], [256, 341], [341, 452], [452, 256], [414, 413], [413, 463], [463, 414], [286, 441], [441, 414], [414, 286], [286, 258], [258, 441], [441, 286], [258, 257], [257, 442], [442, 258], [257, 259], [259, 443], [443, 257], [259, 260], [260, 444], [444, 259], [260, 467], [467, 445], [445, 260], [309, 459], [459, 250], [250, 309], [305, 289], [289, 290], [290, 305], [305, 290], [290, 460], [460, 305], [401, 376], [376, 435], [435, 401], [309, 250], [250, 392], [392, 309], [376, 411], [411, 433], [433, 376], [453, 341], [341, 464], [464, 453], [357, 453], [453, 465], [465, 357], [343, 357], [357, 412], [412, 343], [437, 343], [343, 399], [399, 437], [344, 360], [360, 440], [440, 344], [420, 437], [437, 456], [456, 420], [360, 420], [420, 363], [363, 360], [361, 401], [401, 288], [288, 361], [265, 372], [372, 353], [353, 265], [390, 339], [339, 249], [249, 390], [339, 448], [448, 255], [255, 339]);
function Od(e) {
  e.j = { faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [] };
}
var ve = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "image_in", "norm_rect", !1), this.j = { faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [] }, this.outputFacialTransformationMatrixes = this.outputFaceBlendshapes = !1, W(t = this.h = new jm(), 0, 1, r = new we()), this.v = new Wm(), W(this.h, 0, 3, this.v), this.s = new Ms(), W(this.h, 0, 2, this.s), Kt(this.s, 4, 1), N(this.s, 2, 0.5), N(this.v, 2, 0.5), N(this.h, 4, 0.5);
  }
  get baseOptions() {
    return ae(this.h, we, 1);
  }
  set baseOptions(t) {
    W(this.h, 0, 1, t);
  }
  o(t) {
    return "numFaces" in t && Kt(this.s, 4, t.numFaces ?? 1), "minFaceDetectionConfidence" in t && N(this.s, 2, t.minFaceDetectionConfidence ?? 0.5), "minTrackingConfidence" in t && N(this.h, 4, t.minTrackingConfidence ?? 0.5), "minFacePresenceConfidence" in t && N(this.v, 2, t.minFacePresenceConfidence ?? 0.5), "outputFaceBlendshapes" in t && (this.outputFaceBlendshapes = !!t.outputFaceBlendshapes), "outputFacialTransformationMatrixes" in t && (this.outputFacialTransformationMatrixes = !!t.outputFacialTransformationMatrixes), this.l(t);
  }
  D(t, r) {
    return Od(this), kt(this, t, r), this.j;
  }
  F(t, r, i) {
    return Od(this), Xt(this, t, i, r), this.j;
  }
  m() {
    var t = new at();
    _e(t, "image_in"), _e(t, "norm_rect"), oe(t, "face_landmarks");
    const r = new ft();
    Pt(r, Ry, this.h);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.face_landmarker.FaceLandmarkerGraph"), ge(i, "IMAGE:image_in"), ge(i, "NORM_RECT:norm_rect"), ne(i, "NORM_LANDMARKS:face_landmarks"), i.o(r), _t(t, i), this.g.attachProtoVectorListener("face_landmarks", ((n, s) => {
      for (const a of n) n = yn(a), this.j.faceLandmarks.push(Bs(n));
      D(this, s);
    })), this.g.attachEmptyPacketListener("face_landmarks", ((n) => {
      D(this, n);
    })), this.outputFaceBlendshapes && (oe(t, "blendshapes"), ne(i, "BLENDSHAPES:blendshapes"), this.g.attachProtoVectorListener("blendshapes", ((n, s) => {
      if (this.outputFaceBlendshapes) for (const a of n) n = Rs(a), this.j.faceBlendshapes.push(Mu(n.g() ?? []));
      D(this, s);
    })), this.g.attachEmptyPacketListener("blendshapes", ((n) => {
      D(this, n);
    }))), this.outputFacialTransformationMatrixes && (oe(t, "face_geometry"), ne(i, "FACE_GEOMETRY:face_geometry"), this.g.attachProtoVectorListener("face_geometry", ((n, s) => {
      if (this.outputFacialTransformationMatrixes) for (const a of n) (n = ae(Oy(a), xy, 2)) && this.j.facialTransformationMatrixes.push({ rows: Dt(vt(n, 1), 0) ?? 0, columns: Dt(vt(n, 2), 0) ?? 0, data: qr(n, 3, Ar, Vr()).slice() ?? [] });
      D(this, s);
    })), this.g.attachEmptyPacketListener("face_geometry", ((n) => {
      D(this, n);
    }))), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
ve.prototype.detectForVideo = ve.prototype.F, ve.prototype.detect = ve.prototype.D, ve.prototype.setOptions = ve.prototype.o, ve.createFromModelPath = function(e, t) {
  return te(ve, e, { baseOptions: { modelAssetPath: t } });
}, ve.createFromModelBuffer = function(e, t) {
  return te(ve, e, { baseOptions: { modelAssetBuffer: t } });
}, ve.createFromOptions = function(e, t) {
  return te(ve, e, t);
}, ve.FACE_LANDMARKS_LIPS = Pu, ve.FACE_LANDMARKS_LEFT_EYE = Uu, ve.FACE_LANDMARKS_LEFT_EYEBROW = Nu, ve.FACE_LANDMARKS_LEFT_IRIS = $1, ve.FACE_LANDMARKS_RIGHT_EYE = Fu, ve.FACE_LANDMARKS_RIGHT_EYEBROW = Gu, ve.FACE_LANDMARKS_RIGHT_IRIS = w1, ve.FACE_LANDMARKS_FACE_OVAL = Vu, ve.FACE_LANDMARKS_CONTOURS = b1, ve.FACE_LANDMARKS_TESSELATION = v1;
var zt = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "image_in", "norm_rect", !0), W(t = this.j = new Km(), 0, 1, r = new we());
  }
  get baseOptions() {
    return ae(this.j, we, 1);
  }
  set baseOptions(t) {
    W(this.j, 0, 1, t);
  }
  o(t) {
    return super.l(t);
  }
  Oa(t, r, i) {
    const n = typeof r != "function" ? r : {};
    if (this.h = typeof r == "function" ? r : i, kt(this, t, n ?? {}), !this.h) return this.s;
  }
  m() {
    var t = new at();
    _e(t, "image_in"), _e(t, "norm_rect"), oe(t, "stylized_image");
    const r = new ft();
    Pt(r, My, this.j);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.face_stylizer.FaceStylizerGraph"), ge(i, "IMAGE:image_in"), ge(i, "NORM_RECT:norm_rect"), ne(i, "STYLIZED_IMAGE:stylized_image"), i.o(r), _t(t, i), this.g.V("stylized_image", ((n, s) => {
      var a = !this.h, o = n.data, u = n.width;
      const l = u * (n = n.height);
      if (o instanceof Uint8Array) if (o.length === 3 * l) {
        const d = new Uint8ClampedArray(4 * l);
        for (let c = 0; c < l; ++c) d[4 * c] = o[3 * c], d[4 * c + 1] = o[3 * c + 1], d[4 * c + 2] = o[3 * c + 2], d[4 * c + 3] = 255;
        o = new ImageData(d, u, n);
      } else {
        if (o.length !== 4 * l) throw Error("Unsupported channel count: " + o.length / l);
        o = new ImageData(new Uint8ClampedArray(o.buffer, o.byteOffset, o.length), u, n);
      }
      else if (!(o instanceof WebGLTexture)) throw Error(`Unsupported format: ${o.constructor.name}`);
      u = new Be([o], !1, !1, this.g.i.canvas, this.P, u, n), this.s = a = a ? u.clone() : u, this.h && this.h(a), D(this, s);
    })), this.g.attachEmptyPacketListener("stylized_image", ((n) => {
      this.s = null, this.h && this.h(null), D(this, n);
    })), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
zt.prototype.stylize = zt.prototype.Oa, zt.prototype.setOptions = zt.prototype.o, zt.createFromModelPath = function(e, t) {
  return te(zt, e, { baseOptions: { modelAssetPath: t } });
}, zt.createFromModelBuffer = function(e, t) {
  return te(zt, e, { baseOptions: { modelAssetBuffer: t } });
}, zt.createFromOptions = function(e, t) {
  return te(zt, e, t);
};
var qu = Ft([0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]);
function Rd(e) {
  e.gestures = [], e.landmarks = [], e.worldLandmarks = [], e.handedness = [];
}
function Md(e) {
  return e.gestures.length === 0 ? { gestures: [], landmarks: [], worldLandmarks: [], handedness: [], handednesses: [] } : { gestures: e.gestures, landmarks: e.landmarks, worldLandmarks: e.worldLandmarks, handedness: e.handedness, handednesses: e.handedness };
}
function Bd(e, t = !0) {
  const r = [];
  for (const n of e) {
    var i = Rs(n);
    e = [];
    for (const s of i.g()) i = t && vt(s, 1) != null ? Dt(vt(s, 1), 0) : -1, e.push({ score: Ie(s, 2) ?? 0, index: i, categoryName: Ht(s, 3) ?? "", displayName: Ht(s, 4) ?? "" });
    r.push(e);
  }
  return r;
}
var tt = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "image_in", "norm_rect", !1), this.gestures = [], this.landmarks = [], this.worldLandmarks = [], this.handedness = [], W(t = this.j = new Zm(), 0, 1, r = new we()), this.s = new Cu(), W(this.j, 0, 2, this.s), this.C = new Au(), W(this.s, 0, 3, this.C), this.v = new Ym(), W(this.s, 0, 2, this.v), this.h = new By(), W(this.j, 0, 3, this.h), N(this.v, 2, 0.5), N(this.s, 4, 0.5), N(this.C, 2, 0.5);
  }
  get baseOptions() {
    return ae(this.j, we, 1);
  }
  set baseOptions(t) {
    W(this.j, 0, 1, t);
  }
  o(t) {
    if (Kt(this.v, 3, t.numHands ?? 1), "minHandDetectionConfidence" in t && N(this.v, 2, t.minHandDetectionConfidence ?? 0.5), "minTrackingConfidence" in t && N(this.s, 4, t.minTrackingConfidence ?? 0.5), "minHandPresenceConfidence" in t && N(this.C, 2, t.minHandPresenceConfidence ?? 0.5), t.cannedGesturesClassifierOptions) {
      var r = new ti(), i = r, n = xo(t.cannedGesturesClassifierOptions, ae(this.h, ti, 3)?.h());
      W(i, 0, 2, n), W(this.h, 0, 3, r);
    } else t.cannedGesturesClassifierOptions === void 0 && ae(this.h, ti, 3)?.g();
    return t.customGesturesClassifierOptions ? (W(i = r = new ti(), 0, 2, n = xo(t.customGesturesClassifierOptions, ae(this.h, ti, 4)?.h())), W(this.h, 0, 4, r)) : t.customGesturesClassifierOptions === void 0 && ae(this.h, ti, 4)?.g(), this.l(t);
  }
  Ja(t, r) {
    return Rd(this), kt(this, t, r), Md(this);
  }
  Ka(t, r, i) {
    return Rd(this), Xt(this, t, i, r), Md(this);
  }
  m() {
    var t = new at();
    _e(t, "image_in"), _e(t, "norm_rect"), oe(t, "hand_gestures"), oe(t, "hand_landmarks"), oe(t, "world_hand_landmarks"), oe(t, "handedness");
    const r = new ft();
    Pt(r, Dy, this.j);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.gesture_recognizer.GestureRecognizerGraph"), ge(i, "IMAGE:image_in"), ge(i, "NORM_RECT:norm_rect"), ne(i, "HAND_GESTURES:hand_gestures"), ne(i, "LANDMARKS:hand_landmarks"), ne(i, "WORLD_LANDMARKS:world_hand_landmarks"), ne(i, "HANDEDNESS:handedness"), i.o(r), _t(t, i), this.g.attachProtoVectorListener("hand_landmarks", ((n, s) => {
      for (const a of n) {
        n = yn(a);
        const o = [];
        for (const u of ar(n, Nm, 1)) o.push({ x: Ie(u, 1) ?? 0, y: Ie(u, 2) ?? 0, z: Ie(u, 3) ?? 0, visibility: Ie(u, 4) ?? 0 });
        this.landmarks.push(o);
      }
      D(this, s);
    })), this.g.attachEmptyPacketListener("hand_landmarks", ((n) => {
      D(this, n);
    })), this.g.attachProtoVectorListener("world_hand_landmarks", ((n, s) => {
      for (const a of n) {
        n = di(a);
        const o = [];
        for (const u of ar(n, Um, 1)) o.push({ x: Ie(u, 1) ?? 0, y: Ie(u, 2) ?? 0, z: Ie(u, 3) ?? 0, visibility: Ie(u, 4) ?? 0 });
        this.worldLandmarks.push(o);
      }
      D(this, s);
    })), this.g.attachEmptyPacketListener("world_hand_landmarks", ((n) => {
      D(this, n);
    })), this.g.attachProtoVectorListener("hand_gestures", ((n, s) => {
      this.gestures.push(...Bd(n, !1)), D(this, s);
    })), this.g.attachEmptyPacketListener("hand_gestures", ((n) => {
      D(this, n);
    })), this.g.attachProtoVectorListener("handedness", ((n, s) => {
      this.handedness.push(...Bd(n)), D(this, s);
    })), this.g.attachEmptyPacketListener("handedness", ((n) => {
      D(this, n);
    })), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
function Dd(e) {
  return { landmarks: e.landmarks, worldLandmarks: e.worldLandmarks, handednesses: e.handedness, handedness: e.handedness };
}
tt.prototype.recognizeForVideo = tt.prototype.Ka, tt.prototype.recognize = tt.prototype.Ja, tt.prototype.setOptions = tt.prototype.o, tt.createFromModelPath = function(e, t) {
  return te(tt, e, { baseOptions: { modelAssetPath: t } });
}, tt.createFromModelBuffer = function(e, t) {
  return te(tt, e, { baseOptions: { modelAssetBuffer: t } });
}, tt.createFromOptions = function(e, t) {
  return te(tt, e, t);
}, tt.HAND_CONNECTIONS = qu;
var rt = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "image_in", "norm_rect", !1), this.landmarks = [], this.worldLandmarks = [], this.handedness = [], W(t = this.h = new Cu(), 0, 1, r = new we()), this.s = new Au(), W(this.h, 0, 3, this.s), this.j = new Ym(), W(this.h, 0, 2, this.j), Kt(this.j, 3, 1), N(this.j, 2, 0.5), N(this.s, 2, 0.5), N(this.h, 4, 0.5);
  }
  get baseOptions() {
    return ae(this.h, we, 1);
  }
  set baseOptions(t) {
    W(this.h, 0, 1, t);
  }
  o(t) {
    return "numHands" in t && Kt(this.j, 3, t.numHands ?? 1), "minHandDetectionConfidence" in t && N(this.j, 2, t.minHandDetectionConfidence ?? 0.5), "minTrackingConfidence" in t && N(this.h, 4, t.minTrackingConfidence ?? 0.5), "minHandPresenceConfidence" in t && N(this.s, 2, t.minHandPresenceConfidence ?? 0.5), this.l(t);
  }
  D(t, r) {
    return this.landmarks = [], this.worldLandmarks = [], this.handedness = [], kt(this, t, r), Dd(this);
  }
  F(t, r, i) {
    return this.landmarks = [], this.worldLandmarks = [], this.handedness = [], Xt(this, t, i, r), Dd(this);
  }
  m() {
    var t = new at();
    _e(t, "image_in"), _e(t, "norm_rect"), oe(t, "hand_landmarks"), oe(t, "world_hand_landmarks"), oe(t, "handedness");
    const r = new ft();
    Pt(r, Ly, this.h);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.hand_landmarker.HandLandmarkerGraph"), ge(i, "IMAGE:image_in"), ge(i, "NORM_RECT:norm_rect"), ne(i, "LANDMARKS:hand_landmarks"), ne(i, "WORLD_LANDMARKS:world_hand_landmarks"), ne(i, "HANDEDNESS:handedness"), i.o(r), _t(t, i), this.g.attachProtoVectorListener("hand_landmarks", ((n, s) => {
      for (const a of n) n = yn(a), this.landmarks.push(Bs(n));
      D(this, s);
    })), this.g.attachEmptyPacketListener("hand_landmarks", ((n) => {
      D(this, n);
    })), this.g.attachProtoVectorListener("world_hand_landmarks", ((n, s) => {
      for (const a of n) n = di(a), this.worldLandmarks.push(nn(n));
      D(this, s);
    })), this.g.attachEmptyPacketListener("world_hand_landmarks", ((n) => {
      D(this, n);
    })), this.g.attachProtoVectorListener("handedness", ((n, s) => {
      var a = this.handedness, o = a.push;
      const u = [];
      for (const l of n) {
        n = Rs(l);
        const d = [];
        for (const c of n.g()) d.push({ score: Ie(c, 2) ?? 0, index: Dt(vt(c, 1), 0) ?? -1, categoryName: Ht(c, 3) ?? "", displayName: Ht(c, 4) ?? "" });
        u.push(d);
      }
      o.call(a, ...u), D(this, s);
    })), this.g.attachEmptyPacketListener("handedness", ((n) => {
      D(this, n);
    })), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
rt.prototype.detectForVideo = rt.prototype.F, rt.prototype.detect = rt.prototype.D, rt.prototype.setOptions = rt.prototype.o, rt.createFromModelPath = function(e, t) {
  return te(rt, e, { baseOptions: { modelAssetPath: t } });
}, rt.createFromModelBuffer = function(e, t) {
  return te(rt, e, { baseOptions: { modelAssetBuffer: t } });
}, rt.createFromOptions = function(e, t) {
  return te(rt, e, t);
}, rt.HAND_CONNECTIONS = qu;
var x1 = Ft([0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8], [9, 10], [11, 12], [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19], [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20], [11, 23], [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28], [27, 29], [28, 30], [29, 31], [30, 32], [27, 31], [28, 32]);
function Ld(e) {
  e.h = { faceLandmarks: [], faceBlendshapes: [], poseLandmarks: [], poseWorldLandmarks: [], poseSegmentationMasks: [], leftHandLandmarks: [], leftHandWorldLandmarks: [], rightHandLandmarks: [], rightHandWorldLandmarks: [] };
}
function Pd(e) {
  try {
    if (!e.C) return e.h;
    e.C(e.h);
  } finally {
    Ls(e);
  }
}
function Tn(e, t) {
  e = yn(e), t.push(Bs(e));
}
var ye = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "input_frames_image", null, !1), this.h = { faceLandmarks: [], faceBlendshapes: [], poseLandmarks: [], poseWorldLandmarks: [], poseSegmentationMasks: [], leftHandLandmarks: [], leftHandWorldLandmarks: [], rightHandLandmarks: [], rightHandWorldLandmarks: [] }, this.outputPoseSegmentationMasks = this.outputFaceBlendshapes = !1, W(t = this.j = new r1(), 0, 1, r = new we()), this.K = new Au(), W(this.j, 0, 2, this.K), this.aa = new Py(), W(this.j, 0, 3, this.aa), this.s = new Ms(), W(this.j, 0, 4, this.s), this.I = new Wm(), W(this.j, 0, 5, this.I), this.v = new e1(), W(this.j, 0, 6, this.v), this.L = new t1(), W(this.j, 0, 7, this.L), N(this.s, 2, 0.5), N(this.s, 3, 0.3), N(this.I, 2, 0.5), N(this.v, 2, 0.5), N(this.v, 3, 0.3), N(this.L, 2, 0.5), N(this.K, 2, 0.5);
  }
  get baseOptions() {
    return ae(this.j, we, 1);
  }
  set baseOptions(t) {
    W(this.j, 0, 1, t);
  }
  o(t) {
    return "minFaceDetectionConfidence" in t && N(this.s, 2, t.minFaceDetectionConfidence ?? 0.5), "minFaceSuppressionThreshold" in t && N(this.s, 3, t.minFaceSuppressionThreshold ?? 0.3), "minFacePresenceConfidence" in t && N(this.I, 2, t.minFacePresenceConfidence ?? 0.5), "outputFaceBlendshapes" in t && (this.outputFaceBlendshapes = !!t.outputFaceBlendshapes), "minPoseDetectionConfidence" in t && N(this.v, 2, t.minPoseDetectionConfidence ?? 0.5), "minPoseSuppressionThreshold" in t && N(this.v, 3, t.minPoseSuppressionThreshold ?? 0.3), "minPosePresenceConfidence" in t && N(this.L, 2, t.minPosePresenceConfidence ?? 0.5), "outputPoseSegmentationMasks" in t && (this.outputPoseSegmentationMasks = !!t.outputPoseSegmentationMasks), "minHandLandmarksConfidence" in t && N(this.K, 2, t.minHandLandmarksConfidence ?? 0.5), this.l(t);
  }
  D(t, r, i) {
    const n = typeof r != "function" ? r : {};
    return this.C = typeof r == "function" ? r : i, Ld(this), kt(this, t, n), Pd(this);
  }
  F(t, r, i, n) {
    const s = typeof i != "function" ? i : {};
    return this.C = typeof i == "function" ? i : n, Ld(this), Xt(this, t, s, r), Pd(this);
  }
  m() {
    var t = new at();
    _e(t, "input_frames_image"), oe(t, "pose_landmarks"), oe(t, "pose_world_landmarks"), oe(t, "face_landmarks"), oe(t, "left_hand_landmarks"), oe(t, "left_hand_world_landmarks"), oe(t, "right_hand_landmarks"), oe(t, "right_hand_world_landmarks");
    const r = new ft(), i = new id();
    yo(i, 1, Ti("type.googleapis.com/mediapipe.tasks.vision.holistic_landmarker.proto.HolisticLandmarkerGraphOptions"), ""), (function(s, a) {
      if (a != null) if (Array.isArray(a)) me(s, 2, bs(a, iu, void 0, void 0, !1));
      else {
        if (!(typeof a == "string" || a instanceof nr || hn(a))) throw Error("invalid value in Any.value field: " + a + " expected a ByteString, a base64 encoded string, a Uint8Array or a jspb array");
        yo(s, 2, Ko(a, !1), Kr());
      }
    })(i, this.j.g());
    const n = new Ye();
    yt(n, "mediapipe.tasks.vision.holistic_landmarker.HolisticLandmarkerGraph"), es(n, 8, id, i), ge(n, "IMAGE:input_frames_image"), ne(n, "POSE_LANDMARKS:pose_landmarks"), ne(n, "POSE_WORLD_LANDMARKS:pose_world_landmarks"), ne(n, "FACE_LANDMARKS:face_landmarks"), ne(n, "LEFT_HAND_LANDMARKS:left_hand_landmarks"), ne(n, "LEFT_HAND_WORLD_LANDMARKS:left_hand_world_landmarks"), ne(n, "RIGHT_HAND_LANDMARKS:right_hand_landmarks"), ne(n, "RIGHT_HAND_WORLD_LANDMARKS:right_hand_world_landmarks"), n.o(r), _t(t, n), Ds(this, t), this.g.attachProtoListener("pose_landmarks", ((s, a) => {
      Tn(s, this.h.poseLandmarks), D(this, a);
    })), this.g.attachEmptyPacketListener("pose_landmarks", ((s) => {
      D(this, s);
    })), this.g.attachProtoListener("pose_world_landmarks", ((s, a) => {
      var o = this.h.poseWorldLandmarks;
      s = di(s), o.push(nn(s)), D(this, a);
    })), this.g.attachEmptyPacketListener("pose_world_landmarks", ((s) => {
      D(this, s);
    })), this.outputPoseSegmentationMasks && (ne(n, "POSE_SEGMENTATION_MASK:pose_segmentation_mask"), mi(this, "pose_segmentation_mask"), this.g.V("pose_segmentation_mask", ((s, a) => {
      this.h.poseSegmentationMasks = [_i(this, s, !0, !this.C)], D(this, a);
    })), this.g.attachEmptyPacketListener("pose_segmentation_mask", ((s) => {
      this.h.poseSegmentationMasks = [], D(this, s);
    }))), this.g.attachProtoListener("face_landmarks", ((s, a) => {
      Tn(s, this.h.faceLandmarks), D(this, a);
    })), this.g.attachEmptyPacketListener("face_landmarks", ((s) => {
      D(this, s);
    })), this.outputFaceBlendshapes && (oe(t, "extra_blendshapes"), ne(n, "FACE_BLENDSHAPES:extra_blendshapes"), this.g.attachProtoListener("extra_blendshapes", ((s, a) => {
      var o = this.h.faceBlendshapes;
      this.outputFaceBlendshapes && (s = Rs(s), o.push(Mu(s.g() ?? []))), D(this, a);
    })), this.g.attachEmptyPacketListener("extra_blendshapes", ((s) => {
      D(this, s);
    }))), this.g.attachProtoListener("left_hand_landmarks", ((s, a) => {
      Tn(s, this.h.leftHandLandmarks), D(this, a);
    })), this.g.attachEmptyPacketListener("left_hand_landmarks", ((s) => {
      D(this, s);
    })), this.g.attachProtoListener("left_hand_world_landmarks", ((s, a) => {
      var o = this.h.leftHandWorldLandmarks;
      s = di(s), o.push(nn(s)), D(this, a);
    })), this.g.attachEmptyPacketListener("left_hand_world_landmarks", ((s) => {
      D(this, s);
    })), this.g.attachProtoListener("right_hand_landmarks", ((s, a) => {
      Tn(s, this.h.rightHandLandmarks), D(this, a);
    })), this.g.attachEmptyPacketListener("right_hand_landmarks", ((s) => {
      D(this, s);
    })), this.g.attachProtoListener("right_hand_world_landmarks", ((s, a) => {
      var o = this.h.rightHandWorldLandmarks;
      s = di(s), o.push(nn(s)), D(this, a);
    })), this.g.attachEmptyPacketListener("right_hand_world_landmarks", ((s) => {
      D(this, s);
    })), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
ye.prototype.detectForVideo = ye.prototype.F, ye.prototype.detect = ye.prototype.D, ye.prototype.setOptions = ye.prototype.o, ye.createFromModelPath = function(e, t) {
  return te(ye, e, { baseOptions: { modelAssetPath: t } });
}, ye.createFromModelBuffer = function(e, t) {
  return te(ye, e, { baseOptions: { modelAssetBuffer: t } });
}, ye.createFromOptions = function(e, t) {
  return te(ye, e, t);
}, ye.HAND_CONNECTIONS = qu, ye.POSE_CONNECTIONS = x1, ye.FACE_LANDMARKS_LIPS = Pu, ye.FACE_LANDMARKS_LEFT_EYE = Uu, ye.FACE_LANDMARKS_LEFT_EYEBROW = Nu, ye.FACE_LANDMARKS_LEFT_IRIS = $1, ye.FACE_LANDMARKS_RIGHT_EYE = Fu, ye.FACE_LANDMARKS_RIGHT_EYEBROW = Gu, ye.FACE_LANDMARKS_RIGHT_IRIS = w1, ye.FACE_LANDMARKS_FACE_OVAL = Vu, ye.FACE_LANDMARKS_CONTOURS = b1, ye.FACE_LANDMARKS_TESSELATION = v1;
var ut = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "input_image", "norm_rect", !0), this.j = { classifications: [] }, W(t = this.h = new i1(), 0, 1, r = new we());
  }
  get baseOptions() {
    return ae(this.h, we, 1);
  }
  set baseOptions(t) {
    W(this.h, 0, 1, t);
  }
  o(t) {
    return W(this.h, 0, 2, xo(t, ae(this.h, Eu, 2))), this.l(t);
  }
  ta(t, r) {
    return this.j = { classifications: [] }, kt(this, t, r), this.j;
  }
  ua(t, r, i) {
    return this.j = { classifications: [] }, Xt(this, t, i, r), this.j;
  }
  m() {
    var t = new at();
    _e(t, "input_image"), _e(t, "norm_rect"), oe(t, "classifications");
    const r = new ft();
    Pt(r, Uy, this.h);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.image_classifier.ImageClassifierGraph"), ge(i, "IMAGE:input_image"), ge(i, "NORM_RECT:norm_rect"), ne(i, "CLASSIFICATIONS:classifications"), i.o(r), _t(t, i), this.g.attachProtoListener("classifications", ((n, s) => {
      this.j = (function(a) {
        const o = { classifications: ar(a, ky, 1).map(((u) => Mu(ae(u, Dm, 4)?.g() ?? [], Dt(vt(u, 2), 0), Ht(u, 3)))) };
        return Qn(xr(a, 2)) != null && (o.timestampMs = Dt(Qn(xr(a, 2)), 0)), o;
      })(Ey(n)), D(this, s);
    })), this.g.attachEmptyPacketListener("classifications", ((n) => {
      D(this, n);
    })), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
ut.prototype.classifyForVideo = ut.prototype.ua, ut.prototype.classify = ut.prototype.ta, ut.prototype.setOptions = ut.prototype.o, ut.createFromModelPath = function(e, t) {
  return te(ut, e, { baseOptions: { modelAssetPath: t } });
}, ut.createFromModelBuffer = function(e, t) {
  return te(ut, e, { baseOptions: { modelAssetBuffer: t } });
}, ut.createFromOptions = function(e, t) {
  return te(ut, e, t);
};
var it = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "image_in", "norm_rect", !0), this.h = new n1(), this.embeddings = { embeddings: [] }, W(t = this.h, 0, 1, r = new we());
  }
  get baseOptions() {
    return ae(this.h, we, 1);
  }
  set baseOptions(t) {
    W(this.h, 0, 1, t);
  }
  o(t) {
    var r = this.h, i = ae(this.h, pd, 2);
    return i = i ? i.clone() : new pd(), t.l2Normalize !== void 0 ? un(i, 1, t.l2Normalize) : "l2Normalize" in t && me(i, 1), t.quantize !== void 0 ? un(i, 2, t.quantize) : "quantize" in t && me(i, 2), W(r, 0, 2, i), this.l(t);
  }
  Aa(t, r) {
    return kt(this, t, r), this.embeddings;
  }
  Ba(t, r, i) {
    return Xt(this, t, i, r), this.embeddings;
  }
  m() {
    var t = new at();
    _e(t, "image_in"), _e(t, "norm_rect"), oe(t, "embeddings_out");
    const r = new ft();
    Pt(r, Ny, this.h);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.image_embedder.ImageEmbedderGraph"), ge(i, "IMAGE:image_in"), ge(i, "NORM_RECT:norm_rect"), ne(i, "EMBEDDINGS:embeddings_out"), i.o(r), _t(t, i), this.g.attachProtoListener("embeddings_out", ((n, s) => {
      n = Ay(n), this.embeddings = (function(a) {
        return { embeddings: ar(a, Iy, 1).map(((o) => {
          const u = { headIndex: Dt(vt(o, 3), 0) ?? -1, headName: Ht(o, 4) ?? "" };
          if (tm(o, cd, Qs(o, 1)) !== void 0) o = qr(o = ae(o, cd, Qs(o, 1)), 1, Ar, Vr()), u.floatEmbedding = o.slice();
          else {
            const l = new Uint8Array(0);
            u.quantizedEmbedding = ae(o, Sy, Qs(o, 2))?.pa()?.h() ?? l;
          }
          return u;
        })), timestampMs: Dt(Qn(xr(a, 2)), 0) };
      })(n), D(this, s);
    })), this.g.attachEmptyPacketListener("embeddings_out", ((n) => {
      D(this, n);
    })), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
it.cosineSimilarity = function(e, t) {
  if (e.floatEmbedding && t.floatEmbedding) e = yd(e.floatEmbedding, t.floatEmbedding);
  else {
    if (!e.quantizedEmbedding || !t.quantizedEmbedding) throw Error("Cannot compute cosine similarity between quantized and float embeddings.");
    e = yd(gd(e.quantizedEmbedding), gd(t.quantizedEmbedding));
  }
  return e;
}, it.prototype.embedForVideo = it.prototype.Ba, it.prototype.embed = it.prototype.Aa, it.prototype.setOptions = it.prototype.o, it.createFromModelPath = function(e, t) {
  return te(it, e, { baseOptions: { modelAssetPath: t } });
}, it.createFromModelBuffer = function(e, t) {
  return te(it, e, { baseOptions: { modelAssetBuffer: t } });
}, it.createFromOptions = function(e, t) {
  return te(it, e, t);
};
var ss = class {
  constructor(t, r, i) {
    this.confidenceMasks = t, this.categoryMask = r, this.qualityScores = i;
  }
  close() {
    this.confidenceMasks?.forEach(((t) => {
      t.close();
    })), this.categoryMask?.close();
  }
};
function Ud(e) {
  e.categoryMask = void 0, e.confidenceMasks = void 0, e.qualityScores = void 0;
}
function Nd(e) {
  try {
    const t = new ss(e.confidenceMasks, e.categoryMask, e.qualityScores);
    if (!e.j) return t;
    e.j(t);
  } finally {
    Ls(e);
  }
}
ss.prototype.close = ss.prototype.close;
var Ke = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "image_in", "norm_rect", !1), this.s = [], this.outputCategoryMask = !1, this.outputConfidenceMasks = !0, this.h = new Ru(), this.v = new s1(), W(this.h, 0, 3, this.v), W(t = this.h, 0, 1, r = new we());
  }
  get baseOptions() {
    return ae(this.h, we, 1);
  }
  set baseOptions(t) {
    W(this.h, 0, 1, t);
  }
  o(t) {
    return t.displayNamesLocale !== void 0 ? me(this.h, 2, Ti(t.displayNamesLocale)) : "displayNamesLocale" in t && me(this.h, 2), "outputCategoryMask" in t && (this.outputCategoryMask = t.outputCategoryMask ?? !1), "outputConfidenceMasks" in t && (this.outputConfidenceMasks = t.outputConfidenceMasks ?? !0), super.l(t);
  }
  J() {
    (function(t) {
      const r = ar(t.ea(), Ye, 1).filter(((i) => Ht(i, 1).includes("mediapipe.tasks.TensorsToSegmentationCalculator")));
      if (t.s = [], r.length > 1) throw Error("The graph has more than one mediapipe.tasks.TensorsToSegmentationCalculator.");
      r.length === 1 && (ae(r[0], ft, 7)?.l()?.g() ?? /* @__PURE__ */ new Map()).forEach(((i, n) => {
        t.s[Number(n)] = Ht(i, 1);
      }));
    })(this);
  }
  segment(t, r, i) {
    const n = typeof r != "function" ? r : {};
    return this.j = typeof r == "function" ? r : i, Ud(this), kt(this, t, n), Nd(this);
  }
  Ma(t, r, i, n) {
    const s = typeof i != "function" ? i : {};
    return this.j = typeof i == "function" ? i : n, Ud(this), Xt(this, t, s, r), Nd(this);
  }
  Ea() {
    return this.s;
  }
  m() {
    var t = new at();
    _e(t, "image_in"), _e(t, "norm_rect");
    const r = new ft();
    Pt(r, o1, this.h);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.image_segmenter.ImageSegmenterGraph"), ge(i, "IMAGE:image_in"), ge(i, "NORM_RECT:norm_rect"), i.o(r), _t(t, i), Ds(this, t), this.outputConfidenceMasks && (oe(t, "confidence_masks"), ne(i, "CONFIDENCE_MASKS:confidence_masks"), mi(this, "confidence_masks"), this.g.da("confidence_masks", ((n, s) => {
      this.confidenceMasks = n.map(((a) => _i(this, a, !0, !this.j))), D(this, s);
    })), this.g.attachEmptyPacketListener("confidence_masks", ((n) => {
      this.confidenceMasks = [], D(this, n);
    }))), this.outputCategoryMask && (oe(t, "category_mask"), ne(i, "CATEGORY_MASK:category_mask"), mi(this, "category_mask"), this.g.V("category_mask", ((n, s) => {
      this.categoryMask = _i(this, n, !1, !this.j), D(this, s);
    })), this.g.attachEmptyPacketListener("category_mask", ((n) => {
      this.categoryMask = void 0, D(this, n);
    }))), oe(t, "quality_scores"), ne(i, "QUALITY_SCORES:quality_scores"), this.g.attachFloatVectorListener("quality_scores", ((n, s) => {
      this.qualityScores = n, D(this, s);
    })), this.g.attachEmptyPacketListener("quality_scores", ((n) => {
      this.categoryMask = void 0, D(this, n);
    })), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
Ke.prototype.getLabels = Ke.prototype.Ea, Ke.prototype.segmentForVideo = Ke.prototype.Ma, Ke.prototype.segment = Ke.prototype.segment, Ke.prototype.setOptions = Ke.prototype.o, Ke.createFromModelPath = function(e, t) {
  return te(Ke, e, { baseOptions: { modelAssetPath: t } });
}, Ke.createFromModelBuffer = function(e, t) {
  return te(Ke, e, { baseOptions: { modelAssetBuffer: t } });
}, Ke.createFromOptions = function(e, t) {
  return te(Ke, e, t);
};
var as = class {
  constructor(t, r, i) {
    this.confidenceMasks = t, this.categoryMask = r, this.qualityScores = i;
  }
  close() {
    this.confidenceMasks?.forEach(((t) => {
      t.close();
    })), this.categoryMask?.close();
  }
};
as.prototype.close = as.prototype.close;
var Zy = class extends U {
  constructor(t) {
    super(t);
  }
}, ri = [0, Ee, -2], os = [0, tr, -3, xe, tr, -1], Fd = [0, os], Gd = [0, os, Ee, -1], sa = class extends U {
  constructor(t) {
    super(t);
  }
}, Vd = [0, tr, -1, xe], Qy = class extends U {
  constructor() {
    super();
  }
}, qd = class extends U {
  constructor(t) {
    super(t);
  }
}, Eo = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15], T1 = class extends U {
  constructor() {
    super();
  }
};
T1.prototype.g = Os([0, Le, [0, Eo, ce, os, ce, [0, os, ri], ce, Fd, ce, [0, Fd, ri], ce, Vd, ce, [0, tr, -3, xe, Lt], ce, [0, tr, -3, xe], ce, [0, de, tr, -2, xe, Ee, xe, -1, 2, tr, ri], ce, Gd, ce, [0, Gd, ri], tr, ri, de, ce, [0, tr, -3, xe, ri, -1], ce, [0, Le, Vd]], de, [0, de, Ee, -1, xe]]);
var Ot = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "image_in", "norm_rect_in", !1), this.outputCategoryMask = !1, this.outputConfidenceMasks = !0, this.h = new Ru(), this.s = new s1(), W(this.h, 0, 3, this.s), W(t = this.h, 0, 1, r = new we());
  }
  get baseOptions() {
    return ae(this.h, we, 1);
  }
  set baseOptions(t) {
    W(this.h, 0, 1, t);
  }
  o(t) {
    return "outputCategoryMask" in t && (this.outputCategoryMask = t.outputCategoryMask ?? !1), "outputConfidenceMasks" in t && (this.outputConfidenceMasks = t.outputConfidenceMasks ?? !0), super.l(t);
  }
  segment(t, r, i, n) {
    const s = typeof i != "function" ? i : {};
    this.j = typeof i == "function" ? i : n, this.qualityScores = this.categoryMask = this.confidenceMasks = void 0, i = this.B + 1, n = new T1();
    const a = new qd();
    var o = new Zy();
    if (Kt(o, 1, 255), W(a, 0, 12, o), r.keypoint && r.scribble) throw Error("Cannot provide both keypoint and scribble.");
    if (r.keypoint) {
      var u = new sa();
      un(u, 3, !0), N(u, 1, r.keypoint.x), N(u, 2, r.keypoint.y), tn(a, 5, Eo, u);
    } else {
      if (!r.scribble) throw Error("Must provide either a keypoint or a scribble.");
      for (u of (o = new Qy(), r.scribble)) un(r = new sa(), 3, !0), N(r, 1, u.x), N(r, 2, u.y), es(o, 1, sa, r);
      tn(a, 15, Eo, o);
    }
    es(n, 1, qd, a), this.g.addProtoToStream(n.g(), "drishti.RenderData", "roi_in", i), kt(this, t, s);
    e: {
      try {
        const d = new as(this.confidenceMasks, this.categoryMask, this.qualityScores);
        if (!this.j) {
          var l = d;
          break e;
        }
        this.j(d);
      } finally {
        Ls(this);
      }
      l = void 0;
    }
    return l;
  }
  m() {
    var t = new at();
    _e(t, "image_in"), _e(t, "roi_in"), _e(t, "norm_rect_in");
    const r = new ft();
    Pt(r, o1, this.h);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.interactive_segmenter.InteractiveSegmenterGraph"), ge(i, "IMAGE:image_in"), ge(i, "ROI:roi_in"), ge(i, "NORM_RECT:norm_rect_in"), i.o(r), _t(t, i), Ds(this, t), this.outputConfidenceMasks && (oe(t, "confidence_masks"), ne(i, "CONFIDENCE_MASKS:confidence_masks"), mi(this, "confidence_masks"), this.g.da("confidence_masks", ((n, s) => {
      this.confidenceMasks = n.map(((a) => _i(this, a, !0, !this.j))), D(this, s);
    })), this.g.attachEmptyPacketListener("confidence_masks", ((n) => {
      this.confidenceMasks = [], D(this, n);
    }))), this.outputCategoryMask && (oe(t, "category_mask"), ne(i, "CATEGORY_MASK:category_mask"), mi(this, "category_mask"), this.g.V("category_mask", ((n, s) => {
      this.categoryMask = _i(this, n, !1, !this.j), D(this, s);
    })), this.g.attachEmptyPacketListener("category_mask", ((n) => {
      this.categoryMask = void 0, D(this, n);
    }))), oe(t, "quality_scores"), ne(i, "QUALITY_SCORES:quality_scores"), this.g.attachFloatVectorListener("quality_scores", ((n, s) => {
      this.qualityScores = n, D(this, s);
    })), this.g.attachEmptyPacketListener("quality_scores", ((n) => {
      this.categoryMask = void 0, D(this, n);
    })), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
Ot.prototype.segment = Ot.prototype.segment, Ot.prototype.setOptions = Ot.prototype.o, Ot.createFromModelPath = function(e, t) {
  return te(Ot, e, { baseOptions: { modelAssetPath: t } });
}, Ot.createFromModelBuffer = function(e, t) {
  return te(Ot, e, { baseOptions: { modelAssetBuffer: t } });
}, Ot.createFromOptions = function(e, t) {
  return te(Ot, e, t);
};
var lt = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "input_frame_gpu", "norm_rect", !1), this.j = { detections: [] }, W(t = this.h = new u1(), 0, 1, r = new we());
  }
  get baseOptions() {
    return ae(this.h, we, 1);
  }
  set baseOptions(t) {
    W(this.h, 0, 1, t);
  }
  o(t) {
    return t.displayNamesLocale !== void 0 ? me(this.h, 2, Ti(t.displayNamesLocale)) : "displayNamesLocale" in t && me(this.h, 2), t.maxResults !== void 0 ? Kt(this.h, 3, t.maxResults) : "maxResults" in t && me(this.h, 3), t.scoreThreshold !== void 0 ? N(this.h, 4, t.scoreThreshold) : "scoreThreshold" in t && me(this.h, 4), t.categoryAllowlist !== void 0 ? ts(this.h, 5, t.categoryAllowlist) : "categoryAllowlist" in t && me(this.h, 5), t.categoryDenylist !== void 0 ? ts(this.h, 6, t.categoryDenylist) : "categoryDenylist" in t && me(this.h, 6), this.l(t);
  }
  D(t, r) {
    return this.j = { detections: [] }, kt(this, t, r), this.j;
  }
  F(t, r, i) {
    return this.j = { detections: [] }, Xt(this, t, i, r), this.j;
  }
  m() {
    var t = new at();
    _e(t, "input_frame_gpu"), _e(t, "norm_rect"), oe(t, "detections");
    const r = new ft();
    Pt(r, Gy, this.h);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.ObjectDetectorGraph"), ge(i, "IMAGE:input_frame_gpu"), ge(i, "NORM_RECT:norm_rect"), ne(i, "DETECTIONS:detections"), i.o(r), _t(t, i), this.g.attachProtoVectorListener("detections", ((n, s) => {
      for (const a of n) n = Pm(a), this.j.detections.push(d1(n));
      D(this, s);
    })), this.g.attachEmptyPacketListener("detections", ((n) => {
      D(this, n);
    })), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
lt.prototype.detectForVideo = lt.prototype.F, lt.prototype.detect = lt.prototype.D, lt.prototype.setOptions = lt.prototype.o, lt.createFromModelPath = async function(e, t) {
  return te(lt, e, { baseOptions: { modelAssetPath: t } });
}, lt.createFromModelBuffer = function(e, t) {
  return te(lt, e, { baseOptions: { modelAssetBuffer: t } });
}, lt.createFromOptions = function(e, t) {
  return te(lt, e, t);
};
var So = class {
  constructor(e, t, r) {
    this.landmarks = e, this.worldLandmarks = t, this.segmentationMasks = r;
  }
  close() {
    this.segmentationMasks?.forEach(((e) => {
      e.close();
    }));
  }
};
function Wd(e) {
  e.landmarks = [], e.worldLandmarks = [], e.segmentationMasks = void 0;
}
function jd(e) {
  try {
    const t = new So(e.landmarks, e.worldLandmarks, e.segmentationMasks);
    if (!e.s) return t;
    e.s(t);
  } finally {
    Ls(e);
  }
}
So.prototype.close = So.prototype.close;
var nt = class extends Ze {
  constructor(t, r) {
    super(new Tt(t, r), "image_in", "norm_rect", !1), this.landmarks = [], this.worldLandmarks = [], this.outputSegmentationMasks = !1, W(t = this.h = new l1(), 0, 1, r = new we()), this.v = new t1(), W(this.h, 0, 3, this.v), this.j = new e1(), W(this.h, 0, 2, this.j), Kt(this.j, 4, 1), N(this.j, 2, 0.5), N(this.v, 2, 0.5), N(this.h, 4, 0.5);
  }
  get baseOptions() {
    return ae(this.h, we, 1);
  }
  set baseOptions(t) {
    W(this.h, 0, 1, t);
  }
  o(t) {
    return "numPoses" in t && Kt(this.j, 4, t.numPoses ?? 1), "minPoseDetectionConfidence" in t && N(this.j, 2, t.minPoseDetectionConfidence ?? 0.5), "minTrackingConfidence" in t && N(this.h, 4, t.minTrackingConfidence ?? 0.5), "minPosePresenceConfidence" in t && N(this.v, 2, t.minPosePresenceConfidence ?? 0.5), "outputSegmentationMasks" in t && (this.outputSegmentationMasks = t.outputSegmentationMasks ?? !1), this.l(t);
  }
  D(t, r, i) {
    const n = typeof r != "function" ? r : {};
    return this.s = typeof r == "function" ? r : i, Wd(this), kt(this, t, n), jd(this);
  }
  F(t, r, i, n) {
    const s = typeof i != "function" ? i : {};
    return this.s = typeof i == "function" ? i : n, Wd(this), Xt(this, t, s, r), jd(this);
  }
  m() {
    var t = new at();
    _e(t, "image_in"), _e(t, "norm_rect"), oe(t, "normalized_landmarks"), oe(t, "world_landmarks"), oe(t, "segmentation_masks");
    const r = new ft();
    Pt(r, Vy, this.h);
    const i = new Ye();
    yt(i, "mediapipe.tasks.vision.pose_landmarker.PoseLandmarkerGraph"), ge(i, "IMAGE:image_in"), ge(i, "NORM_RECT:norm_rect"), ne(i, "NORM_LANDMARKS:normalized_landmarks"), ne(i, "WORLD_LANDMARKS:world_landmarks"), i.o(r), _t(t, i), Ds(this, t), this.g.attachProtoVectorListener("normalized_landmarks", ((n, s) => {
      this.landmarks = [];
      for (const a of n) n = yn(a), this.landmarks.push(Bs(n));
      D(this, s);
    })), this.g.attachEmptyPacketListener("normalized_landmarks", ((n) => {
      this.landmarks = [], D(this, n);
    })), this.g.attachProtoVectorListener("world_landmarks", ((n, s) => {
      this.worldLandmarks = [];
      for (const a of n) n = di(a), this.worldLandmarks.push(nn(n));
      D(this, s);
    })), this.g.attachEmptyPacketListener("world_landmarks", ((n) => {
      this.worldLandmarks = [], D(this, n);
    })), this.outputSegmentationMasks && (ne(i, "SEGMENTATION_MASK:segmentation_masks"), mi(this, "segmentation_masks"), this.g.da("segmentation_masks", ((n, s) => {
      this.segmentationMasks = n.map(((a) => _i(this, a, !0, !this.s))), D(this, s);
    })), this.g.attachEmptyPacketListener("segmentation_masks", ((n) => {
      this.segmentationMasks = [], D(this, n);
    }))), t = t.g(), this.setGraph(new Uint8Array(t), !0);
  }
};
nt.prototype.detectForVideo = nt.prototype.F, nt.prototype.detect = nt.prototype.D, nt.prototype.setOptions = nt.prototype.o, nt.createFromModelPath = function(e, t) {
  return te(nt, e, { baseOptions: { modelAssetPath: t } });
}, nt.createFromModelBuffer = function(e, t) {
  return te(nt, e, { baseOptions: { modelAssetBuffer: t } });
}, nt.createFromOptions = function(e, t) {
  return te(nt, e, t);
}, nt.POSE_CONNECTIONS = x1;
const Jy = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  FaceDetector: ot,
  FaceLandmarker: ve,
  FaceStylizer: zt,
  FilesetResolver: Ur,
  GestureRecognizer: tt,
  HandLandmarker: rt,
  HolisticLandmarker: ye,
  ImageClassifier: ut,
  ImageEmbedder: it,
  ImageSegmenter: Ke,
  ImageSegmenterResult: ss,
  InteractiveSegmenter: Ot,
  InteractiveSegmenterResult: as,
  MPImage: Be,
  MPMask: Oe,
  ObjectDetector: lt,
  PoseLandmarker: nt,
  VisionTaskRunner: Ze
}, Symbol.toStringTag, { value: "Module" })), Wt = 512, Wn = 128;
function k1(e, t) {
  const r = [], i = [];
  for (let s = 0; s < 4; s++) {
    const [a, o] = e[s], [u, l] = t[s];
    r.push([a, o, 1, 0, 0, 0, -u * a, -u * o]), i.push(u), r.push([0, 0, 0, a, o, 1, -l * a, -l * o]), i.push(l);
  }
  for (let s = 0; s < 8; s++) {
    let a = s;
    for (let o = s + 1; o < 8; o++) Math.abs(r[o][s]) > Math.abs(r[a][s]) && (a = o);
    [r[s], r[a]] = [r[a], r[s]], [i[s], i[a]] = [i[a], i[s]];
    for (let o = 0; o < 8; o++) {
      if (o === s) continue;
      const u = r[o][s] / r[s][s];
      for (let l = s; l < 8; l++) r[o][l] -= u * r[s][l];
      i[o] -= u * i[s];
    }
  }
  const n = i.map((s, a) => s / r[a][a]);
  return [[n[0], n[1], n[2]], [n[3], n[4], n[5]], [n[6], n[7], 1]];
}
function e_(e) {
  const [[t, r, i], [n, s, a], [o, u, l]] = e, d = s * l - a * u, c = -(n * l - a * o), p = n * u - s * o, h = t * d + r * c + i * p;
  return [
    [d / h, -(r * l - i * u) / h, (r * a - i * s) / h],
    [c / h, (t * l - i * o) / h, -(t * a - i * n) / h],
    [p / h, -(t * u - r * o) / h, (t * s - r * n) / h]
  ];
}
const aa = (e, t, r) => {
  const i = e[2][0] * t + e[2][1] * r + e[2][2];
  return [(e[0][0] * t + e[0][1] * r + e[0][2]) / i, (e[1][0] * t + e[1][1] * r + e[1][2]) / i];
};
function E1(e, t) {
  const r = t[4], i = [103, 150, 379, 332].map((h) => [t[h].x + 0.4 * (t[h].x - r.x), t[h].y + 0.2 * (t[h].y - r.y)]), n = k1(i, [[0, 0], [0, Wt], [Wt, Wt], [Wt, 0]]), s = Math.min(Math.max(Math.trunc(aa(n, t[151].x, t[151].y)[1]), 0), Wt - 1), a = Math.min(Math.max(Math.trunc(aa(n, t[195].x, t[195].y)[1]), 1), Wt);
  if (a - s < 4) return null;
  const o = e_(n), { data: u, width: l, height: d } = e, c = new Float32Array(Wn * Wt * 3), p = (a - s) / Wn;
  for (let h = 0; h < Wn; h++) {
    const f = s + (h + 0.5) * p - 0.5;
    for (let y = 0; y < Wt; y++) {
      const [_, g] = aa(o, y, f), m = Math.floor(_), $ = Math.floor(g), w = _ - m, b = g - $, v = (h * Wt + y) * 3;
      if (m < 0 || $ < 0 || m + 1 >= l || $ + 1 >= d) continue;
      const x = ($ * l + m) * 4, k = x + 4, S = x + l * 4, z = S + 4;
      for (let V = 0; V < 3; V++)
        c[v + V] = ((u[x + V] * (1 - w) + u[k + V] * w) * (1 - b) + (u[S + V] * (1 - w) + u[z + V] * w) * b) / 255;
    }
  }
  return c;
}
function S1(e) {
  const t = (p, h) => e[h * 4 + p], r = 180 / Math.PI, i = Math.asin(Math.min(1, Math.max(-1, -t(2, 0)))) * r, n = Math.atan2(t(2, 1), t(2, 2)) * r, s = Math.atan2(t(1, 0), t(0, 0)) * r, a = -n / r, o = i / r, u = s / r, l = [Math.cos(a) * Math.sin(o), Math.sin(a), -Math.cos(a) * Math.cos(o)], d = Math.cos(u), c = Math.sin(u);
  return [d * l[0] - c * l[1], c * l[0] + d * l[1], l[2]];
}
class Wu {
  /** base: URL of the folder copy-assets.mjs filled (blazegaze.onnx, ort/). */
  static async create(t) {
    const r = await Promise.resolve().then(() => T$);
    r.env.wasm.wasmPaths = t.replace(/\/?$/, "/") + "ort/", r.env.wasm.numThreads = 1;
    let i = null;
    const n = [];
    for (const a of ["webgpu", "wasm"])
      try {
        i = await r.InferenceSession.create(t.replace(/\/?$/, "/") + "blazegaze.onnx", { executionProviders: [a] });
        break;
      } catch (o) {
        n.push(`${a}: ${o.message}`);
      }
    if (!i) throw new Error("eye model could not start: " + n.join("; "));
    const s = new Wu();
    return s.ort = r, s.session = i, s;
  }
  /** -> {out: [2], hid: [16]} or null. matrix: MediaPipe column-major 4x4. */
  async run(t, r, i) {
    const n = E1(t, r);
    if (!n || !i) return null;
    const s = this.ort.Tensor, a = await this.session.run({
      image: new s("float32", n, [1, Wn, Wt, 3]),
      head_vector: new s("float32", Float32Array.from(S1(i)), [1, 3]),
      face_origin_3d: new s("float32", Float32Array.from([-i[12], -i[13], -i[14]]), [1, 3])
    }, ["gaze_output", "dense_1"]);
    return { out: Array.from(a.gaze_output.data), hid: Array.from(a.dense_1.data) };
  }
}
const t_ = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BlazeGaze: Wu,
  eyeStrip: E1,
  headVector: S1,
  homography: k1
}, Symbol.toStringTag, { value: "Module" }));
/*!
 * ONNX Runtime Web v1.31.1
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */
var ju = Object.defineProperty, r_ = Object.getOwnPropertyDescriptor, i_ = Object.getOwnPropertyNames, n_ = Object.prototype.hasOwnProperty, s_ = ((e) => typeof require < "u" ? require : typeof Proxy < "u" ? new Proxy(e, { get: (t, r) => (typeof require < "u" ? require : t)[r] }) : e)(function(e) {
  if (typeof require < "u") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + e + '" is not supported');
}), I = (e, t, r) => () => {
  if (r) throw r[0];
  try {
    return e && (t = e(e = 0)), t;
  } catch (i) {
    throw r = [i], i;
  }
}, $n = (e, t) => {
  for (var r in t) ju(e, r, { get: t[r], enumerable: !0 });
}, a_ = (e, t, r, i) => {
  if (t && typeof t == "object" || typeof t == "function") for (let n of i_(t)) !n_.call(e, n) && n !== r && ju(e, n, { get: () => t[n], enumerable: !(i = r_(t, n)) || i.enumerable });
  return e;
}, Ns = (e) => a_(ju({}, "__esModule", { value: !0 }), e), ii, Qt, oa, Wr, ua, I1, A1, Hu = I(() => {
  "use strict";
  ii = /* @__PURE__ */ new Map(), Qt = [], oa = /* @__PURE__ */ new WeakMap(), Wr = (e, t, r) => {
    if (t && typeof t.init == "function" && typeof t.createInferenceSessionHandler == "function") {
      let i = ii.get(e);
      if (i === void 0) ii.set(e, { backend: t, priority: r });
      else {
        if (i.priority > r) return;
        if (i.priority === r && i.backend !== t) throw new Error(`cannot register backend "${e}" using priority ${r}`);
      }
      if (r >= 0) {
        let n = Qt.indexOf(e);
        n !== -1 && Qt.splice(n, 1);
        for (let s = 0; s < Qt.length; s++) if (ii.get(Qt[s]).priority <= r) {
          Qt.splice(s, 0, e);
          return;
        }
        Qt.push(e);
      }
      return;
    }
    throw new TypeError("not a valid backend");
  }, ua = async (e) => {
    let t = ii.get(e);
    if (!t) return "backend not found.";
    if (t.initialized) return t.backend;
    if (t.aborted) return t.error;
    {
      let r = !!t.initPromise;
      try {
        if (!r) {
          let i = t.backend, n = oa.get(i);
          t.initPromise = n ? n.then(async () => i.init(e), async () => i.init(e)) : i.init(e), oa.set(i, t.initPromise);
        }
        return await t.initPromise, t.initialized = !0, t.backend;
      } catch (i) {
        return r || (t.error = `${i}`, t.aborted = !0), t.error;
      } finally {
        delete t.initPromise;
      }
    }
  }, I1 = async (e) => {
    let t = e.executionProviders || [], r = t.map((u) => typeof u == "string" ? u : u.name), i = r.length === 0 ? Qt : r, n, s = [], a = /* @__PURE__ */ new Set();
    for (let u of i) {
      let l = await ua(u);
      typeof l == "string" ? s.push({ name: u, err: l }) : (n || (n = l), n === l && a.add(u));
    }
    if (!n) throw new Error(`no available backend found. ERR: ${s.map((u) => `[${u.name}] ${u.err}`).join(", ")}`);
    for (let { name: u, err: l } of s) r.includes(u) && console.warn(`removing requested execution provider "${u}" from session options because it is not available: ${l}`);
    let o = t.filter((u) => a.has(typeof u == "string" ? u : u.name));
    return [n, new Proxy(e, { get: (u, l) => l === "executionProviders" ? o : Reflect.get(u, l) })];
  }, A1 = async () => {
    let e = [];
    for (let r of Qt) {
      if (typeof ii.get(r).backend.createLoraAdapterHandler != "function") continue;
      let i = await ua(r);
      if (typeof i != "string") return i;
      e.push({ name: r, err: i });
    }
    let t = e.length === 0 ? "" : ` ERR: ${e.map((r) => `[${r.name}] ${r.err}`).join(", ")}`;
    throw new Error(`no available backend supports LoRA adapters.${t}`);
  };
}), o_ = I(() => {
  "use strict";
  Hu();
}), C1, u_ = I(() => {
  "use strict";
  C1 = "1.31.1";
}), la, Ge, z1 = I(() => {
  "use strict";
  u_(), la = "warning", Ge = { wasm: {}, webgl: {}, webgpu: {}, versions: { common: C1 }, set logLevel(e) {
    if (e !== void 0) {
      if (typeof e != "string" || ["verbose", "info", "warning", "error", "fatal"].indexOf(e) === -1) throw new Error(`Unsupported logging level: ${e}`);
      la = e;
    }
  }, get logLevel() {
    return la;
  } }, Object.defineProperty(Ge, "logLevel", { enumerable: !0 });
}), he, l_ = I(() => {
  "use strict";
  z1(), he = Ge;
}), cn, da, mt, st, br, vr, Ku = I(() => {
  "use strict";
  z1(), cn = (e, t) => {
    (typeof Ge.trace > "u" ? !Ge.wasm.trace : !Ge.trace) || console.timeStamp(`${e}::ORT::${t}`);
  }, da = (e, t) => {
    let r = new Error().stack?.split(/\r\n|\r|\n/g) || [], i = !1;
    for (let n = 0; n < r.length; n++) {
      if (i && !r[n].includes("TRACE_FUNC")) {
        let s = `FUNC_${e}::${r[n].trim().split(" ")[1]}`;
        t && (s += `::${t}`), cn("CPU", s);
        return;
      }
      r[n].includes("TRACE_FUNC") && (i = !0);
    }
  }, mt = (e) => {
    (typeof Ge.trace > "u" ? !Ge.wasm.trace : !Ge.trace) || da("BEGIN", e);
  }, st = (e) => {
    (typeof Ge.trace > "u" ? !Ge.wasm.trace : !Ge.trace) || da("END", e);
  }, br = (e) => {
    (typeof Ge.trace > "u" ? !Ge.wasm.trace : !Ge.trace) || console.time(`ORT::${e}`);
  }, vr = (e) => {
    (typeof Ge.trace > "u" ? !Ge.wasm.trace : !Ge.trace) || console.timeEnd(`ORT::${e}`);
  };
}), Xu, O1 = I(() => {
  "use strict";
  Hu(), Ku(), Xu = class R1 {
    constructor(t, r) {
      this.backend = t, this.handler = r;
    }
    static async create(t) {
      if (mt(), typeof t != "string" && !(t instanceof Uint8Array)) throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");
      let r = await A1(), i = await r.createLoraAdapterHandler(t);
      return st(), new R1(r, i);
    }
    async release() {
      return this.handler.dispose();
    }
  };
}), M1, B1, d_ = I(() => {
  "use strict";
  M1 = (e, t) => {
    let r = typeof document < "u" ? document.createElement("canvas") : new OffscreenCanvas(1, 1);
    r.width = e.dims[3], r.height = e.dims[2];
    let i = r.getContext("2d");
    if (i != null) {
      let n, s;
      t?.tensorLayout !== void 0 && t.tensorLayout === "NHWC" ? (n = e.dims[2], s = e.dims[3]) : (n = e.dims[3], s = e.dims[2]);
      let a = t?.format !== void 0 ? t.format : "RGB", o = t?.norm, u, l;
      o === void 0 || o.mean === void 0 ? u = [255, 255, 255, 255] : typeof o.mean == "number" ? u = [o.mean, o.mean, o.mean, o.mean] : (u = [o.mean[0], o.mean[1], o.mean[2], 0], o.mean[3] !== void 0 && (u[3] = o.mean[3])), o === void 0 || o.bias === void 0 ? l = [0, 0, 0, 0] : typeof o.bias == "number" ? l = [o.bias, o.bias, o.bias, o.bias] : (l = [o.bias[0], o.bias[1], o.bias[2], 0], o.bias[3] !== void 0 && (l[3] = o.bias[3]));
      let d = s * n, c = 0, p = d, h = d * 2, f = -1;
      a === "RGBA" ? (c = 0, p = d, h = d * 2, f = d * 3) : a === "RGB" ? (c = 0, p = d, h = d * 2) : a === "RBG" && (c = 0, h = d, p = d * 2);
      for (let y = 0; y < s; y++) for (let _ = 0; _ < n; _++) {
        let g = (e.data[c++] - l[0]) * u[0], m = (e.data[p++] - l[1]) * u[1], $ = (e.data[h++] - l[2]) * u[2], w = f === -1 ? 255 : (e.data[f++] - l[3]) * u[3];
        i.fillStyle = "rgba(" + g + "," + m + "," + $ + "," + w + ")", i.fillRect(_, y, 1, 1);
      }
      if ("toDataURL" in r) return r.toDataURL();
      throw new Error("toDataURL is not supported");
    } else throw new Error("Can not access image data");
  }, B1 = (e, t) => {
    let r = typeof document < "u" ? document.createElement("canvas").getContext("2d") : new OffscreenCanvas(1, 1).getContext("2d"), i;
    if (r != null) {
      let n, s, a;
      t?.tensorLayout !== void 0 && t.tensorLayout === "NHWC" ? (n = e.dims[2], s = e.dims[1], a = e.dims[3]) : (n = e.dims[3], s = e.dims[2], a = e.dims[1]);
      let o = t !== void 0 && t.format !== void 0 ? t.format : "RGB", u = t?.norm, l, d;
      u === void 0 || u.mean === void 0 ? l = [255, 255, 255, 255] : typeof u.mean == "number" ? l = [u.mean, u.mean, u.mean, u.mean] : (l = [u.mean[0], u.mean[1], u.mean[2], 255], u.mean[3] !== void 0 && (l[3] = u.mean[3])), u === void 0 || u.bias === void 0 ? d = [0, 0, 0, 0] : typeof u.bias == "number" ? d = [u.bias, u.bias, u.bias, u.bias] : (d = [u.bias[0], u.bias[1], u.bias[2], 0], u.bias[3] !== void 0 && (d[3] = u.bias[3]));
      let c = s * n;
      if (t !== void 0 && (t.format !== void 0 && a === 4 && t.format !== "RGBA" || a === 3 && t.format !== "RGB" && t.format !== "BGR")) throw new Error("Tensor format doesn't match input tensor dims");
      let p = 4, h = 0, f = 1, y = 2, _ = 3, g = 0, m = c, $ = c * 2, w = -1;
      o === "RGBA" ? (g = 0, m = c, $ = c * 2, w = c * 3) : o === "RGB" ? (g = 0, m = c, $ = c * 2) : o === "RBG" && (g = 0, $ = c, m = c * 2), i = r.createImageData(n, s);
      for (let b = 0; b < s * n; h += p, f += p, y += p, _ += p, b++) i.data[h] = (e.data[g++] - d[0]) * l[0], i.data[f] = (e.data[m++] - d[1]) * l[1], i.data[y] = (e.data[$++] - d[2]) * l[2], i.data[_] = w === -1 ? 255 : (e.data[w++] - d[3]) * l[3];
    } else throw new Error("Can not access image data");
    return i;
  };
}), kn, D1, L1, P1, U1, N1, c_ = I(() => {
  "use strict";
  Yu(), kn = (e, t) => {
    if (e === void 0) throw new Error("Image buffer must be defined");
    if (t.height === void 0 || t.width === void 0) throw new Error("Image height and width must be defined");
    if (t.tensorLayout === "NHWC") throw new Error("NHWC Tensor layout is not supported yet");
    let { height: r, width: i } = t, n = t.norm ?? { mean: 255, bias: 0 }, s, a;
    typeof n.mean == "number" ? s = [n.mean, n.mean, n.mean, n.mean] : s = [n.mean[0], n.mean[1], n.mean[2], n.mean[3] ?? 255], typeof n.bias == "number" ? a = [n.bias, n.bias, n.bias, n.bias] : a = [n.bias[0], n.bias[1], n.bias[2], n.bias[3] ?? 0];
    let o = t.format !== void 0 ? t.format : "RGBA", u = t.tensorFormat !== void 0 && t.tensorFormat !== void 0 ? t.tensorFormat : "RGB", l = r * i, d = u === "RGBA" ? new Float32Array(l * 4) : new Float32Array(l * 3), c = 4, p = 0, h = 1, f = 2, y = 3, _ = 0, g = l, m = l * 2, $ = -1;
    o === "RGB" && (c = 3, p = 0, h = 1, f = 2, y = -1), u === "RGBA" ? $ = l * 3 : u === "RBG" ? (_ = 0, m = l, g = l * 2) : u === "BGR" && (m = 0, g = l, _ = l * 2);
    for (let w = 0; w < l; w++, p += c, f += c, h += c, y += c) d[_++] = (e[p] + a[0]) / s[0], d[g++] = (e[h] + a[1]) / s[1], d[m++] = (e[f] + a[2]) / s[2], $ !== -1 && y !== -1 && (d[$++] = (e[y] + a[3]) / s[3]);
    return u === "RGBA" ? new ct("float32", d, [1, 4, r, i]) : new ct("float32", d, [1, 3, r, i]);
  }, D1 = async (e, t) => {
    let r = typeof HTMLImageElement < "u" && e instanceof HTMLImageElement, i = typeof ImageData < "u" && e instanceof ImageData, n = typeof ImageBitmap < "u" && e instanceof ImageBitmap, s = typeof e == "string", a, o = t ?? {}, u = () => {
      if (typeof document < "u") return document.createElement("canvas");
      if (typeof OffscreenCanvas < "u") return new OffscreenCanvas(1, 1);
      throw new Error("Canvas is not supported");
    }, l = (d) => typeof HTMLCanvasElement < "u" && d instanceof HTMLCanvasElement || d instanceof OffscreenCanvas ? d.getContext("2d") : null;
    if (r) {
      let d = u();
      d.width = e.width, d.height = e.height;
      let c = l(d);
      if (c != null) {
        let p = e.height, h = e.width;
        if (t !== void 0 && t.resizedHeight !== void 0 && t.resizedWidth !== void 0 && (p = t.resizedHeight, h = t.resizedWidth), t !== void 0) {
          if (o = t, t.tensorFormat !== void 0) throw new Error("Image input config format must be RGBA for HTMLImageElement");
          o.tensorFormat = "RGBA", o.height = p, o.width = h;
        } else o.tensorFormat = "RGBA", o.height = p, o.width = h;
        c.drawImage(e, 0, 0), a = c.getImageData(0, 0, h, p).data;
      } else throw new Error("Can not access image data");
    } else if (i) {
      let d, c;
      if (t !== void 0 && t.resizedWidth !== void 0 && t.resizedHeight !== void 0 ? (d = t.resizedHeight, c = t.resizedWidth) : (d = e.height, c = e.width), t !== void 0 && (o = t), o.format = "RGBA", o.height = d, o.width = c, t !== void 0) {
        let p = u();
        p.width = c, p.height = d;
        let h = l(p);
        if (h != null) h.putImageData(e, 0, 0), a = h.getImageData(0, 0, c, d).data;
        else throw new Error("Can not access image data");
      } else a = e.data;
    } else if (n) {
      if (t === void 0) throw new Error("Please provide image config with format for Imagebitmap");
      let d = u();
      d.width = e.width, d.height = e.height;
      let c = l(d);
      if (c != null) {
        let p = e.height, h = e.width;
        return c.drawImage(e, 0, 0, h, p), a = c.getImageData(0, 0, h, p).data, o.height = p, o.width = h, kn(a, o);
      } else throw new Error("Can not access image data");
    } else {
      if (s) return new Promise((d, c) => {
        let p = u(), h = l(p);
        if (!e || !h) return c();
        let f = new Image();
        f.crossOrigin = "Anonymous", f.src = e, f.onload = () => {
          p.width = f.width, p.height = f.height, h.drawImage(f, 0, 0, p.width, p.height);
          let y = h.getImageData(0, 0, p.width, p.height);
          o.height = p.height, o.width = p.width, d(kn(y.data, o));
        };
      });
      throw new Error("Input data provided is not supported - aborted tensor creation");
    }
    if (a !== void 0) return kn(a, o);
    throw new Error("Input data provided is not supported - aborted tensor creation");
  }, L1 = (e, t) => {
    let { width: r, height: i, download: n, dispose: s } = t, a = [1, i, r, 4];
    return new ct({ location: "texture", type: "float32", texture: e, dims: a, download: n, dispose: s });
  }, P1 = (e, t) => {
    let { dataType: r, dims: i, download: n, dispose: s } = t;
    return new ct({ location: "gpu-buffer", type: r ?? "float32", gpuBuffer: e, dims: i, download: n, dispose: s });
  }, U1 = (e, t) => {
    let { dataType: r, dims: i, download: n, dispose: s } = t;
    return new ct({ location: "ml-tensor", type: r ?? "float32", mlTensor: e, dims: i, download: n, dispose: s });
  }, N1 = (e, t, r) => new ct({ location: "cpu-pinned", type: e, data: t, dims: r ?? [t.length] });
}), Nr, Qi, ca, F1, p_ = I(() => {
  "use strict";
  Nr = /* @__PURE__ */ new Map([["float32", Float32Array], ["uint8", Uint8Array], ["int8", Int8Array], ["uint16", Uint16Array], ["int16", Int16Array], ["int32", Int32Array], ["bool", Uint8Array], ["float64", Float64Array], ["uint32", Uint32Array], ["int4", Uint8Array], ["uint4", Uint8Array]]), Qi = /* @__PURE__ */ new Map([[Float32Array, "float32"], [Uint8Array, "uint8"], [Int8Array, "int8"], [Uint16Array, "uint16"], [Int16Array, "int16"], [Int32Array, "int32"], [Float64Array, "float64"], [Uint32Array, "uint32"]]), ca = !1, F1 = () => {
    if (!ca) {
      ca = !0;
      let e = typeof BigInt64Array < "u" && BigInt64Array.from, t = typeof BigUint64Array < "u" && BigUint64Array.from, r = globalThis.Float16Array, i = typeof r < "u" && r.from;
      e && (Nr.set("int64", BigInt64Array), Qi.set(BigInt64Array, "int64")), t && (Nr.set("uint64", BigUint64Array), Qi.set(BigUint64Array, "uint64")), i ? (Nr.set("float16", r), Qi.set(r, "float16")) : Nr.set("float16", Uint16Array);
    }
  };
}), G1, V1, h_ = I(() => {
  "use strict";
  Yu(), G1 = (e) => {
    let t = 1;
    for (let r = 0; r < e.length; r++) {
      let i = e[r];
      if (typeof i != "number" || !Number.isSafeInteger(i)) throw new TypeError(`dims[${r}] must be an integer, got: ${i}`);
      if (i < 0) throw new RangeError(`dims[${r}] must be a non-negative integer, got: ${i}`);
      t *= i;
    }
    return t;
  }, V1 = (e, t) => {
    switch (e.location) {
      case "cpu":
        return new ct(e.type, e.data, t);
      case "cpu-pinned":
        return new ct({ location: "cpu-pinned", data: e.data, type: e.type, dims: t });
      case "texture":
        return new ct({ location: "texture", texture: e.texture, type: e.type, dims: t });
      case "gpu-buffer":
        return new ct({ location: "gpu-buffer", gpuBuffer: e.gpuBuffer, type: e.type, dims: t });
      case "ml-tensor":
        return new ct({ location: "ml-tensor", mlTensor: e.mlTensor, type: e.type, dims: t });
      default:
        throw new Error(`tensorReshape: tensor location ${e.location} is not supported`);
    }
  };
}), ct, Yu = I(() => {
  "use strict";
  d_(), c_(), p_(), h_(), ct = class {
    constructor(e, t, r) {
      F1();
      let i, n;
      if (typeof e == "object" && "location" in e) switch (this.dataLocation = e.location, i = e.type, n = e.dims, e.location) {
        case "cpu-pinned": {
          let a = Nr.get(i);
          if (!a) throw new TypeError(`unsupported type "${i}" to create tensor from pinned buffer`);
          if (!(e.data instanceof a)) throw new TypeError(`buffer should be of type ${a.name}`);
          this.cpuData = e.data;
          break;
        }
        case "texture": {
          if (i !== "float32") throw new TypeError(`unsupported type "${i}" to create tensor from texture`);
          this.gpuTextureData = e.texture, this.downloader = e.download, this.disposer = e.dispose;
          break;
        }
        case "gpu-buffer": {
          if (i !== "float32" && i !== "float16" && i !== "int32" && i !== "int64" && i !== "uint32" && i !== "uint8" && i !== "bool" && i !== "uint4" && i !== "int4") throw new TypeError(`unsupported type "${i}" to create tensor from gpu buffer`);
          this.gpuBufferData = e.gpuBuffer, this.downloader = e.download, this.disposer = e.dispose;
          break;
        }
        case "ml-tensor": {
          if (i !== "float32" && i !== "float16" && i !== "int32" && i !== "int64" && i !== "uint32" && i !== "uint64" && i !== "int8" && i !== "uint8" && i !== "bool" && i !== "uint4" && i !== "int4") throw new TypeError(`unsupported type "${i}" to create tensor from MLTensor`);
          this.mlTensorData = e.mlTensor, this.downloader = e.download, this.disposer = e.dispose;
          break;
        }
        default:
          throw new Error(`Tensor constructor: unsupported location '${this.dataLocation}'`);
      }
      else {
        let a, o;
        if (typeof e == "string") if (i = e, o = r, e === "string") {
          if (!Array.isArray(t)) throw new TypeError("A string tensor's data must be a string array.");
          a = t;
        } else {
          let u = Nr.get(e);
          if (u === void 0) throw new TypeError(`Unsupported tensor type: ${e}.`);
          if (Array.isArray(t)) {
            if (e === "float16" && u === Uint16Array || e === "uint4" || e === "int4") throw new TypeError(`Creating a ${e} tensor from number array is not supported. Please use ${u.name} as data.`);
            e === "uint64" || e === "int64" ? a = u.from(t, BigInt) : a = u.from(t);
          } else if (t instanceof u) a = t;
          else if (t instanceof Uint8ClampedArray) if (e === "uint8") a = Uint8Array.from(t);
          else throw new TypeError("A Uint8ClampedArray tensor's data must be type of uint8");
          else if (e === "float16" && t instanceof Uint16Array && u !== Uint16Array) a = new globalThis.Float16Array(t.buffer, t.byteOffset, t.length);
          else throw new TypeError(`A ${i} tensor's data must be type of ${u}`);
        }
        else if (o = t, Array.isArray(e)) {
          if (e.length === 0) throw new TypeError("Tensor type cannot be inferred from an empty array.");
          let u = typeof e[0];
          if (u === "string") i = "string", a = e;
          else if (u === "boolean") i = "bool", a = Uint8Array.from(e);
          else throw new TypeError(`Invalid element type of data array: ${u}.`);
        } else if (e instanceof Uint8ClampedArray) i = "uint8", a = Uint8Array.from(e);
        else {
          let u = Qi.get(e.constructor);
          if (u === void 0) throw new TypeError(`Unsupported type for tensor data: ${e.constructor}.`);
          i = u, a = e;
        }
        if (o === void 0) o = [a.length];
        else if (!Array.isArray(o)) throw new TypeError("A tensor's dims must be a number array");
        n = o, this.cpuData = a, this.dataLocation = "cpu";
      }
      let s = G1(n);
      if (this.cpuData && s !== this.cpuData.length && !((i === "uint4" || i === "int4") && Math.ceil(s / 2) === this.cpuData.length)) throw new Error(`Tensor's size(${s}) does not match data length(${this.cpuData.length}).`);
      this.type = i, this.dims = n, this.size = s;
    }
    static async fromImage(e, t) {
      return D1(e, t);
    }
    static fromTexture(e, t) {
      return L1(e, t);
    }
    static fromGpuBuffer(e, t) {
      return P1(e, t);
    }
    static fromMLTensor(e, t) {
      return U1(e, t);
    }
    static fromPinnedBuffer(e, t, r) {
      return N1(e, t, r);
    }
    toDataURL(e) {
      return M1(this, e);
    }
    toImageData(e) {
      return B1(this, e);
    }
    get data() {
      if (this.ensureValid(), !this.cpuData) throw new Error("The data is not on CPU. Use `getData()` to download GPU data to CPU, or use `texture` or `gpuBuffer` property to access the GPU data directly.");
      return this.cpuData;
    }
    get location() {
      return this.dataLocation;
    }
    get texture() {
      if (this.ensureValid(), !this.gpuTextureData) throw new Error("The data is not stored as a WebGL texture.");
      return this.gpuTextureData;
    }
    get gpuBuffer() {
      if (this.ensureValid(), !this.gpuBufferData) throw new Error("The data is not stored as a WebGPU buffer.");
      return this.gpuBufferData;
    }
    get mlTensor() {
      if (this.ensureValid(), !this.mlTensorData) throw new Error("The data is not stored as a WebNN MLTensor.");
      return this.mlTensorData;
    }
    async getData(e) {
      switch (this.ensureValid(), this.dataLocation) {
        case "cpu":
        case "cpu-pinned":
          return this.data;
        case "texture":
        case "gpu-buffer":
        case "ml-tensor": {
          if (!this.downloader) throw new Error("The current tensor is not created with a specified data downloader.");
          if (this.isDownloading) throw new Error("The current tensor is being downloaded.");
          try {
            this.isDownloading = !0;
            let t = await this.downloader();
            return this.downloader = void 0, this.dataLocation = "cpu", this.cpuData = t, e && this.disposer && (this.disposer(), this.disposer = void 0), t;
          } finally {
            this.isDownloading = !1;
          }
        }
        default:
          throw new Error(`cannot get data from location: ${this.dataLocation}`);
      }
    }
    dispose() {
      if (this.isDownloading) throw new Error("The current tensor is being downloaded.");
      this.disposer && (this.disposer(), this.disposer = void 0), this.cpuData = void 0, this.gpuTextureData = void 0, this.gpuBufferData = void 0, this.mlTensorData = void 0, this.downloader = void 0, this.isDownloading = void 0, this.dataLocation = "none";
    }
    ensureValid() {
      if (this.dataLocation === "none") throw new Error("The tensor is disposed.");
    }
    reshape(e) {
      if (this.ensureValid(), this.downloader || this.disposer) throw new Error("Cannot reshape a tensor that owns GPU resource.");
      return V1(this, e);
    }
  };
}), Bt, q1 = I(() => {
  "use strict";
  Yu(), Bt = ct;
}), W1, f_ = I(() => {
  "use strict";
  Hu(), O1(), q1(), Ku(), W1 = class j1 {
    constructor(t, r) {
      this.handler = t, this.backend = r;
    }
    async run(t, r, i) {
      mt(), br("InferenceSession.run");
      let n = {}, s = {};
      if (typeof t != "object" || t === null || t instanceof Bt || Array.isArray(t)) throw new TypeError("'feeds' must be an object that use input names as keys and OnnxValue as corresponding values.");
      let a = !0;
      if (typeof r == "object") {
        if (r === null) throw new TypeError("Unexpected argument[1]: cannot be null.");
        if (r instanceof Bt) throw new TypeError("'fetches' cannot be a Tensor");
        if (Array.isArray(r)) {
          if (r.length === 0) throw new TypeError("'fetches' cannot be an empty array.");
          a = !1;
          for (let d of r) {
            if (typeof d != "string") throw new TypeError("'fetches' must be a string array or an object.");
            if (this.outputNames.indexOf(d) === -1) throw new RangeError(`'fetches' contains invalid output name: ${d}.`);
            n[d] = null;
          }
          if (typeof i == "object" && i !== null) s = i;
          else if (typeof i < "u") throw new TypeError("'options' must be an object.");
        } else {
          let d = !1, c = Object.getOwnPropertyNames(r);
          for (let p of this.outputNames) if (c.indexOf(p) !== -1) {
            let h = r[p];
            (h === null || h instanceof Bt) && (d = !0, a = !1, n[p] = h);
          }
          if (d) {
            if (typeof i == "object" && i !== null) s = i;
            else if (typeof i < "u") throw new TypeError("'options' must be an object.");
          } else s = r;
        }
      } else if (typeof r < "u") throw new TypeError("Unexpected argument[1]: must be 'fetches' or 'options'.");
      for (let d of this.inputNames) if (typeof t[d] > "u") throw new Error(`input '${d}' is missing in 'feeds'.`);
      if (a) for (let d of this.outputNames) n[d] = null;
      let o;
      if (s.activeLoraAdapters !== void 0) {
        if (!Array.isArray(s.activeLoraAdapters)) throw new TypeError("'activeLoraAdapters' must be an array.");
        o = s.activeLoraAdapters.map((d) => {
          if (!(d instanceof Xu)) throw new TypeError("'activeLoraAdapters' must be an array of LoraAdapter objects.");
          if (d.backend !== this.backend) throw new Error("LoRA adapter was created by a different backend than the session.");
          return d.handler;
        });
      }
      let u = await this.handler.run(t, n, s, o), l = {};
      for (let d in u) if (Object.hasOwnProperty.call(u, d)) {
        let c = u[d];
        c instanceof Bt ? l[d] = c : l[d] = new Bt(c.type, c.data, c.dims);
      }
      return vr("InferenceSession.run"), st(), l;
    }
    async release() {
      return this.handler.dispose();
    }
    static async create(t, r, i, n) {
      mt(), br("InferenceSession.create");
      let s, a = {};
      if (typeof t == "string") {
        if (s = t, typeof r == "object" && r !== null) a = r;
        else if (typeof r < "u") throw new TypeError("'options' must be an object.");
      } else if (t instanceof Uint8Array) {
        if (s = t, typeof r == "object" && r !== null) a = r;
        else if (typeof r < "u") throw new TypeError("'options' must be an object.");
      } else if (t instanceof ArrayBuffer || typeof SharedArrayBuffer < "u" && t instanceof SharedArrayBuffer) {
        let d = t, c = 0, p = t.byteLength;
        if (typeof r == "object" && r !== null) a = r;
        else if (typeof r == "number") {
          if (c = r, !Number.isSafeInteger(c)) throw new RangeError("'byteOffset' must be an integer.");
          if (c < 0 || c >= d.byteLength) throw new RangeError(`'byteOffset' is out of range [0, ${d.byteLength}).`);
          if (p = t.byteLength - c, typeof i == "number") {
            if (p = i, !Number.isSafeInteger(p)) throw new RangeError("'byteLength' must be an integer.");
            if (p <= 0 || c + p > d.byteLength) throw new RangeError(`'byteLength' is out of range (0, ${d.byteLength - c}].`);
            if (typeof n == "object" && n !== null) a = n;
            else if (typeof n < "u") throw new TypeError("'options' must be an object.");
          } else if (typeof i < "u") throw new TypeError("'byteLength' must be a number.");
        } else if (typeof r < "u") throw new TypeError("'options' must be an object.");
        s = new Uint8Array(d, c, p);
      } else throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");
      let [o, u] = await I1(a), l = await o.createInferenceSessionHandler(s, u);
      return vr("InferenceSession.create"), st(), new j1(l, o);
    }
    startProfiling() {
      this.handler.startProfiling();
    }
    endProfiling() {
      this.handler.endProfiling();
    }
    get inputNames() {
      return this.handler.inputNames;
    }
    get outputNames() {
      return this.handler.outputNames;
    }
    get inputMetadata() {
      return this.handler.inputMetadata;
    }
    get outputMetadata() {
      return this.handler.outputMetadata;
    }
  };
}), Zu, m_ = I(() => {
  "use strict";
  f_(), Zu = W1;
}), Qu, g_ = I(() => {
  "use strict";
  O1(), Qu = Xu;
}), y_ = I(() => {
  "use strict";
}), __ = I(() => {
  "use strict";
}), $_ = I(() => {
  "use strict";
}), w_ = I(() => {
  "use strict";
}), H1 = {};
$n(H1, { InferenceSession: () => Zu, LoraAdapter: () => Qu, TRACE: () => cn, TRACE_EVENT_BEGIN: () => br, TRACE_EVENT_END: () => vr, TRACE_FUNC_BEGIN: () => mt, TRACE_FUNC_END: () => st, Tensor: () => Bt, env: () => he, registerBackend: () => Wr });
var $t = I(() => {
  "use strict";
  o_(), l_(), m_(), g_(), q1(), y_(), __(), Ku(), $_(), w_();
}), Ju = I(() => {
  "use strict";
}), K1 = {};
$n(K1, { default: () => X1 });
var pa, ha, X1, b_ = I(() => {
  "use strict";
  t3(), Jr(), tl(), pa = "ort-wasm-proxy-worker", ha = globalThis.self?.name === pa, ha && (self.onmessage = (e) => {
    let { type: t, in: r } = e.data;
    try {
      switch (t) {
        case "init-wasm":
          rl(r.wasm).then(() => {
            $l(r).then(() => {
              postMessage({ type: t });
            }, (i) => {
              postMessage({ type: t, err: i });
            });
          }, (i) => {
            postMessage({ type: t, err: i });
          });
          break;
        case "init-ep": {
          let { epName: i, env: n } = r;
          wl(n, i).then(() => {
            postMessage({ type: t });
          }, (s) => {
            postMessage({ type: t, err: s });
          });
          break;
        }
        case "copy-from": {
          let { buffer: i } = r, n = fs(i);
          postMessage({ type: t, out: n });
          break;
        }
        case "create": {
          let { model: i, options: n } = r;
          bl(i, n).then((s) => {
            postMessage({ type: t, out: s });
          }, (s) => {
            postMessage({ type: t, err: s });
          });
          break;
        }
        case "release":
          vl(r), postMessage({ type: t });
          break;
        case "run": {
          let { sessionId: i, inputIndices: n, inputs: s, outputIndices: a, options: o } = r;
          xl(i, n, s, a, new Array(a.length).fill(null), o).then((u) => {
            u.some((l) => l[3] !== "cpu") ? postMessage({ type: t, err: "Proxy does not support non-cpu tensor location." }) : postMessage({ type: t, out: u }, kl([...s, ...u]));
          }, (u) => {
            postMessage({ type: t, err: u });
          });
          break;
        }
        case "end-profiling":
          Tl(r), postMessage({ type: t });
          break;
        default:
      }
    } catch (i) {
      postMessage({ type: t, err: i });
    }
  }), X1 = ha ? null : (e) => new Worker(e ?? dt, { type: "module", name: pa });
}), fa, Hd, Kd, dt, el, En, Xd, Yd, ma, Zd, ga, Y1, ya, Z1, tl = I(() => {
  "use strict";
  Ju(), fa = typeof location > "u" ? void 0 : location.origin, Hd = import.meta.url > "file:" && import.meta.url < "file;", Kd = () => {
    if (Hd) {
      let e = URL;
      return new URL(new e("ort.min.mjs", import.meta.url).href, fa).href;
    }
    return import.meta.url;
  }, dt = Kd(), el = () => {
    if (dt && !dt.startsWith("blob:")) return dt.substring(0, dt.lastIndexOf("/") + 1);
  }, En = (e, t) => {
    try {
      let r = t ?? dt;
      return (r ? new URL(e, r) : new URL(e)).origin === fa;
    } catch {
      return !1;
    }
  }, Xd = (e, t) => {
    let r = t ?? dt;
    try {
      return (r ? new URL(e, r) : new URL(e)).href;
    } catch {
      return;
    }
  }, Yd = (e, t) => `${t ?? "./"}${e}`, ma = async (e) => {
    let t = await (await fetch(e, { credentials: "same-origin" })).blob();
    return URL.createObjectURL(t);
  }, Zd = async (e) => (await import(
    /*webpackIgnore:true*/
    /*@vite-ignore*/
    e
  )).default, ga = (b_(), Ns(K1)).default, Y1 = async () => {
    if (!dt) throw new Error("Failed to load proxy worker: cannot determine the script source URL.");
    if (En(dt)) return [void 0, ga()];
    let e = await ma(dt);
    return [e, ga(e)];
  }, ya = void 0, Z1 = async (e, t, r, i) => {
    let n = ya && !(e || t);
    if (n) if (dt) n = En(dt) || i && !r;
    else if (i && !r) n = !0;
    else throw new Error("cannot determine the script source URL.");
    if (n) return [void 0, ya];
    {
      let s = "ort-wasm-simd-threaded.jsep.mjs", a = e ?? Xd(s, t), o = r && a && !En(a, t), u = o ? await ma(a) : a ?? Yd(s, t);
      return [o ? u : void 0, await Zd(u)];
    }
  };
}), _a, Sn, Ui, $a, Qd, Jd, ec, rl, le, Jr = I(() => {
  "use strict";
  tl(), Sn = !1, Ui = !1, $a = !1, Qd = () => {
    if (typeof SharedArrayBuffer > "u") return !1;
    try {
      return typeof MessageChannel < "u" && new MessageChannel().port1.postMessage(new SharedArrayBuffer(1)), WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 5, 4, 1, 3, 1, 1, 10, 11, 1, 9, 0, 65, 0, 254, 16, 2, 0, 26, 11]));
    } catch {
      return !1;
    }
  }, Jd = () => {
    try {
      return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 30, 1, 28, 0, 65, 0, 253, 15, 253, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 253, 186, 1, 26, 11]));
    } catch {
      return !1;
    }
  }, ec = () => {
    try {
      return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 19, 1, 17, 0, 65, 1, 253, 15, 65, 2, 253, 15, 65, 3, 253, 15, 253, 147, 2, 11]));
    } catch {
      return !1;
    }
  }, rl = async (e) => {
    if (Sn) return Promise.resolve();
    if (Ui) throw new Error("multiple calls to 'initializeWebAssembly()' detected.");
    if ($a) throw new Error("previous call to 'initializeWebAssembly()' failed.");
    Ui = !0;
    let t = e.initTimeout, r = e.numThreads;
    if (e.simd !== !1) {
      if (e.simd === "relaxed") {
        if (!ec()) throw new Error("Relaxed WebAssembly SIMD is not supported in the current environment.");
      } else if (!Jd()) throw new Error("WebAssembly SIMD is not supported in the current environment.");
    }
    let i = Qd();
    r > 1 && !i && (typeof self < "u" && !self.crossOriginIsolated && console.warn("env.wasm.numThreads is set to " + r + ", but this will not work unless you enable crossOriginIsolated mode. See https://web.dev/cross-origin-isolation-guide/ for more info."), console.warn("WebAssembly multi-threading is not supported in the current environment. Falling back to single-threading."), e.numThreads = r = 1);
    let n = e.wasmPaths, s = typeof n == "string" ? n : void 0, a = n?.mjs, o = a?.href ?? a, u = n?.wasm, l = u?.href ?? u, d = e.wasmBinary, [c, p] = await Z1(o, s, r > 1, !!d || !!l), h = !1, f = [];
    if (t > 0 && f.push(new Promise((y) => {
      setTimeout(() => {
        h = !0, y();
      }, t);
    })), f.push(new Promise((y, _) => {
      let g = { numThreads: r };
      if (d) g.wasmBinary = d, g.locateFile = (m) => m;
      else if (l || s) g.locateFile = (m) => l ?? s + m;
      else if (o && o.indexOf("blob:") !== 0) g.locateFile = (m) => new URL(m, o).href;
      else if (c) {
        let m = el();
        m && (g.locateFile = ($) => m + $);
      }
      p(g).then((m) => {
        Ui = !1, Sn = !0, _a = m, y(), c && URL.revokeObjectURL(c);
      }, (m) => {
        Ui = !1, $a = !0, _(m);
      });
    })), await Promise.race(f), h) throw new Error(`WebAssembly backend initializing failed due to timeout: ${t}ms`);
  }, le = () => {
    if (Sn && _a) return _a;
    throw new Error("WebAssembly is not initialized yet.");
  };
}), Rt, us, ie, il = I(() => {
  "use strict";
  Jr(), Rt = (e, t) => {
    let r = le(), i = r.lengthBytesUTF8(e) + 1, n = r._malloc(i);
    return r.stringToUTF8(e, n, i), t.push(n), n;
  }, us = (e, t, r, i) => {
    if (typeof e == "object" && e !== null) {
      if (r.has(e)) throw new Error("Circular reference in options");
      r.add(e);
    }
    Object.entries(e).forEach(([n, s]) => {
      let a = t ? t + n : n;
      if (typeof s == "object") us(s, a + ".", r, i);
      else if (typeof s == "string" || typeof s == "number") i(a, s.toString());
      else if (typeof s == "boolean") i(a, s ? "1" : "0");
      else throw new Error(`Can't handle extra config type: ${typeof s}`);
    });
  }, ie = (e) => {
    let t = le(), r = t.stackSave();
    try {
      let i = t.PTR_SIZE, n = t.stackAlloc(2 * i);
      t._OrtGetLastError(n, n + i);
      let s = Number(t.getValue(n, i === 4 ? "i32" : "i64")), a = t.getValue(n + i, "*"), o = a ? t.UTF8ToString(a) : "";
      throw new Error(`${e} ERROR_CODE: ${s}, ERROR_MESSAGE: ${o}`);
    } finally {
      t.stackRestore(r);
    }
  };
}), Q1, v_ = I(() => {
  "use strict";
  Jr(), il(), Q1 = (e, t) => {
    let r = le(), i = 0, n = [], s = e || {};
    try {
      if (e?.logSeverityLevel === void 0) s.logSeverityLevel = 2;
      else if (typeof e.logSeverityLevel != "number" || !Number.isInteger(e.logSeverityLevel) || e.logSeverityLevel < 0 || e.logSeverityLevel > 4) throw new Error(`log severity level is not valid: ${e.logSeverityLevel}`);
      if (e?.logVerbosityLevel === void 0) s.logVerbosityLevel = 0;
      else if (typeof e.logVerbosityLevel != "number" || !Number.isInteger(e.logVerbosityLevel)) throw new Error(`log verbosity level is not valid: ${e.logVerbosityLevel}`);
      e?.terminate === void 0 && (s.terminate = !1);
      let a = 0;
      e?.tag !== void 0 && (a = Rt(e.tag, n)), i = r._OrtCreateRunOptions(s.logSeverityLevel, s.logVerbosityLevel, !!s.terminate, a), i === 0 && ie("Can't create run options."), e?.extra !== void 0 && us(e.extra, "", /* @__PURE__ */ new WeakSet(), (o, u) => {
        let l = Rt(o, n), d = Rt(u, n);
        r._OrtAddRunConfigEntry(i, l, d) !== 0 && ie(`Can't set a run config entry: ${o} - ${u}.`);
      });
      for (let o of t) r._OrtRunOptionsAddActiveLoraAdapter(i, o) !== 0 && ie("Can't add an active LoRA adapter.");
      return [i, n];
    } catch (a) {
      throw i !== 0 && r._OrtReleaseRunOptions(i), n.forEach((o) => r._free(o)), a;
    }
  };
}), tc, rc, ic, Rr, nc, J1, x_ = I(() => {
  "use strict";
  Jr(), il(), tc = (e) => {
    switch (e) {
      case "disabled":
        return 0;
      case "basic":
        return 1;
      case "extended":
        return 2;
      case "layout":
        return 3;
      case "all":
        return 99;
      default:
        throw new Error(`unsupported graph optimization level: ${e}`);
    }
  }, rc = (e) => {
    switch (e) {
      case "sequential":
        return 0;
      case "parallel":
        return 1;
      default:
        throw new Error(`unsupported execution mode: ${e}`);
    }
  }, ic = (e) => {
    e.extra || (e.extra = {}), e.extra.session || (e.extra.session = {});
    let t = e.extra.session;
    t.use_ort_model_bytes_directly || (t.use_ort_model_bytes_directly = "1"), e.executionProviders && e.executionProviders.some((r) => (typeof r == "string" ? r : r.name) === "webgpu") && (e.enableMemPattern = !1);
  }, Rr = (e, t, r, i) => {
    let n = Rt(t, i), s = Rt(r, i);
    le()._OrtAddSessionConfigEntry(e, n, s) !== 0 && ie(`Can't set a session config entry: ${t} - ${r}.`);
  }, nc = async (e, t, r) => {
    let i = t.executionProviders;
    for (let n of i) {
      let s = typeof n == "string" ? n : n.name, a = [], o;
      switch (s) {
        case "webnn":
          if (s = "WEBNN", Rr(e, "session.disable_quant_qdq", "1", r), Rr(e, "session.disable_qdq_constant_folding", "1", r), typeof n != "string") {
            let p = n?.deviceType;
            p && Rr(e, "deviceType", p, r);
          }
          break;
        case "webgpu":
          if (s = "JS", typeof n != "string") {
            let p = n;
            if (p?.preferredLayout) {
              if (p.preferredLayout !== "NCHW" && p.preferredLayout !== "NHWC") throw new Error(`preferredLayout must be either 'NCHW' or 'NHWC': ${p.preferredLayout}`);
              Rr(e, "preferredLayout", p.preferredLayout, r);
            }
          }
          break;
        case "wasm":
        case "cpu":
          continue;
        default:
          throw new Error(`not supported execution provider: ${s}`);
      }
      let u = a.length, l = 0, d = 0;
      if (u > 0) {
        l = le()._malloc(u * le().PTR_SIZE), r.push(l), d = le()._malloc(u * le().PTR_SIZE), r.push(d);
        for (let p = 0; p < u; p++) le().setValue(l + p * le().PTR_SIZE, a[p][0], "*"), le().setValue(d + p * le().PTR_SIZE, a[p][1], "*");
      }
      let c;
      if (o === void 0) {
        let p = Rt(s, r);
        c = await le()._OrtAppendExecutionProvider(e, p, l, d, u);
      }
      c !== 0 && ie(`Can't append execution provider: ${s}.`);
    }
  }, J1 = async (e) => {
    let t = le(), r = 0, i = [], n = e || {};
    ic(n);
    try {
      let s = tc(n.graphOptimizationLevel ?? "all"), a = rc(n.executionMode ?? "sequential"), o = typeof n.logId == "string" ? Rt(n.logId, i) : 0, u = n.logSeverityLevel ?? 2;
      if (!Number.isInteger(u) || u < 0 || u > 4) throw new Error(`log severity level is not valid: ${u}`);
      let l = n.logVerbosityLevel ?? 0;
      if (!Number.isInteger(l) || l < 0 || l > 4) throw new Error(`log verbosity level is not valid: ${l}`);
      let d = typeof n.optimizedModelFilePath == "string" ? Rt(n.optimizedModelFilePath, i) : 0;
      if (r = t._OrtCreateSessionOptions(s, !!n.enableCpuMemArena, !!n.enableMemPattern, a, !!n.enableProfiling, 0, o, u, l, d), r === 0 && ie("Can't create session options."), n.executionProviders && await nc(r, n, i), n.enableGraphCapture !== void 0) {
        if (typeof n.enableGraphCapture != "boolean") throw new Error(`enableGraphCapture must be a boolean value: ${n.enableGraphCapture}`);
        Rr(r, "enableGraphCapture", n.enableGraphCapture.toString(), i);
      }
      if (n.freeDimensionOverrides) for (let [c, p] of Object.entries(n.freeDimensionOverrides)) {
        if (typeof c != "string") throw new Error(`free dimension override name must be a string: ${c}`);
        if (typeof p != "number" || !Number.isInteger(p) || p < 0) throw new Error(`free dimension override value must be a non-negative integer: ${p}`);
        let h = Rt(c, i);
        t._OrtAddFreeDimensionOverride(r, h, p) !== 0 && ie(`Can't set a free dimension override: ${c} - ${p}.`);
      }
      return n.extra !== void 0 && us(n.extra, "", /* @__PURE__ */ new WeakSet(), (c, p) => {
        Rr(r, c, p, i);
      }), [r, i];
    } catch (s) {
      throw r !== 0 && t._OrtReleaseSessionOptions(r) !== 0 && ie("Can't release session options."), i.forEach((a) => t._free(a)), s;
    }
  };
}), Fr, ir, Gr, Fs, ls, nl, sl, Io, G = I(() => {
  "use strict";
  Fr = (e) => {
    switch (e) {
      case "int8":
        return 3;
      case "uint8":
        return 2;
      case "bool":
        return 9;
      case "int16":
        return 5;
      case "uint16":
        return 4;
      case "int32":
        return 6;
      case "uint32":
        return 12;
      case "float16":
        return 10;
      case "float32":
        return 1;
      case "float64":
        return 11;
      case "string":
        return 8;
      case "int64":
        return 7;
      case "uint64":
        return 13;
      case "int4":
        return 22;
      case "uint4":
        return 21;
      default:
        throw new Error(`unsupported data type: ${e}`);
    }
  }, ir = (e) => {
    switch (e) {
      case 3:
        return "int8";
      case 2:
        return "uint8";
      case 9:
        return "bool";
      case 5:
        return "int16";
      case 4:
        return "uint16";
      case 6:
        return "int32";
      case 12:
        return "uint32";
      case 10:
        return "float16";
      case 1:
        return "float32";
      case 11:
        return "float64";
      case 8:
        return "string";
      case 7:
        return "int64";
      case 13:
        return "uint64";
      case 22:
        return "int4";
      case 21:
        return "uint4";
      default:
        throw new Error(`unsupported data type: ${e}`);
    }
  }, Gr = (e, t) => {
    let r = [-1, 4, 1, 1, 2, 2, 4, 8, -1, 1, 2, 8, 4, 8, -1, -1, -1, -1, -1, -1, -1, 0.5, 0.5][e], i = typeof t == "number" ? t : t.reduce((n, s) => n * s, 1);
    return r > 0 ? Math.ceil(i * r) : void 0;
  }, Fs = (e) => {
    switch (e) {
      case "float16":
        return typeof Float16Array < "u" ? Float16Array : Uint16Array;
      case "float32":
        return Float32Array;
      case "uint8":
        return Uint8Array;
      case "int8":
        return Int8Array;
      case "uint16":
        return Uint16Array;
      case "int16":
        return Int16Array;
      case "int32":
        return Int32Array;
      case "bool":
        return Uint8Array;
      case "float64":
        return Float64Array;
      case "uint32":
        return Uint32Array;
      case "int64":
        return BigInt64Array;
      case "uint64":
        return BigUint64Array;
      default:
        throw new Error(`unsupported type: ${e}`);
    }
  }, ls = (e) => {
    switch (e) {
      case "verbose":
        return 0;
      case "info":
        return 1;
      case "warning":
        return 2;
      case "error":
        return 3;
      case "fatal":
        return 4;
      default:
        throw new Error(`unsupported logging level: ${e}`);
    }
  }, nl = (e) => e === "float32" || e === "float16" || e === "int32" || e === "int64" || e === "uint32" || e === "uint8" || e === "bool" || e === "uint4" || e === "int4", sl = (e) => e === "float32" || e === "float16" || e === "int32" || e === "int64" || e === "uint32" || e === "uint64" || e === "int8" || e === "uint8" || e === "bool" || e === "uint4" || e === "int4", Io = (e) => {
    switch (e) {
      case "none":
        return 0;
      case "cpu":
        return 1;
      case "cpu-pinned":
        return 2;
      case "texture":
        return 3;
      case "gpu-buffer":
        return 4;
      case "ml-tensor":
        return 5;
      default:
        throw new Error(`unsupported data location: ${e}`);
    }
  };
}), Gs, al = I(() => {
  "use strict";
  Ju(), Gs = async (e) => {
    if (typeof e == "string") {
      let t = await fetch(e);
      if (!t.ok) throw new Error(`failed to load external data file: ${e}`);
      let r = t.headers.get("Content-Length"), i = r ? parseInt(r, 10) : 0;
      if (i < 1073741824) return new Uint8Array(await t.arrayBuffer());
      {
        if (!t.body) throw new Error(`failed to load external data file: ${e}, no response body.`);
        let n = t.body.getReader(), s;
        try {
          s = new ArrayBuffer(i);
        } catch (o) {
          if (o instanceof RangeError) {
            let u = Math.ceil(i / 65536);
            s = new WebAssembly.Memory({ initial: u, maximum: u }).buffer;
          } else throw o;
        }
        let a = 0;
        for (; ; ) {
          let { done: o, value: u } = await n.read();
          if (o) break;
          let l = u.byteLength;
          new Uint8Array(s, a, l).set(u), a += l;
        }
        return new Uint8Array(s, 0, i);
      }
    } else return e instanceof Blob ? new Uint8Array(await e.arrayBuffer()) : e instanceof Uint8Array ? e : new Uint8Array(e);
  };
}), sc, ac, oc, uc, ol, lc, ee, lr = I(() => {
  "use strict";
  G(), sc = ["V", "I", "W", "E", "F"], ac = (e, t) => {
    console.log(`[${sc[e]},${(/* @__PURE__ */ new Date()).toISOString()}]${t}`);
  }, ol = (e, t) => {
    oc = e, uc = t;
  }, lc = (e, t) => {
    let r = ls(e), i = ls(oc);
    r >= i && ac(r, typeof t == "function" ? t() : t);
  }, ee = (...e) => {
    uc && lc(...e);
  };
}), dc, $i, T, ds, e2, t2, r2, Y = I(() => {
  "use strict";
  dc = class {
    static calcMatMulShape(e, t) {
      return e[1] !== t[0] ? void 0 : [e[0], t[1]];
    }
  }, $i = class {
    static calcShape(e, t, r = !1) {
      let i = e.length, n = t.length;
      if (i === 0) return t;
      if (n === 0) return e;
      let s = Math.max(e.length, t.length), a = new Array(s);
      if (r) {
        if (i < 2 || n < 2) return;
        let o = dc.calcMatMulShape([e[i - 2], e[i - 1]], [t[n - 2], t[n - 1]]);
        if (o === void 0) return;
        [a[s - 2], a[s - 1]] = o;
      }
      for (let o = r ? 3 : 1; o <= s; o++) {
        let u = i - o < 0 ? 1 : e[i - o], l = n - o < 0 ? 1 : t[n - o];
        if (u !== l && u > 1 && l > 1) return;
        let d = Math.max(u, l);
        if (u && l) a[s - o] = Math.max(u, l);
        else {
          if (d > 1) return;
          a[s - o] = 0;
        }
      }
      return a;
    }
    static isValidBroadcast(e, t) {
      let r = e.length, i = t.length;
      if (r > i) return !1;
      for (let n = 1; n <= r; n++) if (e[r - n] !== 1 && e[r - n] !== t[i - n]) return !1;
      return !0;
    }
  }, T = class jn {
    static size(t) {
      return jn.getSizeFromDimensionRange(t, 0, t.length);
    }
    static convertShape(t, r = 4) {
      let i = t.length;
      if (i === 0) return [];
      let n = new Array(i), s = i - 1;
      for (; s >= 0; ) {
        if (t[s] % r === 0) {
          n[s] = t[s] / r;
          break;
        }
        if (r % t[s] !== 0) throw new Error("cannot convert shape");
        n[s] = 1, r /= t[s], s--;
      }
      for (s--; s >= 0; s--) n[s] = t[s];
      return n;
    }
    static sizeFromDimension(t, r) {
      if (r < 0 || r > t.length) throw new Error(`invalid dimension of ${r} for sizeFromDimension as Tensor has ${t.length} dimensions.`);
      return jn.getSizeFromDimensionRange(t, r, t.length);
    }
    static sizeToDimension(t, r) {
      if (r < 0 || r > t.length) throw new Error(`invalid dimension of ${r} for sizeToDimension as Tensor has ${t.length} dimensions.`);
      return jn.getSizeFromDimensionRange(t, 0, r);
    }
    static getSizeFromDimensionRange(t, r, i) {
      let n = 1;
      for (let s = r; s < i; s++) {
        if (t[s] < 0) throw new Error("cannot get valid size from specified dimension range. Most likely the range contains negative values in them.");
        n *= Number(t[s]);
      }
      return n;
    }
    static computeStrides(t) {
      let r = t.length;
      if (r === 0) return [];
      if (r === 1) return [1];
      let i = new Array(r);
      i[r - 1] = 1, i[r - 2] = t[r - 1];
      for (let n = r - 3; n >= 0; --n) i[n] = i[n + 1] * t[n + 1];
      return i;
    }
    static normalizeAxis(t, r) {
      if (t < -r && t >= r) throw new Error("unsupported axis for this operation.");
      return t < 0 ? t + r : t;
    }
    static normalizeAxes(t, r) {
      return t.map((i) => this.normalizeAxis(i, r ?? t.length));
    }
    static sortBasedOnPerm(t, r) {
      return r ? r.map((i) => t[i]) : t.slice().reverse();
    }
    static padShape(t, r) {
      let i = t.length;
      return t.map((n, s) => n + r[s] + r[s + i]);
    }
    static areEqual(t, r) {
      return t.length !== r.length ? !1 : t.every((i, n) => i === r[n]);
    }
  }, ds = class fr {
    static adjustPoolAttributes(t, r, i, n, s, a) {
      if (!t && i.length !== r.length - 2) throw new Error("length of specified kernel shapes should be 2 less than length of input dimensions");
      if (t) for (let o = 0; o < r.length - 2; o++) o >= i.length ? i.push(r[o + 2]) : i[o] = r[o + 2];
      for (let o = 0; o < i.length; o++) if (o < n.length) {
        if (n[o] < 0) throw new Error("strides should be greater than or equal to 1");
      } else n.push(1);
      for (let o = 0; o < i.length; o++) if (o < s.length) {
        if (s[o] < 0) throw new Error("dilations should be greater than or equal to 1");
      } else s.push(1);
      for (let o = 0; o < i.length * 2; o++) if (o < a.length) {
        if (a[o] < 0) throw new Error("pad should be greater than or equal to 1");
      } else a.push(0);
      for (let o = 0; o < i.length; o++) {
        if (i[o] <= 0) throw new Error("kernel shapes need to be greater than 0");
        if (a[o] >= i[o] || a[o + i.length] >= i[o]) throw new Error("pads should be smaller than kernel");
      }
    }
    static adjustPadsBasedOnAutoPad(t, r, i, n, s, a, o) {
      if (o) {
        if (s.length !== 2 * (t.length - 2)) throw new Error("length of pads should be twice the length of data dimensions");
        if (r.length !== t.length - 2) throw new Error("length of strides should be the length of data dimensions");
        if (n.length !== t.length - 2) throw new Error("length of kernel shapes should be the length of data dimensions");
        for (let u = 0; u < t.length - 2; u++) fr.adjustPadAndReturnShape(t[u + (a ? 1 : 2)], r[u], i[u], n[u], s, u, u + t.length - 2, o);
      }
    }
    static computePoolOutputShape(t, r, i, n, s, a, o, u = 0) {
      if (r.length <= 0) throw new Error("input shape must be of size greater than 0");
      let l = [r[0], r[1]];
      return fr.computeShapeHelper(t, r, l, i, n, s, a, o, u), l;
    }
    static computeConvOutputShape(t, r, i, n, s, a, o) {
      if (t.length <= 0 || r.length <= 0) throw new Error("invalid input tensor dims or invalid filter tensor dims");
      let u = [t[0], r[0]];
      return fr.computeShapeHelper(!1, t, u, i, n, s, a, o), u;
    }
    static computeShapeHelper(t, r, i, n, s, a, o, u, l = 0) {
      if (t) for (let d = 0; d < r.length - 2; d++) i.push(1);
      else for (let d = 0; d < r.length - 2; d++) i.push(fr.adjustPadAndReturnShape(r[d + 2], n[d], s[d], a[d], o, d, d + r.length - 2, u, l));
    }
    static computeOutputSize(t, r, i, n, s) {
      let a = Math.floor(t / r) + 1;
      return s === 1 && (a = Math.ceil(t / r) + 1, (a - 1) * r >= i + n && (a -= 1)), a;
    }
    static adjustPadAndReturnShape(t, r, i, n, s, a, o, u, l = 0) {
      let d = i * (n - 1) + 1;
      if (u && u !== "NOTSET") switch (u) {
        case "VALID":
          return s[a] = 0, s[o] = 0, fr.computeOutputSize(t - d, r, t, 0, l);
        case "SAME_LOWER":
        case "SAME_UPPER":
          if (i !== 1) throw new Error("Dilation not supported for SAME_UPPER or SAME_LOWER");
          {
            let c = (Math.floor((t + r - 1) / r) - 1) * r + n - t;
            return s[a] = Math.floor(u === "SAME_LOWER" ? (c + 1) / 2 : c / 2), s[o] = c - s[a], fr.computeOutputSize(t + s[a] + s[o] - d, r, t, s[a], l);
          }
        default:
          throw new Error("Unsupported AutoPad type");
      }
      else return fr.computeOutputSize(t + s[a] + s[o] - d, r, t, s[a], l);
    }
  }, e2 = class {
    static getShapeOfGemmResult(e, t, r, i, n) {
      if (e.length !== 2 || r.length !== 2) throw new Error("shape need to be of size 2");
      let s, a, o;
      t ? (s = e[1], a = e[0]) : (s = e[0], a = e[1]);
      let u = -1;
      if (i ? (o = r[0], u = 1) : (o = r[1], u = 0), r[u] !== a) throw new Error("dimension mismatch");
      if (s <= 0 || o <= 0 || a <= 0) throw new Error("invalid shape specified");
      if (n && !$i.isValidBroadcast(n, [s, o])) throw new Error("gemm: invalid bias shape for broadcast");
      return [s, o, a];
    }
  }, t2 = -34028234663852886e22, r2 = 34028234663852886e22;
}), ul, i2 = I(() => {
  "use strict";
  G(), ul = (e, t) => new (Fs(t))(e);
}), wa, cc, ba, pc, va, hc, xa, Ta, ka, fc, n2, T_ = I(() => {
  "use strict";
  G(), lr(), wa = /* @__PURE__ */ new Map([["float32", 32], ["float16", 16], ["int32", 32], ["uint32", 32], ["int64", 64], ["uint64", 64], ["int8", 8], ["uint8", 8], ["int4", 4], ["uint4", 4]]), cc = (e, t) => {
    if (t === "int32") return e;
    let r = wa.get(t);
    if (!r) throw new Error(`WebNN backend does not support data type: ${t}`);
    let i = r / 8;
    if (e.byteLength % i !== 0) throw new Error(`Invalid Uint8Array length - must be a multiple of ${i}.`);
    let n = e.byteLength / i, s = new (Fs(t))(e.buffer, e.byteOffset, n);
    switch (t) {
      case "int64":
      case "uint64": {
        let a = new Int32Array(n);
        for (let o = 0; o < n; o++) {
          let u = s[o];
          if (u > 2147483647n || u < -2147483648n) throw new Error("Can not convert int64 data to int32 - value out of range.");
          a[o] = Number(u);
        }
        return new Uint8Array(a.buffer);
      }
      case "int8":
      case "uint8":
      case "uint32": {
        if (t === "uint32" && s.some((o) => o > 2147483647)) throw new Error("Can not convert uint32 data to int32 - value out of range.");
        let a = Int32Array.from(s, Number);
        return new Uint8Array(a.buffer);
      }
      default:
        throw new Error(`Unsupported data conversion from ${t} to 'int32'`);
    }
  }, ba = (e, t) => {
    if (t === "int32") return e;
    if (e.byteLength % 4 !== 0) throw new Error("Invalid Uint8Array length - must be a multiple of 4 (int32).");
    let r = e.byteLength / 4, i = new Int32Array(e.buffer, e.byteOffset, r);
    switch (t) {
      case "int64": {
        let n = BigInt64Array.from(i, BigInt);
        return new Uint8Array(n.buffer);
      }
      case "uint64": {
        if (i.some((s) => s < 0)) throw new Error("Can not convert int32 data to uin64 - negative value found.");
        let n = BigUint64Array.from(i, BigInt);
        return new Uint8Array(n.buffer);
      }
      case "int8": {
        if (i.some((s) => s < -128 || s > 127)) throw new Error("Can not convert int32 data to int8 - value out of range.");
        let n = Int8Array.from(i, Number);
        return new Uint8Array(n.buffer);
      }
      case "uint8": {
        if (i.some((n) => n < 0 || n > 255)) throw new Error("Can not convert int32 data to uint8 - value out of range.");
        return Uint8Array.from(i, Number);
      }
      case "uint32": {
        if (i.some((s) => s < 0)) throw new Error("Can not convert int32 data to uint32 - negative value found.");
        let n = Uint32Array.from(i, Number);
        return new Uint8Array(n.buffer);
      }
      default:
        throw new Error(`Unsupported data conversion from 'int32' to ${t}`);
    }
  }, pc = 1, va = () => pc++, hc = /* @__PURE__ */ new Map([["int8", "int32"], ["uint8", "int32"], ["uint32", "int32"], ["int64", "int32"]]), xa = (e, t) => {
    let r = wa.get(e);
    if (!r) throw new Error(`WebNN backend does not support data type: ${e}`);
    return t.length > 0 ? Math.ceil(t.reduce((i, n) => i * n) * r / 8) : 0;
  }, Ta = class {
    constructor(e) {
      this.isDataConverted = !1;
      let { sessionId: t, context: r, tensor: i, dataType: n, shape: s, fallbackDataType: a } = e;
      this.sessionId = t, this.mlContext = r, this.mlTensor = i, this.dataType = n, this.tensorShape = s, this.fallbackDataType = a;
    }
    get tensor() {
      return this.mlTensor;
    }
    get type() {
      return this.dataType;
    }
    get fallbackType() {
      return this.fallbackDataType;
    }
    get shape() {
      return this.tensorShape;
    }
    get byteLength() {
      return xa(this.dataType, this.tensorShape);
    }
    destroy() {
      ee("verbose", () => "[WebNN] TensorWrapper.destroy"), this.mlTensor.destroy();
    }
    write(e) {
      this.mlContext.writeTensor(this.mlTensor, e);
    }
    async read(e) {
      if (this.fallbackDataType) {
        let t = await this.mlContext.readTensor(this.mlTensor), r = ba(new Uint8Array(t), this.dataType);
        if (e) {
          (e instanceof ArrayBuffer ? new Uint8Array(e) : new Uint8Array(e.buffer, e.byteOffset, e.byteLength)).set(r);
          return;
        } else return new Uint8Array(r).buffer;
      } else return e ? this.mlContext.readTensor(this.mlTensor, e) : this.mlContext.readTensor(this.mlTensor);
    }
    canReuseTensor(e, t, r) {
      return this.mlContext === e && this.dataType === t && this.tensorShape.length === r.length && this.tensorShape.every((i, n) => i === r[n]);
    }
    setIsDataConverted(e) {
      this.isDataConverted = e;
    }
  }, ka = class {
    constructor(e, t) {
      this.tensorManager = e, this.wrapper = t;
    }
    get tensorWrapper() {
      return this.wrapper;
    }
    releaseTensor() {
      this.tensorWrapper && (this.tensorManager.releaseTensor(this.tensorWrapper), this.wrapper = void 0);
    }
    async ensureTensor(e, t, r, i) {
      let n = this.tensorManager.getMLContext(e), s = this.tensorManager.getMLOpSupportLimits(e), a;
      if (!s?.input.dataTypes.includes(t)) {
        if (a = hc.get(t), !a || !s?.input.dataTypes.includes(a)) throw new Error(`WebNN backend does not support data type: ${t}`);
        ee("verbose", () => `[WebNN] TensorIdTracker.ensureTensor: fallback dataType from ${t} to ${a}`);
      }
      if (this.wrapper) {
        if (this.wrapper.canReuseTensor(n, t, r)) return this.wrapper.tensor;
        if (i) {
          if (this.wrapper.byteLength !== xa(t, r)) throw new Error("Unable to copy data to tensor with different size.");
          this.activeUpload = new Uint8Array(await this.wrapper.read());
        }
        this.tensorManager.releaseTensor(this.wrapper);
      }
      let o = typeof MLTensorUsage > "u" ? void 0 : MLTensorUsage.READ | MLTensorUsage.WRITE;
      return this.wrapper = await this.tensorManager.getCachedTensor(e, t, r, o, !0, !0, a), i && this.activeUpload && (this.wrapper.write(this.activeUpload), this.activeUpload = void 0), this.wrapper.tensor;
    }
    upload(e) {
      let t = e;
      if (this.wrapper) {
        if (this.wrapper.fallbackType) if (this.wrapper.fallbackType === "int32") t = cc(e, this.wrapper.type), this.wrapper.setIsDataConverted(!0);
        else throw new Error(`Unsupported fallback data type: ${this.wrapper.fallbackType}`);
        if (e.byteLength === this.wrapper.byteLength) {
          this.wrapper.write(t);
          return;
        } else ee("verbose", () => "Data size does not match tensor size. Releasing tensor."), this.releaseTensor();
      }
      this.activeUpload ? this.activeUpload.set(t) : this.activeUpload = new Uint8Array(t);
    }
    async download(e) {
      if (this.activeUpload) {
        let t = this.wrapper?.isDataConverted ? ba(this.activeUpload, this.wrapper?.type) : this.activeUpload;
        if (e) {
          e instanceof ArrayBuffer ? new Uint8Array(e).set(t) : new Uint8Array(e.buffer, e.byteOffset, e.byteLength).set(t);
          return;
        } else return t.buffer;
      }
      if (!this.wrapper) throw new Error("Tensor has not been created.");
      return e ? this.wrapper.read(e) : this.wrapper.read();
    }
  }, fc = class {
    constructor(e) {
      this.backend = e, this.tensorTrackersById = /* @__PURE__ */ new Map(), this.freeTensors = [], this.externalTensors = /* @__PURE__ */ new Set();
    }
    getMLContext(e) {
      let t = this.backend.getMLContext(e);
      if (!t) throw new Error("MLContext not found for session.");
      return t;
    }
    getMLOpSupportLimits(e) {
      return this.backend.getMLOpSupportLimits(e);
    }
    reserveTensorId() {
      let e = va();
      return this.tensorTrackersById.set(e, new ka(this)), e;
    }
    releaseTensorId(e) {
      let t = this.tensorTrackersById.get(e);
      t && (this.tensorTrackersById.delete(e), t.tensorWrapper && this.releaseTensor(t.tensorWrapper));
    }
    async ensureTensor(e, t, r, i, n) {
      ee("verbose", () => `[WebNN] TensorManager.ensureTensor {tensorId: ${t}, dataType: ${r}, shape: ${i}, copyOld: ${n}}`);
      let s = this.tensorTrackersById.get(t);
      if (!s) throw new Error("Tensor not found.");
      return s.ensureTensor(e, r, i, n);
    }
    upload(e, t) {
      let r = this.tensorTrackersById.get(e);
      if (!r) throw new Error("Tensor not found.");
      r.upload(t);
    }
    async download(e, t) {
      ee("verbose", () => `[WebNN] TensorManager.download {tensorId: ${e}, dstBuffer: ${t?.byteLength}}`);
      let r = this.tensorTrackersById.get(e);
      if (!r) throw new Error("Tensor not found.");
      return r.download(t);
    }
    releaseTensorsForSession(e) {
      for (let t of this.freeTensors) t.sessionId === e && t.destroy();
      this.freeTensors = this.freeTensors.filter((t) => t.sessionId !== e);
    }
    registerTensor(e, t, r, i) {
      let n = this.getMLContext(e), s = va(), a = new Ta({ sessionId: e, context: n, tensor: t, dataType: r, shape: i });
      return this.tensorTrackersById.set(s, new ka(this, a)), this.externalTensors.add(a), s;
    }
    async getCachedTensor(e, t, r, i, n, s, a) {
      let o = this.getMLContext(e);
      for (let [l, d] of this.freeTensors.entries()) if (d.canReuseTensor(o, t, r)) {
        ee("verbose", () => `[WebNN] Reusing tensor {dataType: ${t}, ${a ? `fallbackDataType: ${a},` : ""} shape: ${r}`);
        let c = this.freeTensors.splice(l, 1)[0];
        return c.sessionId = e, c;
      }
      ee("verbose", () => `[WebNN] MLContext.createTensor {dataType: ${t}, ${a ? `fallbackDataType: ${a},` : ""} shape: ${r}}`);
      let u = await o.createTensor({ dataType: a ?? t, shape: r, dimensions: r, usage: i, writable: n, readable: s });
      return new Ta({ sessionId: e, context: o, tensor: u, dataType: t, shape: r, fallbackDataType: a });
    }
    releaseTensor(e) {
      this.externalTensors.has(e) && this.externalTensors.delete(e), this.freeTensors.push(e);
    }
  }, n2 = (...e) => new fc(...e);
}), Ni, mc, s2, k_ = I(() => {
  "use strict";
  G(), Jr(), i2(), T_(), lr(), Ni = /* @__PURE__ */ new Map([[1, "float32"], [10, "float16"], [6, "int32"], [12, "uint32"], [7, "int64"], [13, "uint64"], [22, "int4"], [21, "uint4"], [3, "int8"], [2, "uint8"], [9, "uint8"]]), mc = (e, t) => {
    if (e === t) return !0;
    if (e === void 0 || t === void 0) return !1;
    let r = Object.keys(e).sort(), i = Object.keys(t).sort();
    return r.length === i.length && r.every((n, s) => n === i[s] && e[n] === t[n]);
  }, s2 = class {
    constructor(e) {
      this.tensorManager = n2(this), this.mlContextBySessionId = /* @__PURE__ */ new Map(), this.sessionIdsByMLContext = /* @__PURE__ */ new Map(), this.mlContextCache = [], this.sessionGraphInputs = /* @__PURE__ */ new Map(), this.sessionGraphOutputs = /* @__PURE__ */ new Map(), this.temporaryGraphInputs = [], this.temporaryGraphOutputs = [], this.temporarySessionTensorIds = /* @__PURE__ */ new Map(), this.mlOpSupportLimitsBySessionId = /* @__PURE__ */ new Map(), ol(e.logLevel, !!e.debug);
    }
    get currentSessionId() {
      if (this.activeSessionId === void 0) throw new Error("No active session");
      return this.activeSessionId;
    }
    onRunStart(e) {
      ee("verbose", () => `[WebNN] onRunStart {sessionId: ${e}}`), this.activeSessionId = e;
    }
    onRunEnd(e) {
      ee("verbose", () => `[WebNN] onRunEnd {sessionId: ${e}}`);
      let t = this.temporarySessionTensorIds.get(e);
      if (t) {
        for (let r of t) ee("verbose", () => `[WebNN] releasing temporary tensor {tensorId: ${r}}`), this.tensorManager.releaseTensorId(r);
        this.temporarySessionTensorIds.delete(e), this.activeSessionId = void 0;
      }
    }
    async createMLContext(e) {
      if (e instanceof GPUDevice) {
        let r = this.mlContextCache.findIndex((i) => i.gpuDevice === e);
        if (r !== -1) return this.mlContextCache[r].mlContext;
        {
          let i = await navigator.ml.createContext(e);
          return this.mlContextCache.push({ gpuDevice: e, mlContext: i }), i;
        }
      } else if (e === void 0) {
        let r = this.mlContextCache.findIndex((i) => i.options === void 0 && i.gpuDevice === void 0);
        if (r !== -1) return this.mlContextCache[r].mlContext;
        {
          let i = await navigator.ml.createContext();
          return this.mlContextCache.push({ mlContext: i }), i;
        }
      }
      let t = this.mlContextCache.findIndex((r) => mc(r.options, e));
      if (t !== -1) return this.mlContextCache[t].mlContext;
      {
        let r = await navigator.ml.createContext(e);
        return this.mlContextCache.push({ options: e, mlContext: r }), r;
      }
    }
    registerMLContext(e, t) {
      this.mlContextBySessionId.set(e, t);
      let r = this.sessionIdsByMLContext.get(t);
      r || (r = /* @__PURE__ */ new Set(), this.sessionIdsByMLContext.set(t, r)), r.add(e), this.mlOpSupportLimitsBySessionId.has(e) || this.mlOpSupportLimitsBySessionId.set(e, t.opSupportLimits()), this.temporaryGraphInputs.length > 0 && (this.sessionGraphInputs.set(e, this.temporaryGraphInputs), this.temporaryGraphInputs = []), this.temporaryGraphOutputs.length > 0 && (this.sessionGraphOutputs.set(e, this.temporaryGraphOutputs), this.temporaryGraphOutputs = []);
    }
    onReleaseSession(e) {
      this.sessionGraphInputs.delete(e), this.sessionGraphOutputs.delete(e);
      let t = this.mlContextBySessionId.get(e);
      if (!t) return;
      this.tensorManager.releaseTensorsForSession(e), this.mlContextBySessionId.delete(e), this.mlOpSupportLimitsBySessionId.delete(e);
      let r = this.sessionIdsByMLContext.get(t);
      if (r.delete(e), r.size === 0) {
        this.sessionIdsByMLContext.delete(t);
        let i = this.mlContextCache.findIndex((n) => n.mlContext === t);
        i !== -1 && this.mlContextCache.splice(i, 1);
      }
    }
    getMLContext(e) {
      return this.mlContextBySessionId.get(e);
    }
    getMLOpSupportLimits(e) {
      return this.mlOpSupportLimitsBySessionId.get(e);
    }
    reserveTensorId() {
      return this.tensorManager.reserveTensorId();
    }
    releaseTensorId(e) {
      ee("verbose", () => `[WebNN] releaseTensorId {tensorId: ${e}}`), this.tensorManager.releaseTensorId(e);
    }
    async ensureTensor(e, t, r, i, n) {
      let s = Ni.get(r);
      if (!s) throw new Error(`Unsupported ONNX data type: ${r}`);
      return this.tensorManager.ensureTensor(e ?? this.currentSessionId, t, s, i, n);
    }
    async createTemporaryTensor(e, t, r) {
      ee("verbose", () => `[WebNN] createTemporaryTensor {onnxDataType: ${t}, shape: ${r}}`);
      let i = Ni.get(t);
      if (!i) throw new Error(`Unsupported ONNX data type: ${t}`);
      let n = this.tensorManager.reserveTensorId();
      await this.tensorManager.ensureTensor(e, n, i, r, !1);
      let s = this.temporarySessionTensorIds.get(e);
      return s ? s.push(n) : this.temporarySessionTensorIds.set(e, [n]), n;
    }
    uploadTensor(e, t) {
      if (!le().shouldTransferToMLTensor) throw new Error("Trying to upload to a MLTensor while shouldTransferToMLTensor is false");
      ee("verbose", () => `[WebNN] uploadTensor {tensorId: ${e}, data: ${t.byteLength}}`), this.tensorManager.upload(e, t);
    }
    async downloadTensor(e, t) {
      return this.tensorManager.download(e, t);
    }
    createMLTensorDownloader(e, t) {
      return async () => {
        let r = await this.tensorManager.download(e);
        return ul(r, t);
      };
    }
    registerMLTensor(e, t, r, i) {
      let n = Ni.get(r);
      if (!n) throw new Error(`Unsupported ONNX data type: ${r}`);
      let s = this.tensorManager.registerTensor(e, t, n, i);
      return ee("verbose", () => `[WebNN] registerMLTensor {tensor: ${t}, dataType: ${n}, dimensions: ${i}} -> {tensorId: ${s}}`), s;
    }
    registerGraphInput(e) {
      this.temporaryGraphInputs.push(e);
    }
    registerGraphOutput(e) {
      this.temporaryGraphOutputs.push(e);
    }
    isGraphInput(e, t) {
      let r = this.sessionGraphInputs.get(e);
      return r ? r.includes(t) : !1;
    }
    isGraphOutput(e, t) {
      let r = this.sessionGraphOutputs.get(e);
      return r ? r.includes(t) : !1;
    }
    isGraphInputOutputTypeSupported(e, t, r = !0) {
      let i = Ni.get(Fr(t)), n = this.mlOpSupportLimitsBySessionId.get(e);
      return typeof i > "u" ? !1 : r ? !!n?.input.dataTypes.includes(i) : !!n?.output.dataTypes.includes(i);
    }
    flush() {
    }
  };
}), ll = I(() => {
  "use strict";
}), Ea, In, An, gc, yc, Sa, Ao, _c, a2, E_ = I(() => {
  "use strict";
  lr(), ll(), Ea = /* @__PURE__ */ new Map([[64, 250], [128, 200], [256, 200], [512, 200], [2048, 230], [4096, 200], [8192, 50], [16384, 50], [32768, 50], [65536, 50], [131072, 50], [262144, 50], [524288, 50], [1048576, 50], [2097152, 30], [4194304, 20], [8388608, 10], [12582912, 10], [16777216, 10], [26214400, 15], [33554432, 22], [44236800, 2], [58982400, 6], [67108864, 6], [134217728, 6], [167772160, 6]]), In = [], An = (e) => Math.ceil(Number(e) / 16) * 16, gc = (e) => {
    for (let t = 0; t < In.length; t++) {
      let r = In[t];
      if (e <= r) return r;
    }
    return Math.ceil(e / 16) * 16;
  }, yc = 1, Sa = () => yc++, Ao = async (e, t, r, i) => {
    let n = An(r), s = e.device.createBuffer({ size: n, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    try {
      let a = e.getCommandEncoder();
      e.endComputePass(), a.copyBufferToBuffer(t, 0, s, 0, n), e.flush(), await s.mapAsync(GPUMapMode.READ);
      let o = s.getMappedRange();
      if (i) {
        let u = i();
        return u.set(new Uint8Array(o, 0, r)), u;
      } else return new Uint8Array(o.slice(0, r));
    } finally {
      s.destroy();
    }
  }, _c = class {
    constructor(e) {
      this.backend = e, this.storageCache = /* @__PURE__ */ new Map(), this.freeBuffers = /* @__PURE__ */ new Map(), this.freeUniformBuffers = /* @__PURE__ */ new Map(), this.buffersPending = [], this.capturedPendingBuffers = /* @__PURE__ */ new Map();
      for (let [t] of Ea) In.push(t), this.freeBuffers.set(t, []), this.freeUniformBuffers.set(t, []);
      this.sessionCount = 0;
    }
    upload(e, t) {
      let r = t.buffer, i = t.byteOffset, n = t.byteLength, s = An(n), a = this.storageCache.get(e);
      if (!a) throw new Error("gpu data for uploading does not exist");
      if (Number(a.originalSize) !== n) throw new Error(`inconsistent data size. gpu data size=${a.originalSize}, data size=${n}`);
      if (s === n && i % 4 === 0) this.backend.device.queue.writeBuffer(a.gpuData.buffer, 0, r, i, n);
      else {
        let o = new Uint8Array(s);
        o.set(t), this.backend.device.queue.writeBuffer(a.gpuData.buffer, 0, o, 0, s);
      }
      ee("verbose", () => `[WebGPU] GpuDataManager.upload(id=${e})`);
    }
    memcpy(e, t) {
      let r = this.storageCache.get(e);
      if (!r) throw new Error("source gpu data for memcpy does not exist");
      let i = this.storageCache.get(t);
      if (!i) throw new Error("destination gpu data for memcpy does not exist");
      if (r.originalSize !== i.originalSize) throw new Error("inconsistent source and destination gpu data size");
      let n = An(r.originalSize), s = this.backend.getCommandEncoder();
      this.backend.endComputePass(), s.copyBufferToBuffer(r.gpuData.buffer, 0, i.gpuData.buffer, 0, n);
    }
    registerExternalBuffer(e, t, r) {
      let i;
      if (r) {
        if (i = r[0], e === r[1]) return ee("verbose", () => `[WebGPU] GpuDataManager.registerExternalBuffer(size=${t}) => id=${i}, buffer is the same, skip.`), i;
        if (this.backend.capturedCommandList.has(this.backend.currentSessionId)) throw new Error(`Registering a different external buffer under graph capture mode is not supported yet.
             Please use the previous external buffer!`);
      } else i = Sa();
      return this.storageCache.set(i, { gpuData: { id: i, type: 0, buffer: e }, originalSize: t }), ee("verbose", () => `[WebGPU] GpuDataManager.registerExternalBuffer(size=${t}) => id=${i}, registered.`), i;
    }
    unregisterExternalBuffer(e) {
      e !== void 0 && (this.storageCache.delete(e), ee("verbose", () => `[WebGPU] GpuDataManager.unregisterExternalBuffer() => id=${e}`));
    }
    create(e, t = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST) {
      let r = gc(e), i, n = (t & GPUBufferUsage.STORAGE) === GPUBufferUsage.STORAGE, s = (t & GPUBufferUsage.UNIFORM) === GPUBufferUsage.UNIFORM;
      if (n || s) {
        let o = (n ? this.freeBuffers : this.freeUniformBuffers).get(r);
        o ? o.length > 0 ? i = o.pop() : i = this.backend.device.createBuffer({ size: r, usage: t }) : i = this.backend.device.createBuffer({ size: r, usage: t });
      } else i = this.backend.device.createBuffer({ size: r, usage: t });
      let a = { id: Sa(), type: 0, buffer: i };
      return this.storageCache.set(a.id, { gpuData: a, originalSize: Number(e) }), ee("verbose", () => `[WebGPU] GpuDataManager.create(size=${e}) => id=${a.id}`), a;
    }
    get(e) {
      return this.storageCache.get(e)?.gpuData;
    }
    release(e) {
      let t = typeof e == "bigint" ? Number(e) : e, r = this.storageCache.get(t);
      if (!r) {
        if (this.storageCache.size === 0) return 0;
        throw new Error("releasing data does not exist");
      }
      return ee("verbose", () => `[WebGPU] GpuDataManager.release(id=${t}), gpuDataId=${r.gpuData.id}`), this.storageCache.delete(t), this.buffersPending.push(r.gpuData.buffer), r.originalSize;
    }
    async download(e, t) {
      let r = this.storageCache.get(Number(e));
      if (!r) throw new Error("data does not exist");
      await Ao(this.backend, r.gpuData.buffer, r.originalSize, t);
    }
    refreshPendingBuffers() {
      if (this.buffersPending.length !== 0) if (this.backend.sessionStatus === "default") {
        for (let e of this.buffersPending) {
          let t = Ea.get(e.size);
          if ((e.usage & GPUBufferUsage.STORAGE) === GPUBufferUsage.STORAGE) {
            let r = this.freeBuffers.get(e.size) || [];
            t === void 0 || r.length >= t ? e.destroy() : r.push(e);
          } else if ((e.usage & GPUBufferUsage.UNIFORM) === GPUBufferUsage.UNIFORM) {
            let r = this.freeUniformBuffers.get(e.size) || [];
            t === void 0 || r.length >= t ? e.destroy() : r.push(e);
          } else e.destroy();
        }
        this.buffersPending = [];
      } else {
        let e = this.capturedPendingBuffers.get(this.backend.currentSessionId);
        e || (e = [], this.capturedPendingBuffers.set(this.backend.currentSessionId, e));
        for (let t of this.buffersPending) e.push(t);
        this.buffersPending = [];
      }
    }
    dispose() {
      this.freeBuffers.forEach((e) => {
        e.forEach((t) => {
          t.destroy();
        });
      }), this.freeUniformBuffers.forEach((e) => {
        e.forEach((t) => {
          t.destroy();
        });
      }), this.storageCache.forEach((e) => {
        e.gpuData.buffer.destroy();
      }), this.capturedPendingBuffers.forEach((e) => {
        e.forEach((t) => {
          t.destroy();
        });
      }), this.storageCache = /* @__PURE__ */ new Map(), this.freeBuffers = /* @__PURE__ */ new Map(), this.freeUniformBuffers = /* @__PURE__ */ new Map(), this.capturedPendingBuffers = /* @__PURE__ */ new Map();
    }
    onCreateSession() {
      this.sessionCount += 1;
    }
    onReleaseSession(e) {
      let t = this.capturedPendingBuffers.get(e);
      t && (t.forEach((r) => {
        r.destroy();
      }), this.capturedPendingBuffers.delete(e)), this.sessionCount -= 1, this.sessionCount === 0 && (ee("warning", () => "[WebGPU] Clearing webgpu buffer cache"), this.storageCache.forEach((r) => {
        r.gpuData.buffer.destroy();
      }), this.storageCache = /* @__PURE__ */ new Map());
    }
  }, a2 = (...e) => new _c(...e);
}), $c, se, be = I(() => {
  "use strict";
  $c = class {
    constructor(e) {
      Object.assign(this, e);
    }
    get cacheKey() {
      return this.key || (this.key = Object.getOwnPropertyNames(this).sort().map((e) => `${this[e]}`).join(";")), this.key;
    }
  }, se = (e) => new $c(e);
}), wi, Cn, Ue, De, P, $e, Co, ai, Sr, L, Fi, E, O, o2, dl, wc, u2, Q = I(() => {
  "use strict";
  G(), Y(), wi = 64, Cn = (e, t) => {
    if (t === 3) throw new Error("vec3 has same alignment as vec4, use vec4 instead");
    switch (Number(e)) {
      case 10:
        return t > 1 ? `vec${t}<f16>` : "f16";
      case 1:
        return t > 1 ? `vec${t}<f32>` : "f32";
      case 6:
        return t > 1 ? `vec${t}<i32>` : "i32";
      case 12:
        return t > 1 ? `vec${t}<u32>` : "u32";
      case 7:
        if (t > 1) throw new Error("currently not supported vecX of uint64 yet");
        return ["vec2<u32>", "i32"];
      case 13:
        if (t > 1) throw new Error("currently not supported vecX of uint64 yet");
        return ["vec2<u32>", "u32"];
      case 9:
        if (t !== 4) throw new Error("bool must be vec4");
        return ["u32", "vec4<bool>"];
      case 22:
        return "i32";
      case 21:
        return "u32";
      default:
        throw new Error(`Unknown data type: ${e}`);
    }
  }, Ue = (e, t = 1) => {
    let r = Cn(e, t);
    return typeof r == "string" ? r : r[0];
  }, De = (e, t = 1) => {
    let r = Cn(e, t);
    return typeof r == "string" ? r : r[1];
  }, P = (...e) => {
    let t = [];
    return e.forEach((r) => {
      r.length !== 0 && t.push({ type: 12, data: r }, { type: 12, data: T.computeStrides(r) });
    }), t;
  }, $e = (e) => e % 4 === 0 ? 4 : e % 2 === 0 ? 2 : 1, Co = (e = "f32", t, r = "0") => !t || t === 1 ? `${e}(${r})` : `vec${t}<${e}>(${r})`, ai = (e, t, r) => e === "f32" ? r : t === 1 ? `f32(${r})` : `vec${t}<f32>(${r})`, Sr = (e, t) => t === 4 ? `(${e}.x + ${e}.y + ${e}.z + ${e}.w)` : t === 2 ? `(${e}.x + ${e}.y)` : t === 3 ? `(${e}.x + ${e}.y + ${e}.z)` : e, L = (e, t, r, i) => e.startsWith("uniforms.") && r > 4 ? typeof t == "string" ? i === "f16" ? `${e}[(${t}) / 8][(${t}) % 8 / 4][(${t}) % 8 % 4]` : `${e}[(${t}) / 4][(${t}) % 4]` : i === "f16" ? `${e}[${Math.floor(t / 8)}][${Math.floor(t % 8 / 4)}][${t % 8 % 4}]` : `${e}[${Math.floor(t / 4)}][${t % 4}]` : r > 1 ? `${e}[${t}]` : e, Fi = (e, t, r, i, n) => {
    let s = typeof r == "number", a = s ? r : r.length, o = [...new Array(a).keys()], u = a < 2 ? "u32" : a <= 4 ? `vec${a}<u32>` : `array<u32, ${a}>`, l = Cn(t, n), d = typeof l == "string" ? l : l[1], c = typeof l == "string" ? l : l[0], p = { indices: u, value: d, storage: c, tensor: t }, h = (A) => typeof A == "string" ? A : `${A}u`, f = { offsetToIndices: !1, indicesToOffset: !1, broadcastedIndicesToOffset: !1, set: !1, setByIndices: !1, get: !1, getByIndices: !1 }, y = s ? "uniforms." : "", _ = `${y}${e}_shape`, g = `${y}${e}_strides`, m = "";
    for (let A = 0; A < a - 1; A++) m += `
    let dim${A} = current / ${L(g, A, a)};
    let rest${A} = current % ${L(g, A, a)};
    indices[${A}] = dim${A};
    current = rest${A};
    `;
    m += `indices[${a - 1}] = current;`;
    let $ = a < 2 ? "" : `
  fn o2i_${e}(offset: u32) -> ${p.indices} {
    var indices: ${p.indices};
    var current = offset;
    ${m}
    return indices;
  }`, w = (A) => (f.offsetToIndices = !0, a < 2 ? A : `o2i_${e}(${A})`), b = [];
    if (a >= 2) for (let A = a - 1; A >= 0; A--) b.push(`${L(g, A, a)} * (indices[${A}])`);
    let v = a < 2 ? "" : `
  fn i2o_${e}(indices: ${p.indices}) -> u32 {
    return ${b.join("+")};
  }`, x = (A) => (f.indicesToOffset = !0, a < 2 ? A : `i2o_${e}(${A})`), k = (...A) => a === 0 ? "0u" : `${p.indices}(${A.map(h).join(",")})`, S = (A, M) => a < 2 ? `${A}` : `${L(A, M, a)}`, z = (A, M, R) => a < 2 ? `${A}=${R};` : `${L(A, M, a)}=${R};`, V = {}, q = (A, M) => {
      f.broadcastedIndicesToOffset = !0;
      let R = `${M.name}broadcastedIndicesTo${e}Offset`;
      if (R in V) return `${R}(${A})`;
      let B = [];
      for (let ze = a - 1; ze >= 0; ze--) {
        let dr = M.indicesGet("outputIndices", ze + M.rank - a);
        B.push(`${S(g, ze)} * (${dr} % ${S(_, ze)})`);
      }
      return V[R] = `fn ${R}(outputIndices: ${M.type.indices}) -> u32 {
             return ${B.length > 0 ? B.join("+") : "0u"};
           }`, `${R}(${A})`;
    }, H = (A, M) => (() => {
      if (p.storage === p.value) return `${e}[${A}]=${M};`;
      if (p.storage === "vec2<u32>" && p.value === "i32") return `${e}[${A}]=vec2<u32>(u32(${M}), select(0u, 0xFFFFFFFFu, ${M} < 0));`;
      if (p.storage === "vec2<u32>" && p.value === "u32") return `${e}[${A}]=vec2<u32>(u32(${M}), 0u);`;
      if (p.storage === "u32" && p.value === "vec4<bool>") return `${e}[${A}]=dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(${M}));`;
      throw new Error(`not supported combination of storage type ${p.storage} and value type ${p.value} yet`);
    })(), K = (A) => (() => {
      if (p.storage === p.value) return `${e}[${A}]`;
      if (p.storage === "vec2<u32>" && p.value === "i32") return `i32(${e}[${A}].x)`;
      if (p.storage === "vec2<u32>" && p.value === "u32") return `u32(${e}[${A}].x)`;
      if (p.storage === "u32" && p.value === "vec4<bool>") return `vec4<bool>(bool(${e}[${A}] & 0xFFu), bool(${e}[${A}] & 0xFF00u), bool(${e}[${A}] & 0xFF0000u), bool(${e}[${A}] & 0xFF000000u))`;
      throw new Error(`not supported combination of storage type ${p.storage} and value type ${p.value} yet`);
    })(), X = a < 2 ? "" : `
  fn get_${e}ByIndices(indices: ${p.indices}) -> ${d} {
    return ${K(`i2o_${e}(indices)`)};
  }`, j = a < 2 ? "" : (() => {
      let A = o.map((R) => `d${R}: u32`).join(", "), M = o.map((R) => `d${R}`).join(", ");
      return `
  fn get_${e}(${A}) -> ${d} {
    return get_${e}ByIndices(${k(M)});
  }`;
    })(), C = (...A) => {
      if (A.length !== a) throw new Error(`indices length must be ${a}`);
      let M = A.map(h).join(",");
      return a === 0 ? K("0u") : a === 1 ? K(M[0]) : (f.get = !0, f.getByIndices = !0, f.indicesToOffset = !0, `get_${e}(${M})`);
    }, ue = (A) => a < 2 ? K(A) : (f.getByIndices = !0, f.indicesToOffset = !0, `get_${e}ByIndices(${A})`), J = a < 2 ? "" : `
  fn set_${e}ByIndices(indices: ${p.indices}, value: ${d}) {
    ${H(`i2o_${e}(indices)`, "value")}
  }`, Z = a < 2 ? "" : (() => {
      let A = o.map((R) => `d${R}: u32`).join(", "), M = o.map((R) => `d${R}`).join(", ");
      return `
  fn set_${e}(${A}, value: ${d}) {
    set_${e}ByIndices(${k(M)}, value);
  }`;
    })();
    return { impl: () => {
      let A = [], M = !1;
      return f.offsetToIndices && (A.push($), M = !0), f.indicesToOffset && (A.push(v), M = !0), f.broadcastedIndicesToOffset && (Object.values(V).forEach((R) => A.push(R)), M = !0), f.set && (A.push(Z), M = !0), f.setByIndices && (A.push(J), M = !0), f.get && (A.push(j), M = !0), f.getByIndices && (A.push(X), M = !0), !s && M && A.unshift(`const ${_} = ${p.indices}(${r.join(",")});`, `const ${g} = ${p.indices}(${T.computeStrides(r).join(",")});`), A.join(`
`);
    }, type: p, offsetToIndices: w, indicesToOffset: x, broadcastedIndicesToOffset: q, indices: k, indicesGet: S, indicesSet: z, set: (...A) => {
      if (A.length !== a + 1) throw new Error(`indices length must be ${a}`);
      let M = A[a];
      if (typeof M != "string") throw new Error("value must be string");
      let R = A.slice(0, a).map(h).join(",");
      return a === 0 ? H("0u", M) : a === 1 ? H(R[0], M) : (f.set = !0, f.setByIndices = !0, f.indicesToOffset = !0, `set_${e}(${R}, ${M})`);
    }, setByOffset: H, setByIndices: (A, M) => a < 2 ? H(A, M) : (f.setByIndices = !0, f.indicesToOffset = !0, `set_${e}ByIndices(${A}, ${M});`), get: C, getByOffset: K, getByIndices: ue, usage: i, name: e, strides: g, shape: _, rank: a };
  }, E = (e, t, r, i = 1) => Fi(e, t, r, "input", i), O = (e, t, r, i = 1) => Fi(e, t, r, "output", i), o2 = (e, t, r) => Fi(e, t, r, "atomicOutput", 1), dl = (e, t, r, i = 1) => Fi(e, t, r, "internal", i), wc = class {
    constructor(e, t) {
      this.normalizedDispatchGroup = e, this.limits = t, this.internalVariables = [], this.variables = [], this.uniforms = [], this.variableIndex = 0;
    }
    guardAgainstOutOfBoundsWorkgroupSizes(e) {
      return `if (global_idx >= ${typeof e == "number" ? `${e}u` : e}) { return; }`;
    }
    mainStart(e = wi) {
      let t = typeof e == "number" ? e : e[0], r = typeof e == "number" ? 1 : e[1], i = typeof e == "number" ? 1 : e[2];
      if (t > this.limits.maxComputeWorkgroupSizeX || r > this.limits.maxComputeWorkgroupSizeY || i > this.limits.maxComputeWorkgroupSizeZ) throw new Error(`workgroup size [${t}, ${r}, ${i}] exceeds the maximum workgroup size [${this.limits.maxComputeWorkgroupSizeX}, ${this.limits.maxComputeWorkgroupSizeY}, ${this.limits.maxComputeWorkgroupSizeZ}].`);
      if (t * r * i > this.limits.maxComputeInvocationsPerWorkgroup) throw new Error(`workgroup size [${t}, ${r}, ${i}] exceeds the maximum workgroup invocations ${this.limits.maxComputeInvocationsPerWorkgroup}.`);
      let n = this.normalizedDispatchGroup[1] === 1 && this.normalizedDispatchGroup[2] === 1, s = n ? `@builtin(global_invocation_id) global_id : vec3<u32>,
    @builtin(workgroup_id) workgroup_id : vec3<u32>,
    @builtin(local_invocation_index) local_idx : u32,
    @builtin(local_invocation_id) local_id : vec3<u32>` : `@builtin(global_invocation_id) global_id : vec3<u32>,
                                             @builtin(local_invocation_id) local_id : vec3<u32>,
    @builtin(local_invocation_index) local_idx : u32,
    @builtin(workgroup_id) workgroup_id : vec3<u32>,
    @builtin(num_workgroups) num_workgroups : vec3<u32>`, a = n ? `let global_idx = global_id.x;
         let workgroup_index = workgroup_id.x;` : `let workgroup_index = workgroup_id.z * num_workgroups[0] * num_workgroups[1] +
             workgroup_id.y * num_workgroups[0] + workgroup_id.x;
         let global_idx = workgroup_index * ${t * r * i}u + local_idx;`;
      return `@compute @workgroup_size(${t}, ${r}, ${i})
  fn main(${s}) {
    ${a}
  `;
    }
    appendVariableUniforms(e) {
      e.rank !== 0 && (e.shape.startsWith("uniforms.") && this.uniforms.push({ name: e.shape.replace("uniforms.", ""), type: "u32", length: e.rank }), e.strides.startsWith("uniforms.") && this.uniforms.push({ name: e.strides.replace("uniforms.", ""), type: "u32", length: e.rank }));
    }
    declareVariable(e, t) {
      if (e.usage === "internal") throw new Error("cannot use internal variable with declareVariable(). use registerInternalVariables() instead.");
      this.variables.push(e), this.appendVariableUniforms(e);
      let r = e.usage === "input" ? "read" : "read_write", i = e.usage === "atomicOutput" ? "atomic<i32>" : e.type.storage;
      return `@group(0) @binding(${t}) var<storage, ${r}> ${e.name}: array<${i}>;`;
    }
    declareVariables(...e) {
      return e.map((t) => this.declareVariable(t, this.variableIndex++)).join(`
`);
    }
    registerInternalVariable(e) {
      if (e.usage !== "internal") throw new Error("cannot use input or output variable with registerInternalVariable(). use declareVariables() instead.");
      this.internalVariables.push(e), this.appendVariableUniforms(e);
    }
    registerInternalVariables(...e) {
      return e.forEach((t) => this.registerInternalVariable(t)), this;
    }
    registerUniform(e, t, r = 1) {
      return this.uniforms.push({ name: e, type: t, length: r }), this;
    }
    registerUniforms(e) {
      return this.uniforms = this.uniforms.concat(e), this;
    }
    uniformDeclaration() {
      if (this.uniforms.length === 0) return "";
      let e = [];
      for (let { name: t, type: r, length: i } of this.uniforms) if (i && i > 4) r === "f16" ? e.push(`@align(16) ${t}:array<mat2x4<${r}>, ${Math.ceil(i / 8)}>`) : e.push(`${t}:array<vec4<${r}>, ${Math.ceil(i / 4)}>`);
      else {
        let n = i == null || i === 1 ? r : `vec${i}<${r}>`;
        e.push(`${t}:${n}`);
      }
      return `
      struct Uniforms { ${e.join(", ")} };
      @group(0) @binding(${this.variableIndex}) var<uniform> uniforms: Uniforms;`;
    }
    get additionalImplementations() {
      return this.uniformDeclaration() + this.variables.map((e) => e.impl()).join(`
`) + this.internalVariables.map((e) => e.impl()).join(`
`);
    }
    get variablesInfo() {
      if (this.uniforms.length === 0) return;
      let e = (t) => [12, 10, 1, 6][["u32", "f16", "f32", "i32"].indexOf(t)];
      return this.uniforms.map((t) => [e(t.type), t.length ?? 1]);
    }
  }, u2 = (e, t) => new wc(e, t);
}), bc, Ia, vc, xc, Tc, kc, ht, l2, d2, zr = I(() => {
  "use strict";
  G(), Y(), be(), Q(), bc = (e, t) => {
    if (!e || e.length !== 1) throw new Error("Transpose requires 1 input.");
    if (t.length !== 0 && t.length !== e[0].dims.length) throw new Error(`perm size ${t.length} does not match input rank ${e[0].dims.length}`);
  }, Ia = (e, t) => t.length !== 0 ? t : [...new Array(e).keys()].reverse(), vc = (e, t) => T.sortBasedOnPerm(e, Ia(e.length, t)), xc = (e, t, r, i) => {
    let n = `fn perm(i: ${i.type.indices}) -> ${r.type.indices} {
    var a: ${r.type.indices};`;
    for (let s = 0; s < t; ++s) n += `a[${e[s]}]=i[${s}];`;
    return n += "return a;}";
  }, Tc = (e, t) => {
    let r = [], i = [];
    for (let n = 0; n < e.length; ++n) e[n] !== 1 && r.push(e[n]), e[t[n]] !== 1 && i.push(t[n]);
    return { newShape: r, newPerm: i };
  }, kc = (e, t) => {
    let r = 0;
    for (let i = 0; i < e.length; ++i) if (t[e[i]] !== 1) {
      if (e[i] < r) return !1;
      r = e[i];
    }
    return !0;
  }, ht = (e, t) => {
    let r = e.dataType, i = e.dims.length, n = Ia(i, t), s = vc(e.dims, n), a = e.dims, o = s, u = i < 2 || kc(n, e.dims), l;
    if (u) return l = (f) => {
      let y = E("input", r, a, 4), _ = O("output", r, o, 4);
      return `
  ${f.registerUniform("output_size", "u32").declareVariables(y, _)}
  ${f.mainStart()}
    ${f.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    output[global_idx] = input[global_idx];
  }`;
    }, { name: "TransposeCopy", shaderCache: { inputDependencies: ["type"] }, getRunData: () => {
      let f = T.size(s);
      return { outputs: [{ dims: s, dataType: e.dataType }], dispatchGroup: { x: Math.ceil(f / 64 / 4) }, programUniforms: [{ type: 12, data: Math.ceil(f / 4) }] };
    }, getShaderSource: l };
    let { newShape: d, newPerm: c } = Tc(e.dims, n), p = T.areEqual(c, [2, 3, 1]), h = T.areEqual(c, [3, 1, 2]);
    if (d.length === 2 || p || h) {
      a = p ? [d[0], d[1] * d[2]] : h ? [d[0] * d[1], d[2]] : d, o = [a[1], a[0]];
      let f = 16;
      return l = (y) => {
        let _ = E("a", r, a.length), g = O("output", r, o.length);
        return `
  ${y.registerUniform("output_size", "u32").declareVariables(_, g)}
  var<workgroup> tile : array<array<${g.type.value}, ${f + 1}>, ${f}>;
  ${y.mainStart([f, f, 1])}
    let stride = (uniforms.output_shape[1] - 1) / ${f} + 1;
    let workgroup_id_x = workgroup_index % stride;
    let workgroup_id_y = workgroup_index / stride;
    let input_col = workgroup_id_y * ${f}u + local_id.x;
    let input_row = workgroup_id_x * ${f}u + local_id.y;
    if (input_row < uniforms.a_shape[0] && input_col < uniforms.a_shape[1]) {
      tile[local_id.y][local_id.x] = ${_.getByIndices(`${_.type.indices}(input_row, input_col)`)};
    }
    workgroupBarrier();

    let output_col = workgroup_id_x * ${f}u + local_id.x;
    let output_row = workgroup_id_y * ${f}u + local_id.y;
    if (output_row < uniforms.output_shape[0] && output_col < uniforms.output_shape[1]) {
      ${g.setByIndices(`${g.type.indices}(output_row, output_col)`, "tile[local_id.x][local_id.y]")}
    }
  }`;
      }, { name: "TransposeShared", shaderCache: { inputDependencies: ["type"] }, getRunData: () => {
        let y = T.size(s);
        return { outputs: [{ dims: s, dataType: e.dataType }], dispatchGroup: { x: Math.ceil(o[1] / f), y: Math.ceil(o[0] / f) }, programUniforms: [{ type: 12, data: y }, ...P(a, o)] };
      }, getShaderSource: l };
    }
    return l = (f) => {
      let y = E("a", r, a.length), _ = O("output", r, o.length);
      return `
  ${f.registerUniform("output_size", "u32").declareVariables(y, _)}

  ${xc(n, i, y, _)}

  ${f.mainStart()}
    ${f.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let indices = ${_.offsetToIndices("global_idx")};
    let aIndices = perm(indices);

    ${_.setByOffset("global_idx", y.getByIndices("aIndices"))}
  }`;
    }, { name: "Transpose", shaderCache: { hint: `${t}`, inputDependencies: ["rank"] }, getRunData: () => {
      let f = T.size(s);
      return { outputs: [{ dims: s, dataType: e.dataType }], dispatchGroup: { x: Math.ceil(f / 64) }, programUniforms: [{ type: 12, data: f }, ...P(a, o)] };
    }, getShaderSource: l };
  }, l2 = (e, t) => {
    bc(e.inputs, t.perm), e.compute(ht(e.inputs[0], t.perm));
  }, d2 = (e) => se({ perm: e.perm });
}), Ec, Sc, Ic, Ac, Cc, zc, Oc, Rc, Mc, Bc, Et, c2, p2, h2, f2, m2, g2, y2, _2, $2, w2, S_ = I(() => {
  "use strict";
  G(), Y(), Q(), cl(), zr(), Ec = { max: "select(bestValue, candidate, candidate > bestValue)", min: "select(bestValue, candidate, candidate < bestValue)", mean: "bestValue + candidate", sum: "bestValue + candidate", prod: "bestValue * candidate", sumSquare: "bestValue + candidate * candidate", logSumExp: "bestValue + exp(candidate)", l1: "bestValue + abs(candidate)", l2: "bestValue + candidate * candidate", logSum: "bestValue + candidate" }, Sc = { max: "select(bestValue, candidate, candidate > bestValue)", min: "select(bestValue, candidate, candidate < bestValue)", mean: "bestValue + candidate", sum: "bestValue + candidate", prod: "bestValue * candidate", sumSquare: "bestValue + candidate", logSumExp: "bestValue + candidate", l1: "bestValue + candidate", l2: "bestValue + candidate", logSum: "bestValue + candidate" }, Ic = { max: "_A[offset]", min: "_A[offset]", mean: "0", sum: "0", prod: "1", sumSquare: "0", logSumExp: "0", l1: "0", l2: "0", logSum: "0" }, Ac = { max: "bestValue", min: "bestValue", sum: "bestValue", prod: "bestValue", sumSquare: "bestValue", logSumExp: "log(bestValue)", l1: "bestValue", l2: "sqrt(bestValue)", logSum: "log(bestValue)" }, Cc = (e, t) => {
    let r = [];
    for (let i = t - e; i < t; ++i) r.push(i);
    return r;
  }, zc = (e, t) => {
    let r = [], i = e.length;
    for (let s = 0; s < i; s++) t.indexOf(s) === -1 && r.push(e[s]);
    let n = t.map((s) => e[s]);
    return [r, n];
  }, Oc = (e, t) => {
    let r = e.length + t.length, i = [], n = 0;
    for (let s = 0; s < r; s++) t.indexOf(s) === -1 ? i.push(e[n++]) : i.push(1);
    return i;
  }, Rc = (e, t) => {
    for (let r = 0; r < e.length; ++r) if (e[e.length - r - 1] !== t - 1 - r) return !1;
    return !0;
  }, Mc = (e, t) => {
    let r = [];
    if (!Rc(e, t)) {
      for (let i = 0; i < t; ++i) e.indexOf(i) === -1 && r.push(i);
      e.forEach((i) => r.push(i));
    }
    return r;
  }, Bc = (e, t, r, i, n, s, a) => {
    let o = r[0].dims, u = T.size(s), l = T.size(a), d = E("_A", r[0].dataType, o), c = O("output", n, s), p = 64;
    u === 1 && (p = 256);
    let h = `
          var<workgroup> aBestValues : array<f32, ${p}>;
       `, f = (y) => `
        ${y.registerUniform("reduceSize", "u32").declareVariables(d, c)}
        ${h}
        fn DIV_CEIL(a : u32, b : u32) -> u32 {
          return ((a - 1u) / b + 1u);
         }
         ${y.mainStart(p)}

          let outputIndex = global_idx / ${p};
          let offset = outputIndex * uniforms.reduceSize;

          var bestValue = f32(${Ic[i]});
          let Length = uniforms.reduceSize;
          for (var k = local_idx; k < Length; k = k + ${p}) {
           let candidate = f32(${d.getByOffset("offset + k")});
           bestValue = ${Ec[i]};
          }
          aBestValues[local_idx] = bestValue;
          workgroupBarrier();

         var reduceSize = min(Length, ${p}u);
         for (var currentSize = reduceSize / 2u; reduceSize > 1u;
             currentSize = reduceSize / 2u) {
           let interval = DIV_CEIL(reduceSize, 2u);
           if (local_idx < currentSize) {
            let candidate = aBestValues[local_idx + interval];
            bestValue = ${Sc[i]};
            aBestValues[local_idx] = bestValue;
           }
           reduceSize = interval;
           workgroupBarrier();
         }

         if (local_idx == 0u) {
          ${c.setByOffset("outputIndex", `${i === "mean" ? `${c.type.storage}(bestValue / f32(uniforms.reduceSize))` : `${c.type.storage}(${Ac[i]})`}`)};
         }
        }`;
    return { name: e, shaderCache: { hint: `${t};${p}`, inputDependencies: ["type"] }, getShaderSource: f, getRunData: () => ({ outputs: [{ dims: s, dataType: n }], dispatchGroup: { x: u }, programUniforms: [{ type: 12, data: l }] }) };
  }, Et = (e, t, r, i) => {
    let n = e.inputs.length === 1 ? r : zo(e.inputs, r), s = n.axes;
    s.length === 0 && !n.noopWithEmptyAxes && (s = e.inputs[0].dims.map((h, f) => f));
    let a = T.normalizeAxes(s, e.inputs[0].dims.length), o = a, u = e.inputs[0], l = Mc(o, e.inputs[0].dims.length);
    l.length > 0 && (u = e.compute(ht(e.inputs[0], l), { inputs: [0], outputs: [-1] })[0], o = Cc(o.length, u.dims.length));
    let [d, c] = zc(u.dims, o), p = d;
    n.keepDims && (p = Oc(d, a)), e.compute(Bc(t, n.cacheKey, [u], i, e.inputs[0].dataType, p, c), { inputs: [u] });
  }, c2 = (e, t) => {
    Et(e, "ReduceMeanShared", t, "mean");
  }, p2 = (e, t) => {
    Et(e, "ReduceL1Shared", t, "l1");
  }, h2 = (e, t) => {
    Et(e, "ReduceL2Shared", t, "l2");
  }, f2 = (e, t) => {
    Et(e, "ReduceLogSumExpShared", t, "logSumExp");
  }, m2 = (e, t) => {
    Et(e, "ReduceMaxShared", t, "max");
  }, g2 = (e, t) => {
    Et(e, "ReduceMinShared", t, "min");
  }, y2 = (e, t) => {
    Et(e, "ReduceProdShared", t, "prod");
  }, _2 = (e, t) => {
    Et(e, "ReduceSumShared", t, "sum");
  }, $2 = (e, t) => {
    Et(e, "ReduceSumSquareShared", t, "sumSquare");
  }, w2 = (e, t) => {
    Et(e, "ReduceLogSumShared", t, "logSum");
  };
}), St, Dc, cs, zo, It, Lc, Pc, Uc, Nc, Fc, Gc, Vc, qc, Wc, jc, At, b2, v2, x2, T2, k2, E2, S2, I2, A2, C2, cl = I(() => {
  "use strict";
  G(), Y(), be(), Q(), S_(), St = (e) => {
    if (!e || e.length === 0 || e.length > 2) throw new Error("Reduce op requires 1 or 2 inputs.");
    if (e.length === 2 && e[1].dims.length !== 1) throw new Error("Invalid axes input dims.");
  }, Dc = (e) => ["", "", `var value = ${e.getByIndices("input_indices")};`, ""], cs = (e, t, r, i, n, s, a = !1, o = !1) => {
    let u = [], l = r[0].dims, d = l.length, c = T.normalizeAxes(n, d), p = !o && c.length === 0;
    l.forEach((y, _) => {
      p || c.indexOf(_) >= 0 ? a && u.push(1) : u.push(y);
    });
    let h = u.length, f = T.size(u);
    return { name: e, shaderCache: t, getShaderSource: (y) => {
      let _ = [], g = E("_A", r[0].dataType, d), m = O("output", s, h), $ = i(g, m, c), w = $[2];
      for (let b = 0, v = 0; b < d; b++) p || c.indexOf(b) >= 0 ? (a && v++, w = `for(var j${b}: u32 = 0; j${b} < ${l[b]}; j${b}++) {
                  ${$[2].includes("last_index") ? `let last_index = j${b};` : ""}
                  ${g.indicesSet("input_indices", b, `j${b}`)}
                  ${w}
                }`) : (_.push(`${g.indicesSet("input_indices", b, m.indicesGet("output_indices", v))};`), v++);
      return `

        ${y.registerUniform("output_size", "u32").declareVariables(g, m)}

        ${y.mainStart()}
          ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          var input_indices: ${g.type.indices};
          let output_indices = ${m.offsetToIndices("global_idx")};

          ${_.join(`
`)}
          ${$[0]}       // init ops for reduce max/min
          ${$[1]}
          ${w}
          ${$[3]}
          ${$.length === 4 ? m.setByOffset("global_idx", "value") : $.slice(4).join(`
`)}
        }`;
    }, getRunData: () => ({ outputs: [{ dims: u, dataType: s }], dispatchGroup: { x: Math.ceil(f / 64) }, programUniforms: [{ type: 12, data: f }, ...P(l, u)] }) };
  }, zo = (e, t) => {
    let r = [];
    return e[1].dims[0] > 0 && e[1].getBigInt64Array().forEach((i) => r.push(Number(i))), se({ axes: r, keepDims: t.keepDims, noopWithEmptyAxes: t.noopWithEmptyAxes });
  }, It = (e, t, r, i) => {
    let n = e.inputs, s = n.length === 1 ? r : zo(n, r);
    e.compute(cs(t, { hint: s.cacheKey, inputDependencies: ["rank"] }, [n[0]], s.noopWithEmptyAxes && s.axes.length === 0 ? Dc : i, s.axes, n[0].dataType, s.keepDims, s.noopWithEmptyAxes), { inputs: [0] });
  }, Lc = (e, t) => {
    St(e.inputs), It(e, "ReduceLogSum", t, (r, i) => [`var value = ${i.type.storage}(0);`, "", `value += ${r.getByIndices("input_indices")};`, "value = log(value);"]);
  }, Pc = (e, t) => {
    St(e.inputs), It(e, "ReduceL1", t, (r, i) => [`var value = ${i.type.storage}(0);`, "", `value += abs(${r.getByIndices("input_indices")});`, ""]);
  }, Uc = (e, t) => {
    St(e.inputs), It(e, "ReduceL2", t, (r, i) => [`var t = ${i.type.value}(0); var value = ${i.type.value}(0);`, "", `t = ${r.getByIndices("input_indices")}; value += (t * t);`, "value = sqrt(value);"]);
  }, Nc = (e, t) => {
    St(e.inputs), It(e, "ReduceLogSumExp", t, (r, i) => [`var value = ${i.type.storage}(0);`, "", `value += exp(${r.getByIndices("input_indices")});`, "value = log(value);"]);
  }, Fc = (e, t) => {
    St(e.inputs), It(e, "ReduceMax", t, (r, i, n) => {
      let s = [];
      for (let a = 0; a < r.rank; a++) (n.indexOf(a) >= 0 || n.length === 0) && s.push(r.indicesSet("input_indices", a, 0));
      return [`${s.join(`
`)}`, `var value = ${r.getByIndices("input_indices")};`, `value = max(value, ${r.getByIndices("input_indices")});`, ""];
    });
  }, Gc = (e, t) => {
    St(e.inputs), It(e, "ReduceMean", t, (r, i, n) => {
      let s = 1;
      for (let a = 0; a < r.rank; a++) (n.indexOf(a) >= 0 || n.length === 0) && (s *= e.inputs[0].dims[a]);
      return ["var sum = f32(0);", "", `sum += f32(${r.getByIndices("input_indices")});`, `let value = ${i.type.value}(sum / ${s});`];
    });
  }, Vc = (e, t) => {
    St(e.inputs), It(e, "ReduceMin", t, (r, i, n) => {
      let s = [];
      for (let a = 0; a < r.rank; a++) (n.indexOf(a) >= 0 || n.length === 0) && s.push(`input_indices[${a}] = 0;`);
      return [`${s.join(`
`)}`, `var value = ${r.getByIndices("input_indices")};`, `value = min(value, ${r.getByIndices("input_indices")});`, ""];
    });
  }, qc = (e, t) => {
    St(e.inputs), It(e, "ReduceProd", t, (r, i) => [`var value = ${i.type.storage}(1);`, "", `value *= ${r.getByIndices("input_indices")};`, ""]);
  }, Wc = (e, t) => {
    St(e.inputs), It(e, "ReduceSum", t, (r, i) => [`var value = ${i.type.storage}(0);`, "", `value += ${r.getByIndices("input_indices")};`, ""]);
  }, jc = (e, t) => {
    St(e.inputs), It(e, "ReduceSumSquare", t, (r, i) => [`var t = ${i.type.value}(0); var value = ${i.type.value}(0);`, "", `t = ${r.getByIndices("input_indices")}; value += t * t;`, ""]);
  }, At = (e, t, r) => {
    if (t.length === 0) return r;
    let i = 1, n = 1;
    for (let s = 0; s < t.length; s++) t.indexOf(s) === -1 ? i *= e[s] : n *= e[s];
    return n < 32 && i > 1024;
  }, b2 = (e, t) => {
    At(e.inputs[0].dims, t.axes, t.noopWithEmptyAxes) ? Gc(e, t) : c2(e, t);
  }, v2 = (e, t) => {
    At(e.inputs[0].dims, t.axes, t.noopWithEmptyAxes) ? Pc(e, t) : p2(e, t);
  }, x2 = (e, t) => {
    At(e.inputs[0].dims, t.axes, t.noopWithEmptyAxes) ? Uc(e, t) : h2(e, t);
  }, T2 = (e, t) => {
    At(e.inputs[0].dims, t.axes, t.noopWithEmptyAxes) ? Nc(e, t) : f2(e, t);
  }, k2 = (e, t) => {
    At(e.inputs[0].dims, t.axes, t.noopWithEmptyAxes) ? Fc(e, t) : m2(e, t);
  }, E2 = (e, t) => {
    At(e.inputs[0].dims, t.axes, t.noopWithEmptyAxes) ? Vc(e, t) : g2(e, t);
  }, S2 = (e, t) => {
    At(e.inputs[0].dims, t.axes, t.noopWithEmptyAxes) ? qc(e, t) : y2(e, t);
  }, I2 = (e, t) => {
    At(e.inputs[0].dims, t.axes, t.noopWithEmptyAxes) ? Wc(e, t) : _2(e, t);
  }, A2 = (e, t) => {
    At(e.inputs[0].dims, t.axes, t.noopWithEmptyAxes) ? jc(e, t) : $2(e, t);
  }, C2 = (e, t) => {
    At(e.inputs[0].dims, t.axes, t.noopWithEmptyAxes) ? Lc(e, t) : w2(e, t);
  };
}), Aa, z2, O2, Oo, I_ = I(() => {
  "use strict";
  G(), be(), cl(), Aa = (e) => {
    if (!e || e.length === 0 || e.length > 2) throw new Error("ArgMinMaxOp op requires 1 or 2 inputs.");
    if (e[0].dataType !== 1) throw new Error("Invalid input type.");
  }, z2 = (e, t) => {
    Aa(e.inputs);
    let r = (i, n, s) => {
      let a = [];
      for (let o = 0; o < i.rank; o++) (s.indexOf(o) >= 0 || s.length === 0) && a.push(`input_indices[${o}] = 0;`);
      return [`${a.join(`
`)}`, `var value = ${i.getByIndices("input_indices")};
var best_index : i32 = 0;`, `if (${i.getByIndices("input_indices")} ${t.selectLastIndex > 0 ? "<=" : "<"} value) {
         value = ${i.getByIndices("input_indices")};
         best_index = i32(last_index);
       }`, "", n.setByOffset("global_idx", "best_index")];
    };
    e.compute(cs("ArgMin", { hint: t.cacheKey, inputDependencies: ["rank"] }, [e.inputs[0]], r, [t.axis], 7, t.keepDims), { inputs: [0] });
  }, O2 = (e, t) => {
    Aa(e.inputs);
    let r = (i, n, s) => {
      let a = [];
      for (let o = 0; o < i.rank; o++) (s.indexOf(o) >= 0 || s.length === 0) && a.push(`input_indices[${o}] = 0;`);
      return [`${a.join(`
`)}`, `var value = ${i.getByIndices("input_indices")};
var best_index : i32 = 0;`, `if (${i.getByIndices("input_indices")} ${t.selectLastIndex > 0 ? ">=" : ">"} value) {
         value = ${i.getByIndices("input_indices")};
         best_index = i32(last_index);
       }`, "", n.setByOffset("global_idx", "best_index")];
    };
    e.compute(cs("argMax", { hint: t.cacheKey, inputDependencies: ["rank"] }, [e.inputs[0]], r, [t.axis], 7, t.keepDims), { inputs: [0] });
  }, Oo = (e) => se(e);
}), Hc, zn, Kc, Xc, Yc, pn, Zc, R2, pl = I(() => {
  "use strict";
  G(), Y(), ll(), Q(), Hc = (e, t) => {
    let r = e[0], i = e[1], n = e[2], s = e[3], a = e[4], o = e[5];
    if (a && o) throw new Error("Attention cannot have both past and attention_bias");
    if (r.dims.length !== 3) throw new Error('Input "input" must have 3 dimensions');
    let u = r.dims[0], l = r.dims[1], d = r.dims[2];
    if (n.dims.length !== 1) throw new Error('Input "bias" is expected to have 1 dimensions');
    if (i.dims.length !== 2) throw new Error('Input "weights" is expected to have 2 dimensions');
    if (i.dims[0] !== d) throw new Error("Input 1 dimension 0 should have same length as dimension 2 of input 0");
    if (n.dims[0] !== i.dims[1]) throw new Error('Input "bias" dimension 0 should have same length as dimension 1 of input "weights"');
    let c = n.dims[0] / 3, p = c, h = p;
    if (t.qkvHiddenSizes.length > 0) {
      if (t.qkvHiddenSizes.length !== 3) throw new Error("qkv_hidden_sizes attribute should have 3 elements");
      for (let $ of t.qkvHiddenSizes) if ($ % t.numHeads !== 0) throw new Error("qkv_hidden_sizes should be divisible by num_heads");
      c = t.qkvHiddenSizes[0], p = t.qkvHiddenSizes[1], h = t.qkvHiddenSizes[2];
    }
    let f = l;
    if (c !== p) throw new Error("qkv_hidden_sizes first element should be same as the second");
    if (n.dims[0] !== c + p + h) throw new Error('Input "bias" dimension 0 should have same length as sum of Q/K/V hidden sizes');
    let y = 0;
    if (a) {
      if (p !== h) throw new Error('Input "past" expect k_hidden_size == v_hidden_size');
      if (a.dims.length !== 5) throw new Error('Input "past" must have 5 dimensions');
      if (a.dims[0] !== 2) throw new Error('Input "past" first dimension must be 2');
      if (a.dims[1] !== u) throw new Error('Input "past" second dimension must be batch_size');
      if (a.dims[2] !== t.numHeads) throw new Error('Input "past" third dimension must be num_heads');
      if (a.dims[4] !== p / t.numHeads) throw new Error('Input "past" fifth dimension must be k_hidden_size / num_heads');
      t.pastPresentShareBuffer || (y = a.dims[3]);
    }
    let _ = f + y, g = -1, m = 0;
    if (s) throw new Error("Mask not supported");
    if (a) throw new Error("past is not supported");
    if (o) {
      if (o.dims.length !== 4) throw new Error('Input "attention_bias" must have 4 dimensions');
      if (o.dims[0] !== u || o.dims[1] !== t.numHeads || o.dims[2] !== l || o.dims[3] !== _) throw new Error('Expect "attention_bias" shape (batch_size, num_heads, sequence_length, total_sequence_length)');
    }
    return { batchSize: u, sequenceLength: l, pastSequenceLength: y, kvSequenceLength: f, totalSequenceLength: _, maxSequenceLength: g, inputHiddenSize: d, hiddenSize: c, vHiddenSize: h, headSize: Math.floor(c / t.numHeads), vHeadSize: Math.floor(h / t.numHeads), numHeads: t.numHeads, isUnidirectional: !1, pastPresentShareBuffer: !1, maskFilterValue: t.maskFilterValue, maskType: m, scale: t.scale, broadcastResPosBias: !1, passPastInKv: !1, qkvFormat: 1 };
  }, zn = (e, t, r) => t && e ? `
      let total_sequence_length_input = u32(${t.getByOffset("0")});
      let present_sequence_length = max(total_sequence_length_input, uniforms.past_sequence_length);
      let is_subsequent_prompt: bool = sequence_length > 1 && sequence_length != total_sequence_length_input;
      let is_first_prompt: bool = is_subsequent_prompt == false && sequence_length == total_sequence_length_input;
      total_sequence_length = u32(${e?.getByOffset("batchIdx")}) + 1;
      var past_sequence_length: u32 = 0;
      if (is_first_prompt == false) {
        past_sequence_length = total_sequence_length - sequence_length;
      }
       ` : `
    ${r ? "let past_sequence_length = uniforms.past_sequence_length" : ""};
    let present_sequence_length = total_sequence_length;
    `, Kc = (e, t, r, i, n, s, a, o) => {
    let u = $e(a ? 1 : s), l = 64, d = s / u;
    d < l && (l = 32);
    let c = Math.ceil(s / u / l), p = [{ type: 12, data: t }, { type: 12, data: r }, { type: 12, data: i }, { type: 12, data: n }, { type: 12, data: d }, { type: 12, data: c }], h = Ue(e.dataType, u), f = De(1, u), y = ["type"];
    a && y.push("type"), o && y.push("type");
    let _ = (g) => {
      let m = O("x", e.dataType, e.dims, u), $ = [m], w = a ? E("seq_lens", a.dataType, a.dims) : void 0;
      w && $.push(w);
      let b = o ? E("total_sequence_length_input", o.dataType, o.dims) : void 0;
      b && $.push(b);
      let v = De(e.dataType), x = [{ name: "batch_size", type: "u32" }, { name: "num_heads", type: "u32" }, { name: "past_sequence_length", type: "u32" }, { name: "sequence_length", type: "u32" }, { name: "total_sequence_length", type: "u32" }, { name: "elements_per_thread", type: "u32" }];
      return `
  var<workgroup> thread_max: array<f32, ${l}>;
  var<workgroup> thread_sum: array<f32, ${l}>;
  ${g.registerUniforms(x).declareVariables(...$)}
  ${g.mainStart([l, 1, 1])}
    let batchIdx = workgroup_id.z / uniforms.num_heads;
    let headIdx = workgroup_id.z % uniforms.num_heads;
    let sequence_length = uniforms.sequence_length;
    var total_sequence_length = uniforms.total_sequence_length;
    ${zn(w, b, !1)}
    let local_offset = local_idx * uniforms.elements_per_thread;
    let offset = (global_idx / ${l}) * uniforms.total_sequence_length + local_offset;
    let seq_causal_length = ${a ? "u32(past_sequence_length + workgroup_id.y + 1)" : "total_sequence_length"};
    var thread_max_vector = ${f}(-3.4028234663852886e+38f);
    for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
      thread_max_vector = max(${f}(x[offset + i]), thread_max_vector);
    }
    thread_max[local_idx] = ${(() => {
        switch (u) {
          case 1:
            return "thread_max_vector";
          case 2:
            return "max(thread_max_vector.x, thread_max_vector.y)";
          case 4:
            return "max(max(thread_max_vector.x, thread_max_vector.y), max(thread_max_vector.z, thread_max_vector.w))";
          default:
            throw new Error(`Unsupported components: ${u}`);
        }
      })()};
    workgroupBarrier();

    var max_value =  f32(-3.4028234663852886e+38f);
    for (var i = 0u; i < ${l}; i++) {
      max_value = max(thread_max[i], max_value);
    }

    var sum_vector = ${f}(0);
    for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
      sum_vector += exp(${f}(x[offset + i]) - max_value);
    }
    thread_sum[local_idx] = ${(() => {
        switch (u) {
          case 1:
            return "sum_vector";
          case 2:
            return "sum_vector.x + sum_vector.y";
          case 4:
            return "sum_vector.x + sum_vector.y + sum_vector.z + sum_vector.w";
          default:
            throw new Error(`Unsupported components: ${u}`);
        }
      })()};
    workgroupBarrier();

    var sum: f32 = 0;
    for (var i = 0u; i < ${l}; i++) {
      sum += thread_sum[i];
    }

    if (sum == 0) {
      for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
        x[offset + i] = ${m.type.value}(${v}(1.0) / ${v}(seq_causal_length));
      }
    } else {
      for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
        var f32input = ${f}(x[offset + i]);
        x[offset + i] = ${m.type.value}(exp(f32input - max_value) / sum);
      }
    }
      ${a ? `
        for (var total_seq_id: u32 = seq_causal_length; total_seq_id + local_offset < uniforms.total_sequence_length; total_seq_id++) {
          x[offset + total_seq_id] = ${m.type.value}(${v}(0));
        }` : ""};
  }`;
    };
    return { name: "AttentionProbsSoftmax", shaderCache: { hint: `${l};${h};${u}`, inputDependencies: y }, getShaderSource: _, getRunData: () => ({ outputs: [], dispatchGroup: { x: 1, y: n, z: t * r }, programUniforms: p }) };
  }, Xc = (e, t, r, i, n, s, a, o, u) => {
    let l = a + s.kvSequenceLength, d = [s.batchSize, s.numHeads, s.sequenceLength, l], c = e > 1 && i, p = s.kvNumHeads ? s.kvNumHeads : s.numHeads, h = c ? [s.batchSize, p, l, s.headSize] : void 0, f = s.nReps ? s.nReps : 1, y = s.scale === 0 ? 1 / Math.sqrt(s.headSize) : s.scale, _ = $e(s.headSize), g = s.headSize / _, m = 12, $ = { x: Math.ceil(l / m), y: Math.ceil(s.sequenceLength / m), z: s.batchSize * s.numHeads }, w = [{ type: 12, data: s.sequenceLength }, { type: 12, data: g }, { type: 12, data: l }, { type: 12, data: s.numHeads }, { type: 12, data: s.headSize }, { type: 1, data: y }, { type: 12, data: a }, { type: 12, data: s.kvSequenceLength }, { type: 12, data: f }], b = c && i && T.size(i.dims) > 0, v = ["type", "type"];
    b && v.push("type"), n && v.push("type"), o && v.push("type"), u && v.push("type");
    let x = [{ dims: d, dataType: t.dataType, gpuDataType: 0 }];
    c && x.push({ dims: h, dataType: t.dataType, gpuDataType: 0 });
    let k = (S) => {
      let z = E("q", t.dataType, t.dims, _), V = E("key", r.dataType, r.dims, _), q = [z, V];
      if (b) {
        let J = E("past_key", i.dataType, i.dims, _);
        q.push(J);
      }
      n && q.push(E("attention_bias", n.dataType, n.dims));
      let H = o ? E("seq_lens", o.dataType, o.dims) : void 0;
      H && q.push(H);
      let K = u ? E("total_sequence_length_input", u.dataType, u.dims) : void 0;
      K && q.push(K);
      let X = O("output", t.dataType, d), j = [X];
      c && j.push(O("present_key", t.dataType, h, _));
      let C = De(1, _), ue = [{ name: "M", type: "u32" }, { name: "K", type: "u32" }, { name: "N", type: "u32" }, { name: "num_heads", type: "u32" }, { name: "head_size", type: "u32" }, { name: "alpha", type: "f32" }, { name: "past_sequence_length", type: "u32" }, { name: "kv_sequence_length", type: "u32" }, { name: "n_reps", type: "u32" }];
      return `
  const TILE_SIZE = ${m}u;

  var<workgroup> tileQ: array<${z.type.storage}, ${m * m}>;
  var<workgroup> tileK: array<${z.type.storage}, ${m * m}>;
  ${S.registerUniforms(ue).declareVariables(...q, ...j)}
  ${S.mainStart([m, m, 1])}
    // x holds the N and y holds the M
    let headIdx = workgroup_id.z % uniforms.num_heads;
    let kvHeadIdx = ${f === 1 ? "headIdx" : "headIdx / uniforms.n_reps"};
    let kv_num_heads = ${f === 1 ? "uniforms.num_heads" : "uniforms.num_heads / uniforms.n_reps"};
    let batchIdx = workgroup_id.z / uniforms.num_heads;
    let m = workgroup_id.y * TILE_SIZE;
    let n = workgroup_id.x * TILE_SIZE;
    let sequence_length = uniforms.M;
    var total_sequence_length = uniforms.N;
    ${zn(H, K, !0)}
    let absKvHeadIdx = batchIdx * kv_num_heads + kvHeadIdx;
    let qOffset = workgroup_id.z * uniforms.M * uniforms.K + m * uniforms.K;
    ${b && c ? "let pastKeyOffset = absKvHeadIdx * uniforms.past_sequence_length * uniforms.K;" : ""};
    let kOffset = absKvHeadIdx * uniforms.kv_sequence_length * uniforms.K;
    ${c ? "let presentKeyOffset = absKvHeadIdx * uniforms.N * uniforms.K;" : ""}
    var value = ${C}(0);
    for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (global_id.y < uniforms.M && w + local_id.x < uniforms.K) {
        tileQ[TILE_SIZE * local_id.y + local_id.x] = q[qOffset + local_id.y * uniforms.K + w + local_id.x];
      }
      if (n + local_id.y < uniforms.N && w + local_id.x < uniforms.K) {
        var idx = TILE_SIZE * local_id.y + local_id.x;
      ${b && c ? `
              if (n + local_id.y < past_sequence_length) {
                tileK[idx] = past_key[pastKeyOffset + (n + local_id.y) * uniforms.K + w + local_id.x];
              } else if (n + local_id.y - past_sequence_length < uniforms.kv_sequence_length) {
                tileK[idx] = key[kOffset + (n + local_id.y - past_sequence_length) * uniforms.K + w + local_id.x];
              }` : `
          if (n + local_id.y < uniforms.kv_sequence_length) {
            tileK[idx] = key[kOffset + (n + local_id.y) * uniforms.K + w + local_id.x];
          }`}
      ${c ? `if (n + local_id.y < present_sequence_length) {
        present_key[presentKeyOffset + (n + local_id.y) * uniforms.K + w + local_id.x] = tileK[idx];
      }` : ""}
      }
      workgroupBarrier();

      for (var k: u32 = 0u; k < TILE_SIZE && w+k < uniforms.K; k++) {
          value += ${C}(tileQ[TILE_SIZE * local_id.y + k] * tileK[TILE_SIZE * local_id.x + k]);
      }

      workgroupBarrier();
    }

    if (global_id.y < uniforms.M && global_id.x < total_sequence_length) {
      let headOffset = workgroup_id.z * uniforms.M * uniforms.N;
      let outputIdx = headOffset + global_id.y * uniforms.N + global_id.x;
      var sum: f32 = ${(() => {
        switch (_) {
          case 1:
            return "value";
          case 2:
            return "value.x + value.y";
          case 4:
            return "value.x + value.y + value.z + value.w";
          default:
            throw new Error(`Unsupported components: ${_}`);
        }
      })()};
        output[outputIdx] = ${X.type.value} (sum * uniforms.alpha) + ${n ? "attention_bias[outputIdx]" : "0.0"};
    }
  }`;
    };
    return { name: "AttentionProbs", shaderCache: { hint: `${_};${n !== void 0};${i !== void 0};${e}`, inputDependencies: v }, getRunData: () => ({ outputs: x, dispatchGroup: $, programUniforms: w }), getShaderSource: k };
  }, Yc = (e, t, r, i, n, s, a = void 0, o = void 0) => {
    let u = s + n.kvSequenceLength, l = n.nReps ? n.nReps : 1, d = n.vHiddenSize * l, c = e > 1 && i, p = n.kvNumHeads ? n.kvNumHeads : n.numHeads, h = c ? [n.batchSize, p, u, n.headSize] : void 0, f = [n.batchSize, n.sequenceLength, d], y = 12, _ = { x: Math.ceil(n.vHeadSize / y), y: Math.ceil(n.sequenceLength / y), z: n.batchSize * n.numHeads }, g = [{ type: 12, data: n.sequenceLength }, { type: 12, data: u }, { type: 12, data: n.vHeadSize }, { type: 12, data: n.numHeads }, { type: 12, data: n.headSize }, { type: 12, data: d }, { type: 12, data: s }, { type: 12, data: n.kvSequenceLength }, { type: 12, data: l }], m = c && i && T.size(i.dims) > 0, $ = ["type", "type"];
    m && $.push("type"), a && $.push("type"), o && $.push("type");
    let w = [{ dims: f, dataType: t.dataType, gpuDataType: 0 }];
    c && w.push({ dims: h, dataType: t.dataType, gpuDataType: 0 });
    let b = (v) => {
      let x = E("probs", t.dataType, t.dims), k = E("v", r.dataType, r.dims), S = [x, k];
      m && S.push(E("past_value", i.dataType, i.dims));
      let z = a ? E("seq_lens", a.dataType, a.dims) : void 0;
      a && S.push(z);
      let V = o ? E("total_sequence_length_input", o.dataType, o.dims) : void 0;
      o && S.push(V);
      let q = [O("output", t.dataType, f)];
      c && q.push(O("present_value", t.dataType, h));
      let H = [{ name: "M", type: "u32" }, { name: "K", type: "u32" }, { name: "N", type: "u32" }, { name: "num_heads", type: "u32" }, { name: "head_size", type: "u32" }, { name: "v_hidden_size", type: "u32" }, { name: "past_sequence_length", type: "u32" }, { name: "kv_sequence_length", type: "u32" }, { name: "n_reps", type: "u32" }];
      return `
  const TILE_SIZE = ${y}u;
  var<workgroup> tileQ: array<${x.type.value}, ${y * y}>;
  var<workgroup> tileV: array<${x.type.value}, ${y * y}>;
  ${v.registerUniforms(H).declareVariables(...S, ...q)}
  ${v.mainStart([y, y, 1])}
   let headIdx = workgroup_id.z % uniforms.num_heads;
   let batchIdx = workgroup_id.z / uniforms.num_heads;
   let kvHeadIdx = ${l === 1 ? "headIdx" : "headIdx / uniforms.n_reps"};
   let kv_num_heads = ${l === 1 ? "uniforms.num_heads" : "uniforms.num_heads / uniforms.n_reps"};
   let m = global_id.y;
   let n = global_id.x;
   let sequence_length = uniforms.M;
   var total_sequence_length = uniforms.K;
   ${zn(z, V, !0)}
   let offsetA = workgroup_id.z * uniforms.M * uniforms.K + m * uniforms.K;
   let absKvHeadIdx = batchIdx * kv_num_heads + kvHeadIdx; // kvHeadIdx is relative to the batch
   ${m && c ? "let pastValueOffset = absKvHeadIdx * uniforms.N * uniforms.past_sequence_length + n;" : ""};
   let vOffset = absKvHeadIdx * uniforms.N * uniforms.kv_sequence_length + n;
   ${c ? "let presentValueOffset = absKvHeadIdx * uniforms.N * uniforms.K + n;" : ""}
   var value = ${x.type.storage}(0);
   for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (m < uniforms.M && w + local_id.x < uniforms.K) {
        tileQ[TILE_SIZE * local_id.y + local_id.x] = probs[offsetA + w + local_id.x];
      }
      if (n < uniforms.N && w + local_id.y < uniforms.K) {
        var idx = TILE_SIZE * local_id.y + local_id.x;
        ${m && c ? `
        if (w + local_id.y < past_sequence_length) {
          tileV[idx] = past_value[pastValueOffset + (w + local_id.y) * uniforms.N];
        } else if (w + local_id.y - past_sequence_length < uniforms.kv_sequence_length) {
          tileV[idx] = v[vOffset + (w + local_id.y - past_sequence_length) * uniforms.N];
        }
      ` : `
            if (w + local_id.y < uniforms.kv_sequence_length) {
              tileV[idx] = v[vOffset + (w + local_id.y) * uniforms.N];
            }`}
        ${c ? `
            if (w + local_id.y < present_sequence_length) {
          present_value[presentValueOffset + (w + local_id.y) * uniforms.N] = tileV[idx];
        }` : ""}
      }
     workgroupBarrier();
     for (var k: u32 = 0u; k < TILE_SIZE && w+k < total_sequence_length; k++) {
       value += tileQ[TILE_SIZE * local_id.y + k] * tileV[TILE_SIZE * k + local_id.x];
     }
     workgroupBarrier();
   }

   // we need to transpose output from BNSH_v to BSND_v
   if (m < uniforms.M && n < uniforms.N) {
     let outputIdx = batchIdx * uniforms.M * uniforms.v_hidden_size + m * uniforms.v_hidden_size
       + headIdx * uniforms.N + n;
     output[outputIdx] = value;
   }
  }`;
    };
    return { name: "AttentionScore", shaderCache: { hint: `${i !== void 0};${e}`, inputDependencies: $ }, getRunData: () => ({ outputs: w, dispatchGroup: _, programUniforms: g }), getShaderSource: b };
  }, pn = (e, t, r, i, n, s, a, o, u, l, d = void 0, c = void 0) => {
    let p = Math.min(e.outputCount, 1 + (a ? 1 : 0) + (o ? 1 : 0)), h = p > 1 ? a : void 0, f = p > 1 ? o : void 0, y = p > 1 ? l.pastSequenceLength : 0, _ = y + l.kvSequenceLength, g = u && T.size(u.dims) > 0 ? u : void 0, m = [t, r];
    h && T.size(h.dims) > 0 && m.push(h), g && m.push(g), d && m.push(d), c && m.push(c);
    let $ = e.compute(Xc(p, t, r, h, g, l, y, d, c), { inputs: m, outputs: p > 1 ? [-1, 1] : [-1] })[0];
    e.compute(Kc($, l.batchSize, l.numHeads, y, l.sequenceLength, _, d, c), { inputs: d && c ? [$, d, c] : [$], outputs: [] });
    let w = [$, i];
    f && T.size(f.dims) > 0 && w.push(f), d && w.push(d), c && w.push(c), e.compute(Yc(p, $, i, f, l, y, d, c), { inputs: w, outputs: p > 1 ? [0, 2] : [0] });
  }, Zc = (e, t) => {
    let r = [t.batchSize, t.numHeads, t.sequenceLength, t.headSize], i = t.sequenceLength, n = t.inputHiddenSize, s = t.headSize, a = 12, o = { x: Math.ceil(t.headSize / a), y: Math.ceil(t.sequenceLength / a), z: t.batchSize * t.numHeads }, u = [e.inputs[0], e.inputs[1], e.inputs[2]], l = [{ type: 12, data: i }, { type: 12, data: n }, { type: 12, data: s }, { type: 12, data: t.numHeads }, { type: 12, data: t.headSize }, { type: 12, data: t.hiddenSize }, { type: 12, data: t.hiddenSize + t.hiddenSize + t.vHiddenSize }], d = (c) => {
      let p = O("output_q", u[0].dataType, r), h = O("output_k", u[0].dataType, r), f = O("output_v", u[0].dataType, r), y = E("input", u[0].dataType, u[0].dims), _ = E("weight", u[1].dataType, u[1].dims), g = E("bias", u[2].dataType, u[2].dims), m = y.type.storage, $ = [{ name: "M", type: "u32" }, { name: "K", type: "u32" }, { name: "N", type: "u32" }, { name: "num_heads", type: "u32" }, { name: "head_size", type: "u32" }, { name: "hidden_size", type: "u32" }, { name: "ldb", type: "u32" }];
      return `
  const TILE_SIZE = ${a}u;
  var<workgroup> tileInput: array<${m}, ${a * a}>;
  var<workgroup> tileWeightQ: array<${m}, ${a * a}>;
  var<workgroup> tileWeightK: array<${m}, ${a * a}>;
  var<workgroup> tileWeightV: array<${m}, ${a * a}>;
  ${c.registerUniforms($).declareVariables(y, _, g, p, h, f)}
  ${c.mainStart([a, a, 1])}
    let batchIndex = workgroup_id.z / uniforms.num_heads;
    let headNumber = workgroup_id.z % uniforms.num_heads;
    let m = global_id.y;
    let n = global_id.x;

    let inputOffset = batchIndex * (uniforms.M * uniforms.K) + m * uniforms.K;
    let biasOffsetQ = headNumber * uniforms.head_size;
    let biasOffsetK = uniforms.hidden_size + biasOffsetQ;
    let biasOffsetV = uniforms.hidden_size + biasOffsetK;

    var valueQ = ${m}(0);
    var valueK = ${m}(0);
    var valueV = ${m}(0);
    for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (m < uniforms.M && w + local_id.x < uniforms.K) {
        tileInput[TILE_SIZE * local_id.y + local_id.x] = input[inputOffset + w + local_id.x];
      }
      if (n < uniforms.N && w + local_id.y < uniforms.K) {
        let offset = n + (w + local_id.y) * uniforms.ldb;
        tileWeightQ[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetQ + offset];
        tileWeightK[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetK + offset];
        tileWeightV[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetV + offset];
      }
      workgroupBarrier();
      for (var k: u32 = 0u; k<TILE_SIZE && w+k < uniforms.K; k++) {
        let inputTileOffset = TILE_SIZE * local_id.y + k;
        let weightTileOffset = TILE_SIZE * k + local_id.x;
        valueQ += tileInput[inputTileOffset] * tileWeightQ[weightTileOffset];
        valueK += tileInput[inputTileOffset] * tileWeightK[weightTileOffset];
        valueV += tileInput[inputTileOffset] * tileWeightV[weightTileOffset];
      }

      workgroupBarrier();
    }

    let headOffset = (m * uniforms.N + n) % uniforms.head_size;
    valueQ += bias[headOffset + biasOffsetQ];
    valueK += bias[headOffset + biasOffsetK];
    valueV += bias[headOffset + biasOffsetV];

    let offset = workgroup_id.z * uniforms.M * uniforms.N;
    if (m < uniforms.M && n < uniforms.N) {
      let outputIdx = offset + m * uniforms.N + n;
      output_q[outputIdx] = valueQ;
      output_k[outputIdx] = valueK;
      output_v[outputIdx] = valueV;
    }
  }`;
    };
    return e.compute({ name: "AttentionPrepare", shaderCache: { inputDependencies: ["type", "type", "type"] }, getRunData: () => ({ outputs: [{ dims: r, dataType: e.inputs[0].dataType, gpuDataType: 0 }, { dims: r, dataType: e.inputs[0].dataType, gpuDataType: 0 }, { dims: r, dataType: e.inputs[0].dataType, gpuDataType: 0 }], dispatchGroup: o, programUniforms: l }), getShaderSource: d }, { inputs: u, outputs: [-1, -1, -1] });
  }, R2 = (e, t) => {
    let r = Hc(e.inputs, t), [i, n, s] = Zc(e, r);
    return pn(e, i, n, s, e.inputs[4], void 0, void 0, void 0, e.inputs[5], r);
  };
}), Qc, Jc, ep, M2, A_ = I(() => {
  "use strict";
  $t(), G(), Y(), be(), Q(), Qc = (e, t) => {
    if (!e || e.length !== 5) throw new Error("BatchNormalization requires 5 inputs");
    let r = (i, n, s) => {
      let a = n.length;
      if (a !== i.length) throw new Error(`${s}: num dimensions != ${a}`);
      n.forEach((o, u) => {
        if (o !== i[u]) throw new Error(`${s}: dim[${u}] do not match`);
      });
    };
    if (e[0].dims.length > 1) {
      let i = t.format === "NHWC" ? t.spatial ? e[0].dims.slice(-1) : e[0].dims.slice(-1).concat(e[0].dims.slice(1, e[0].dims.length - 1)) : e[0].dims.slice(1, t.spatial ? 2 : void 0);
      r(e[1].dims, i, "Invalid input scale"), r(e[2].dims, i, "Invalid input B"), r(e[3].dims, i, "Invalid input mean"), r(e[4].dims, i, "Invalid input var");
    } else r(e[1].dims, [1], "Invalid input scale"), r(e[2].dims, [1], "Invalid input B"), r(e[3].dims, [1], "Invalid input mean"), r(e[4].dims, [1], "Invalid input var");
  }, Jc = (e, t) => {
    let { epsilon: r, spatial: i, format: n } = t, s = e[0].dims, a = i ? $e(s[s.length - 1]) : 1, o = n === "NHWC" && s.length > 1 ? a : 1, u = T.size(s) / a, l = i, d = l ? s.length : s, c = E("x", e[0].dataType, e[0].dims, a), p = E("scale", e[1].dataType, e[1].dims, o), h = E("bias", e[2].dataType, e[2].dims, o), f = E("inputMean", e[3].dataType, e[3].dims, o), y = E("inputVar", e[4].dataType, e[4].dims, o), _ = O("y", e[0].dataType, d, a), g = () => {
      let $ = "";
      if (i) $ = `let cOffset = ${s.length === 1 ? "0u" : n === "NHWC" ? `outputIndices[${s.length - 1}] / ${a}` : "outputIndices[1]"};`;
      else if (n === "NCHW") $ = `
            ${_.indicesSet("outputIndices", "0", "0")}
            let cOffset = ${_.indicesToOffset("outputIndices")};`;
      else {
        $ = `var cIndices = ${p.type.indices}(0);
                       cIndices[0] = outputIndices[${s.length - 1}];`;
        for (let w = 1; w < p.rank; w++) $ += `cIndices[${w}] = outputIndices[${w}];`;
        $ += `let cOffset = ${p.indicesToOffset("cIndices")};`;
      }
      return $;
    }, m = ($) => `
  const epsilon = ${r};
  ${$.registerUniform("outputSize", "u32").declareVariables(c, p, h, f, y, _)}
  ${$.mainStart()}
  ${$.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
    var outputIndices = ${_.offsetToIndices(`global_idx * ${a}`)};
    ${g()}
    let scale = ${p.getByOffset("cOffset")};
    let bias = ${h.getByOffset("cOffset")};
    let inputMean = ${f.getByOffset("cOffset")};
    let inputVar = ${y.getByOffset("cOffset")};
    let x = ${c.getByOffset("global_idx")};
    let value = (x - inputMean) * inverseSqrt(inputVar + epsilon) * scale + bias;
    ${_.setByOffset("global_idx", "value")}
  }`;
    return { name: "BatchNormalization", shaderCache: { hint: `${t.epsilon}_${t.format}_${i}_${a}`, inputDependencies: l ? ["rank", "type", "type", "type", "type"] : void 0 }, getShaderSource: m, getRunData: () => ({ outputs: [{ dims: e[0].dims, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(u / 64) }, programUniforms: l ? [{ type: 12, data: u }, ...P(s)] : [{ type: 12, data: u }] }) };
  }, ep = (e) => se(e), M2 = (e, t) => {
    let { inputs: r, outputCount: i } = e, n = ep({ ...t, outputCount: i });
    if (he.webgpu.validateInputContent && Qc(r, n), t.trainingMode) throw new Error("BatchNormalization trainingMode is not supported yet.");
    e.compute(Jc(r, n));
  };
}), tp, rp, B2, C_ = I(() => {
  "use strict";
  Y(), Q(), tp = (e) => {
    if (e[0].dims.length !== 3) throw new Error("input should have 3 dimensions");
    if (![320, 640, 1280].includes(e[0].dims[2])) throw new Error("number of channels should be 320, 640 or 1280");
    if (e[1].dims.length !== 1) throw new Error("bias is expected to have 1 dimensions");
    if (e[0].dims[2] !== e[1].dims[0]) throw new Error("last dimension of input and bias are not the same");
  }, rp = (e) => {
    let t = e[0].dims, r = e[0].dims[2], i = T.size(t) / 4, n = e[0].dataType, s = E("input", n, t, 4), a = E("bias", n, [r], 4), o = E("residual", n, t, 4), u = O("output", n, t, 4);
    return { name: "BiasAdd", getRunData: () => ({ outputs: [{ dims: t, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(i / 64) } }), getShaderSource: (l) => `
  const channels = ${r}u / 4;
  ${l.declareVariables(s, a, o, u)}

  ${l.mainStart()}
    ${l.guardAgainstOutOfBoundsWorkgroupSizes(i)}
    let value = ${s.getByOffset("global_idx")}
      + ${a.getByOffset("global_idx % channels")} + ${o.getByOffset("global_idx")};
    ${u.setByOffset("global_idx", "value")}
  }` };
  }, B2 = (e) => {
    tp(e.inputs), e.compute(rp(e.inputs));
  };
}), ip, re, D2, L2, P2, U2, N2, F2, G2, V2, q2, np, W2, j2, H2, K2, Ji, X2, Hn, Y2, Z2, Q2, J2, eg, tg, rg, ig, ng, sg, ag, og, ug, lg, dg, cg, pg, Ca, hg, Ro, Mo, fg, mg, gg, sp, ap, yg, hl = I(() => {
  "use strict";
  G(), Y(), be(), Q(), ip = (e, t, r, i, n, s, a) => {
    let o = Math.ceil(t / 4), u = "";
    typeof n == "string" ? u = `${n}(a)` : u = n("a");
    let l = E("inputData", r, [o], 4), d = O("outputData", i, [o], 4), c = [{ name: "vec_size", type: "u32" }];
    return a && c.push(...a), `
      ${e.registerUniforms(c).declareVariables(l, d)}

  ${s ?? ""}

  ${e.mainStart()}
    ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}

    let a = ${l.getByOffset("global_idx")};
    ${d.setByOffset("global_idx", u)}
  }`;
  }, re = (e, t, r, i, n, s = e.dataType, a, o) => {
    let u = [{ type: 12, data: Math.ceil(T.size(e.dims) / 4) }];
    return a && u.push(...a), { name: t, shaderCache: { hint: n, inputDependencies: ["type"] }, getShaderSource: (l) => ip(l, T.size(e.dims), e.dataType, s, r, i, o), getRunData: (l) => ({ outputs: [{ dims: e.dims, dataType: s }], dispatchGroup: { x: Math.ceil(T.size(l[0].dims) / 64 / 4) }, programUniforms: u }) };
  }, D2 = (e) => {
    e.compute(re(e.inputs[0], "Abs", "abs"));
  }, L2 = (e) => {
    e.compute(re(e.inputs[0], "Acos", "acos"));
  }, P2 = (e) => {
    e.compute(re(e.inputs[0], "Acosh", "acosh"));
  }, U2 = (e) => {
    e.compute(re(e.inputs[0], "Asin", "asin"));
  }, N2 = (e) => {
    e.compute(re(e.inputs[0], "Asinh", "asinh"));
  }, F2 = (e) => {
    e.compute(re(e.inputs[0], "Atan", "atan"));
  }, G2 = (e) => {
    e.compute(re(e.inputs[0], "Atanh", "atanh"));
  }, V2 = (e) => se(e), q2 = (e, t) => {
    let r;
    switch (t.to) {
      case 10:
        r = "vec4<f16>";
        break;
      case 1:
        r = "vec4<f32>";
        break;
      case 12:
        r = "vec4<u32>";
        break;
      case 6:
        r = "vec4<i32>";
        break;
      case 9:
        r = "vec4<bool>";
        break;
      default:
        throw new RangeError(`not supported type (specified in attribute 'to' from 'Cast' operator): ${t.to}`);
    }
    e.compute(re(e.inputs[0], "Cast", r, void 0, t.cacheKey, t.to));
  }, np = (e) => {
    let t, r, i = e.length >= 2 && e[1].data !== 0, n = e.length >= 3 && e[2].data !== 0;
    switch (e[0].dataType) {
      case 1:
        t = i ? e[1].getFloat32Array()[0] : -34028234663852886e22, r = n ? e[2].getFloat32Array()[0] : 34028234663852886e22;
        break;
      case 10:
        t = i ? e[1].getUint16Array()[0] : 64511, r = n ? e[2].getUint16Array()[0] : 31743;
        break;
      default:
        throw new Error("Unsupport data type");
    }
    return se({ min: t, max: r });
  }, W2 = (e, t) => {
    let r = t || np(e.inputs), i = De(e.inputs[0].dataType);
    e.compute(re(e.inputs[0], "Clip", (n) => `clamp(${n}, vec4<${i}>(uniforms.min), vec4<${i}>(uniforms.max))`, void 0, r.cacheKey, void 0, [{ type: e.inputs[0].dataType, data: r.min }, { type: e.inputs[0].dataType, data: r.max }], [{ name: "min", type: i }, { name: "max", type: i }]), { inputs: [0] });
  }, j2 = (e) => {
    e.compute(re(e.inputs[0], "Ceil", "ceil"));
  }, H2 = (e) => {
    e.compute(re(e.inputs[0], "Cos", "cos"));
  }, K2 = (e) => {
    e.compute(re(e.inputs[0], "Cosh", "cosh"));
  }, Ji = (e) => se(e), X2 = (e, t) => {
    let r = De(e.inputs[0].dataType);
    e.compute(re(e.inputs[0], "Elu", (i) => `elu_vf32(${i})`, `
  const elu_alpha_ = ${r}(${t.alpha});

  fn elu_f32(a: ${r}) -> ${r} {
  return select((exp(a) - 1.0) * elu_alpha_, a, a >= 0.0);
  }

  fn elu_vf32(v: vec4<${r}>) -> vec4<${r}> {
  return vec4(elu_f32(v.x), elu_f32(v.y), elu_f32(v.z), elu_f32(v.w));
  }`, t.cacheKey));
  }, Hn = (e = "f32") => `
const r0: ${e} = 0.3275911;
const r1: ${e} = 0.254829592;
const r2: ${e} = -0.284496736;
const r3: ${e} = 1.421413741;
const r4: ${e} = -1.453152027;
const r5: ${e} = 1.061405429;

fn erf_vf32(v: vec4<${e}>) -> vec4<${e}> {
  let absv = abs(v);
  let x = 1.0 / (1.0 + r0 * absv);
  return sign(v) * (1.0 - ((((r5 * x + r4) * x + r3) * x + r2) * x + r1) * x * exp(-absv * absv));
}`, Y2 = (e) => {
    let t = De(e.inputs[0].dataType);
    e.compute(re(e.inputs[0], "Erf", (r) => `erf_vf32(${r})`, Hn(t)));
  }, Z2 = (e) => {
    e.compute(re(e.inputs[0], "Exp", "exp"));
  }, Q2 = (e) => {
    e.compute(re(e.inputs[0], "Floor", "floor"));
  }, J2 = (e) => {
    let t = De(e.inputs[0].dataType);
    e.compute(re(e.inputs[0], "Gelu", (r) => `0.5 * ${r} * (1.0 + erf_vf32(${r} * 0.7071067811865475))`, Hn(t)));
  }, eg = (e, t) => {
    let r = De(e.inputs[0].dataType);
    e.compute(re(e.inputs[0], "LeakyRelu", (i) => `select(leaky_relu_alpha_ * ${i}, ${i}, ${i} >= vec4<${r}>(0.0))`, `const leaky_relu_alpha_ = ${r}(${t.alpha});`, t.cacheKey));
  }, tg = (e) => {
    e.compute(re(e.inputs[0], "Not", (t) => `!${t}`));
  }, rg = (e) => {
    e.compute(re(e.inputs[0], "Neg", (t) => `-${t}`));
  }, ig = (e) => {
    e.compute(re(e.inputs[0], "Reciprocal", (t) => `1.0/${t}`));
  }, ng = (e) => {
    let t = De(e.inputs[0].dataType);
    e.compute(re(e.inputs[0], "Relu", (r) => `select(vec4<${t}>(0.0), ${r}, ${r} > vec4<${t}>(0.0))`));
  }, sg = (e) => {
    e.compute(re(e.inputs[0], "Sigmoid", (t) => `(1.0 / (1.0 + exp(-${t})))`));
  }, ag = (e) => se(e), og = (e, t) => {
    let r = De(e.inputs[0].dataType);
    e.compute(re(e.inputs[0], "HardSigmoid", (i) => `max(vec4<${r}>(0.0), min(vec4<${r}>(1.0), ${t.alpha} * ${i} + vec4<${r}>(${t.beta})))`, void 0, t.cacheKey));
  }, ug = (e) => {
    let t = De(e.inputs[0].dataType);
    e.compute(re(e.inputs[0], "HardSwish", (r) => `${r} * max(vec4<${t}>(0.0), min(vec4<${t}>(1.0), vec4<${t}>(${t}(1.0 / 6.0)) * ${r} + vec4<${t}>(0.5)))`));
  }, lg = (e) => {
    e.compute(re(e.inputs[0], "Sin", "sin"));
  }, dg = (e) => {
    e.compute(re(e.inputs[0], "Sinh", "sinh"));
  }, cg = (e) => {
    e.compute(re(e.inputs[0], "Sqrt", "sqrt"));
  }, pg = (e) => {
    e.compute(re(e.inputs[0], "Tan", "tan"));
  }, Ca = (e) => `sign(${e}) * (1 - exp(-2 * abs(${e}))) / (1 + exp(-2 * abs(${e})))`, hg = (e) => {
    e.compute(re(e.inputs[0], "Tanh", Ca));
  }, Ro = (e = "f32") => `
const fast_gelu_a: ${e} = 0.5;
const fast_gelu_b: ${e} = 0.7978845608028654;
const fast_gelu_c: ${e} = 0.035677408136300125;

fn tanh_v(v: vec4<${e}>) -> vec4<${e}> {
  return ${Ca("v")};
}
`, Mo = (e) => `(fast_gelu_a + fast_gelu_a * tanh_v(${e} * (fast_gelu_c * ${e} * ${e} + fast_gelu_b))) * ${e}`, fg = (e) => {
    let t = De(e.inputs[0].dataType);
    e.compute(re(e.inputs[0], "FastGelu", Mo, Ro(t), void 0, e.inputs[0].dataType));
  }, mg = (e, t) => {
    let r = De(e.inputs[0].dataType);
    return e.compute(re(e.inputs[0], "ThresholdedRelu", (i) => `select(vec4<${r}>(0.0), ${i}, ${i} > thresholded_relu_alpha_)`, `const thresholded_relu_alpha_ = vec4<${r}>(${t.alpha});`, t.cacheKey)), 0;
  }, gg = (e) => {
    e.compute(re(e.inputs[0], "Log", "log"));
  }, sp = (e, t) => `
const alpha = vec4<${e}>(${t});
const one = ${e}(1.0);
const zero = ${e}(0.0);

fn quick_gelu_impl(x: vec4<${e}>) -> vec4<${e}> {
  let v = x *alpha;
  var x1 : vec4<${e}>;
  for (var i = 0; i < 4; i = i + 1) {
    if (v[i] >= zero) {
      x1[i] = one / (one + exp(-v[i]));
    } else {
      x1[i] = one - one / (one + exp(v[i]));
    }
  }
  return x * x1;
}
`, ap = (e) => `quick_gelu_impl(${e})`, yg = (e, t) => {
    let r = De(e.inputs[0].dataType);
    e.compute(re(e.inputs[0], "QuickGelu", ap, sp(r, t.alpha), t.cacheKey, e.inputs[0].dataType));
  };
}), op, up, _g, z_ = I(() => {
  "use strict";
  Y(), Q(), hl(), op = (e) => {
    if (e[0].dims.length !== 3) throw new Error("input should have 3 dimensions");
    if (![2560, 5120, 10240].includes(e[0].dims[2])) throw new Error("hidden state should be 2560, 5120 or 10240");
    if (e[1].dims.length !== 1) throw new Error("bias is expected to have 1 dimensions");
    if (e[0].dims[2] !== e[1].dims[0]) throw new Error("last dimension of input and bias are not the same");
  }, up = (e) => {
    let t = e[0].dims.slice();
    t[2] = t[2] / 2;
    let r = E("input", e[0].dataType, e[0].dims, 4), i = E("bias", e[0].dataType, [e[0].dims[2]], 4), n = O("output", e[0].dataType, t, 4), s = T.size(t) / 4, a = Ue(e[0].dataType);
    return { name: "BiasSplitGelu", getRunData: () => ({ outputs: [{ dims: t, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(s / 64) } }), getShaderSource: (o) => `
  const M_SQRT2 = sqrt(2.0);
  const halfChannels = ${e[0].dims[2] / 4 / 2}u;

  ${o.declareVariables(r, i, n)}

  ${Hn(a)}

  ${o.mainStart()}
    ${o.guardAgainstOutOfBoundsWorkgroupSizes(s)}
    let biasIdx = global_idx % halfChannels;
    let batchIndex = global_idx / halfChannels;
    let inputOffset = biasIdx + batchIndex * halfChannels * 2;
    let valueLeft = input[inputOffset] + bias[biasIdx];
    let valueRight = input[inputOffset + halfChannels] + bias[biasIdx + halfChannels];
    let geluRight = valueRight * 0.5 * (erf_vf32(valueRight / M_SQRT2) + 1);

    ${n.setByOffset("global_idx", "valueLeft * geluRight")}
  }` };
  }, _g = (e) => {
    op(e.inputs), e.compute(up(e.inputs));
  };
}), lp, dp, Ct, $g, wg, bg, vg, xg, Tg, kg, Eg, Sg, Ig, O_ = I(() => {
  "use strict";
  G(), Y(), Q(), lp = (e, t, r, i, n, s, a, o, u, l, d, c) => {
    let p, h;
    typeof o == "string" ? p = h = (m, $) => `${o}((${m}),(${$}))` : typeof o == "function" ? p = h = o : (p = o.scalar, h = o.vector);
    let f = O("outputData", d, i.length, 4), y = E("aData", u, t.length, 4), _ = E("bData", l, r.length, 4), g;
    if (n) if (s) {
      let m = T.size(t) === 1, $ = T.size(r) === 1, w = t.length > 0 && t[t.length - 1] % 4 === 0, b = r.length > 0 && r[r.length - 1] % 4 === 0;
      m || $ ? g = f.setByOffset("global_idx", h(m ? `${y.type.value}(${y.getByOffset("0")}.x)` : y.getByOffset("global_idx"), $ ? `${_.type.value}(${_.getByOffset("0")}.x)` : _.getByOffset("global_idx"))) : g = `
            let outputIndices = ${f.offsetToIndices("global_idx * 4u")};
            let offsetA = ${y.broadcastedIndicesToOffset("outputIndices", f)};
            let offsetB = ${_.broadcastedIndicesToOffset("outputIndices", f)};
            ${f.setByOffset("global_idx", h(a || w ? y.getByOffset("offsetA / 4u") : `${y.type.value}(${y.getByOffset("offsetA / 4u")}[offsetA % 4u])`, a || b ? _.getByOffset("offsetB / 4u") : `${_.type.value}(${_.getByOffset("offsetB / 4u")}[offsetB % 4u])`))}
          `;
    } else g = f.setByOffset("global_idx", h(y.getByOffset("global_idx"), _.getByOffset("global_idx")));
    else {
      if (!s) throw new Error("no necessary to use scalar implementation for element-wise binary op implementation.");
      let m = ($, w, b = "") => {
        let v = `aData[indexA${w}][componentA${w}]`, x = `bData[indexB${w}][componentB${w}]`;
        return `
            let outputIndices${w} = ${f.offsetToIndices(`global_idx * 4u + ${w}u`)};
            let offsetA${w} = ${y.broadcastedIndicesToOffset(`outputIndices${w}`, f)};
            let offsetB${w} = ${_.broadcastedIndicesToOffset(`outputIndices${w}`, f)};
            let indexA${w} = offsetA${w} / 4u;
            let indexB${w} = offsetB${w} / 4u;
            let componentA${w} = offsetA${w} % 4u;
            let componentB${w} = offsetB${w} % 4u;
            ${$}[${w}] = ${b}(${p(v, x)});
          `;
      };
      d === 9 ? g = `
            var data = vec4<u32>(0);
            ${m("data", 0, "u32")}
            ${m("data", 1, "u32")}
            ${m("data", 2, "u32")}
            ${m("data", 3, "u32")}
            outputData[global_idx] = dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(data));` : g = `
            ${m("outputData[global_idx]", 0)}
            ${m("outputData[global_idx]", 1)}
            ${m("outputData[global_idx]", 2)}
            ${m("outputData[global_idx]", 3)}
          `;
    }
    return `
        ${e.registerUniform("vec_size", "u32").declareVariables(y, _, f)}

        ${c ?? ""}

        ${e.mainStart()}
        ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
        ${g}
      }`;
  }, dp = (e, t, r, i, n, s, a = r.dataType) => {
    let o = r.dims.map(Number), u = i.dims.map(Number), l = !T.areEqual(o, u), d = o, c = T.size(o), p = !1, h = !1, f = [l];
    if (l) {
      let y = $i.calcShape(o, u, !1);
      if (!y) throw new Error("Can't perform binary op on the given tensors");
      d = y.slice(), c = T.size(d);
      let _ = T.size(o) === 1, g = T.size(u) === 1, m = o.length > 0 && o[o.length - 1] % 4 === 0, $ = u.length > 0 && u[u.length - 1] % 4 === 0;
      f.push(_), f.push(g), f.push(m), f.push($);
      let w = 1;
      for (let b = 1; b < d.length; b++) {
        let v = o[o.length - b], x = u[u.length - b];
        if (v === x) w *= v;
        else break;
      }
      w % 4 === 0 ? (h = !0, p = !0) : (_ || g || m || $) && (p = !0);
    } else p = !0;
    return f.push(p), { name: e, shaderCache: { hint: t + f.map((y) => y.toString()).join("_"), inputDependencies: ["rank", "rank"] }, getShaderSource: (y) => lp(y, o, u, d, p, l, h, n, r.dataType, i.dataType, a, s), getRunData: () => ({ outputs: [{ dims: d, dataType: a }], dispatchGroup: { x: Math.ceil(c / 64 / 4) }, programUniforms: [{ type: 12, data: Math.ceil(T.size(d) / 4) }, ...P(o, u, d)] }) };
  }, Ct = (e, t, r, i, n, s) => {
    e.compute(dp(t, n ?? "", e.inputs[0], e.inputs[1], r, i, s));
  }, $g = (e) => {
    Ct(e, "Add", (t, r) => `${t}+${r}`);
  }, wg = (e) => {
    Ct(e, "Div", (t, r) => `${t}/${r}`);
  }, bg = (e) => {
    Ct(e, "Equal", { scalar: (t, r) => `u32(${t}==${r})`, vector: (t, r) => `vec4<u32>(${t}==${r})` }, void 0, void 0, 9);
  }, vg = (e) => {
    Ct(e, "Mul", (t, r) => `${t}*${r}`);
  }, xg = (e) => {
    let t = E("input", e.inputs[0].dataType, e.inputs[0].dims).type.value;
    Ct(e, "Pow", { scalar: (r, i) => `pow_custom(${r},${i})`, vector: (r, i) => `pow_vector_custom(${r},${i})` }, `
    fn pow_custom(a : ${t}, b : ${t}) -> ${t} {
      if (b == ${t}(0.0)) {
        return ${t}(1.0);
      } else if (a < ${t}(0.0) && f32(b) != floor(f32(b))) {
        return ${t}(pow(f32(a), f32(b))); // NaN
      }
      return select(sign(a), ${t}(1.0), round(f32(abs(b) % ${t}(2.0))) != 1.0) * ${t}(${t === "i32" ? "round" : ""}(pow(f32(abs(a)), f32(b))));
    }
    fn pow_vector_custom(a : vec4<${t}>, b : vec4<${t}>) -> vec4<${t}> {
      // TODO: implement vectorized pow
      return vec4<${t}>(pow_custom(a.x, b.x), pow_custom(a.y, b.y), pow_custom(a.z, b.z), pow_custom(a.w, b.w));
    }
      `);
  }, Tg = (e) => {
    Ct(e, "Sub", (t, r) => `${t}-${r}`);
  }, kg = (e) => {
    Ct(e, "Greater", { scalar: (t, r) => `u32(${t}>${r})`, vector: (t, r) => `vec4<u32>(${t}>${r})` }, void 0, void 0, 9);
  }, Eg = (e) => {
    Ct(e, "Less", { scalar: (t, r) => `u32(${t}<${r})`, vector: (t, r) => `vec4<u32>(${t}<${r})` }, void 0, void 0, 9);
  }, Sg = (e) => {
    Ct(e, "GreaterOrEqual", { scalar: (t, r) => `u32(${t}>=${r})`, vector: (t, r) => `vec4<u32>(${t}>=${r})` }, void 0, void 0, 9);
  }, Ig = (e) => {
    Ct(e, "LessOrEqual", { scalar: (t, r) => `u32(${t}<=${r})`, vector: (t, r) => `vec4<u32>(${t}<=${r})` }, void 0, void 0, 9);
  };
}), cp, pp, Ag, Cg, R_ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), cp = (e, t) => {
    if (!e || e.length < 1) throw new Error("too few inputs");
    let r = 0, i = e[r], n = i.dataType, s = i.dims.length;
    e.forEach((a, o) => {
      if (o !== r) {
        if (a.dataType !== n) throw new Error("input tensors should be one type");
        if (a.dims.length !== s) throw new Error("input tensors should have the same shape");
        a.dims.forEach((u, l) => {
          if (l !== t && u !== i.dims[l]) throw new Error("non concat dimensions must match");
        });
      }
    });
  }, pp = (e, t, r, i, n = 0) => {
    let s = e.reduce((g, m) => g + T.size(m.dims), 0), a = new Array(e.length), o = new Array(e.length), u = new Array(e.length), l = 0, d = n, c = [], p = [], h = [{ type: 12, data: s }];
    for (let g = 0; g < e.length; ++g) a[g] = l, o[g] = d, l += T.size(e[g].dims), d += e[g].dims[t], p.push(e[g].dims.length), u[g] = E(`input${g}`, i, p[g]), c.push("rank"), h.push({ type: 12, data: a[g] }), h.push({ type: 12, data: o[g] });
    for (let g = 0; g < e.length; ++g) h.push(...P(e[g].dims));
    h.push(...P(r));
    let f = O("output", i, r.length), y = u.map((g, m) => {
      let $ = `
        let inputOffset = ${`global_idx - uniforms.inputOffset${m}`};
        var outputIndices = ${g.offsetToIndices("inputOffset")};
        ${f.indicesGet("outputIndices", t)} += uniforms.outputAxisOffset${m};
        ${f.setByIndices("outputIndices", g.getByOffset("inputOffset"))}`;
      return e.length === 1 ? $ : m === 0 ? `if (inputIndex == 0u) {${$}}` : m === e.length - 1 ? `else {${$}}` : `else if (inputIndex == ${m}u) {${$}}`;
    }).join(`
`), _ = (g) => `

  ${(() => {
      g.registerUniform("outputSize", "u32");
      for (let m = 0; m < e.length; m++) g.registerUniform(`inputOffset${m}`, "u32"), g.registerUniform(`outputAxisOffset${m}`, "u32");
      return g.declareVariables(...u, f);
    })()}

  fn calculateInputIndex(global_idx: u32) -> u32 {
    ${u.slice(1).map((m, $) => `if (global_idx < uniforms.inputOffset${$ + 1}) {
      return ${$}u;
    }`).join(`
`)}
    return ${e.length - 1}u;
  }

  ${g.mainStart()}
    ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

    let inputIndex = calculateInputIndex(global_idx);
    ${y}
  }`;
    return { name: "Concat", shaderCache: { hint: `${t}`, inputDependencies: c }, getRunData: () => ({ outputs: [{ dims: r, dataType: i }], dispatchGroup: { x: Math.ceil(s / 64) }, programUniforms: h }), getShaderSource: _ };
  }, Ag = (e, t) => {
    let r = e.inputs, i = r[0].dims, n = T.normalizeAxis(t.axis, i.length);
    cp(r, n);
    let s = i.slice();
    s[n] = r.reduce((l, d) => l + (d.dims.length > n ? d.dims[n] : 0), 0);
    let a = r.filter((l) => T.size(l.dims) > 0);
    if (a.length === 0) {
      e.output(0, s);
      return;
    }
    let o = e.deviceLimits.maxStorageBuffersPerShaderStage - 1, u = 0;
    for (let l = 0; l < a.length; l += o) {
      let d = a.slice(l, l + o);
      e.compute(pp(d, n, s, r[0].dataType, u), { inputs: d, outputs: [0] }), u += d.reduce((c, p) => c + p.dims[n], 0);
    }
  }, Cg = (e) => se({ axis: e.axis });
}), Xr, Yr, Zr, fl, ei = I(() => {
  "use strict";
  G(), Y(), Xr = (e, t, r = "f32") => {
    switch (e.activation) {
      case "Relu":
        return `value = max(value, ${t}(0.0));`;
      case "Sigmoid":
        return `value = (${t}(1.0) / (${t}(1.0) + exp(-value)));`;
      case "Clip":
        return `value = clamp(value, ${t}(${r}(uniforms.clip_min)), ${t}(${r}(uniforms.clip_max)));`;
      case "HardSigmoid":
        return `value = max(${t}(0.0), min(${t}(1.0), ${r}(uniforms.alpha) * value + ${r}(uniforms.beta)));`;
      case "LeakyRelu":
        return `value = select(${r}(uniforms.alpha) * value, value, value >= ${t}(0.0));`;
      case "Tanh":
        return `let e2x = exp(-2.0 * abs(value));
              value = sign(value) * (1.0 - e2x) / (1.0 + e2x);
        `;
      case "":
        return "";
      default:
        throw new Error(`Unsupported activation ${e.activation}`);
    }
  }, Yr = (e, t) => {
    e.activation === "Clip" ? t.push({ type: 1, data: e.clipMax }, { type: 1, data: e.clipMin }) : e.activation === "HardSigmoid" ? t.push({ type: 1, data: e.alpha }, { type: 1, data: e.beta }) : e.activation === "LeakyRelu" && t.push({ type: 1, data: e.alpha });
  }, Zr = (e, t) => {
    e.activation === "Clip" ? t.push({ name: "clip_max", type: "f32" }, { name: "clip_min", type: "f32" }) : e.activation === "HardSigmoid" ? t.push({ name: "alpha", type: "f32" }, { name: "beta", type: "f32" }) : e.activation === "LeakyRelu" && t.push({ name: "alpha", type: "f32" });
  }, fl = (e) => {
    let t = e?.activation || "";
    if (t === "HardSigmoid") {
      let [r, i] = e?.activation_params || [0.2, 0.5];
      return { activation: t, alpha: r, beta: i };
    } else if (t === "Clip") {
      let [r, i] = e?.activation_params || [t2, r2];
      return { activation: t, clipMax: i, clipMin: r };
    } else if (t === "LeakyRelu") {
      let [r] = e?.activation_params || [0.01];
      return { activation: t, alpha: r };
    }
    return { activation: t };
  };
}), Ve, zg, ml = I(() => {
  "use strict";
  Ve = (e, t) => {
    switch (e) {
      case 1:
        return t;
      case 2:
        return `vec2<${t}>`;
      case 3:
        return `vec3<${t}>`;
      case 4:
        return `vec4<${t}>`;
      default:
        throw new Error(`${e}-component is not supported.`);
    }
  }, zg = (e) => `
      ${e ? "value = value + getBiasByOutputCoords(coords);" : ""}
      `;
}), Og, M_ = I(() => {
  "use strict";
  Og = (e) => `
fn getIndexFromCoords4D(coords : vec4<i32>, shape : vec4<i32>) -> i32 {
  return dot(coords, vec4<i32>(
      shape.y * shape.z * shape.w, shape.z * shape.w, shape.w, 1));
}
fn getOutputIndexFromCoords(coords : vec4<i32>) -> i32 {
  return dot(coords, vec4<i32>(
    i32(${e}.x), i32(${e}.y), i32(${e}.z), 1));
}
`;
}), sn, gl, yl = I(() => {
  "use strict";
  G(), Y(), Q(), ei(), sn = (e, t, r, i, n) => {
    let s = i - r;
    return `
      ${Array.from({ length: r }).map((a, o) => `
      if (${L(t.shape, o, t.rank)} != 1) {
        ${t.indicesSet(e, o, L(n, o + s, i))}
      } else {
        ${t.indicesSet(e, o, 0)}
      }`).join("")}
`;
  }, gl = (e, t, r, i, n = !1, s) => {
    let a = e[0].dims, o = e[1].dims, u = a[a.length - 2], l = o[o.length - 1], d = a[a.length - 1], c = $e(l), p = $e(d), h = $e(u), f = T.size(r) / c / h, y = e.length > 2, _ = i ? i.slice(0, -2) : r.slice(0, -2), g = [T.size(_), u, l], m = [{ type: 12, data: f }, { type: 12, data: u }, { type: 12, data: l }, { type: 12, data: d }];
    Yr(t, m), m.push(...P(_, a, o)), y && m.push(...P(e[2].dims)), m.push(...P(g));
    let $ = (w) => {
      let b = dl("batch_dims", e[0].dataType, _.length), v = E("a", e[0].dataType, a.length, p), x = E("b", e[1].dataType, o.length, c), k = O("output", e[0].dataType, g.length, c), S = Ue(k.type.tensor), z = Xr(t, k.type.value, S), V = [v, x], q = "";
      if (y) {
        let X = n ? c : 1;
        V.push(E("bias", e[2].dataType, e[2].dims.length, X)), q = `${n ? `value += bias[col / ${X}];` : `value += ${k.type.value}(bias[row + i]);`}`;
      }
      let H = [{ name: "output_size", type: "u32" }, { name: "M", type: "u32" }, { name: "N", type: "u32" }, { name: "K", type: "u32" }];
      Zr(t, H);
      let K = () => {
        let X = `var a_data: ${v.type.value};`;
        for (let j = 0; j < p; j++) X += `
              let b_data${j} = b[(b_offset + (k + ${j}) * uniforms.N + col) / ${c}];`;
        for (let j = 0; j < h; j++) {
          X += `a_data = a[(a_offset + (row + ${j}) * uniforms.K + k) / ${p}];`;
          for (let C = 0; C < p; C++) X += `
            values[${j}] = fma(${x.type.value}(a_data${p === 1 ? "" : `[${C}]`}), b_data${C}, values[${j}]);
`;
        }
        return X;
      };
      return `
  ${w.registerUniforms(H).registerInternalVariables(b).declareVariables(...V, k)}
  ${w.mainStart()}
    ${w.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let col = (global_idx % (uniforms.N / ${c})) * ${c};
    var index1 = global_idx / (uniforms.N / ${c});
    let stride1 = uniforms.M / ${h};
    let row = (index1 % stride1) * ${h};
    let batch = index1 / stride1;

    ${r.length === 2 ? "" : `let batch_indices = ${b.offsetToIndices("batch")};`}

    var a_indices: ${v.type.indices};
    ${sn("a_indices", v, v.rank - 2, b.rank, "batch_indices")}
    ${v.indicesSet("a_indices", v.rank - 2, 0)}
    ${v.indicesSet("a_indices", v.rank - 1, 0)}
    let a_offset = ${v.indicesToOffset("a_indices")};

    var b_indices: ${x.type.indices};
    ${sn("b_indices", x, x.rank - 2, b.rank, "batch_indices")}
    ${x.indicesSet("b_indices", x.rank - 2, 0)}
    ${x.indicesSet("b_indices", x.rank - 1, 0)}
    let b_offset = ${x.indicesToOffset("b_indices")};
    var values: array<${k.type.value}, ${h}>;
    for (var k: u32 = 0u; k < uniforms.K; k = k + ${p}) {
      ${K()}
    }
    for (var i = 0u; i < ${h}u; i++) {
      var value = values[i];
      ${q}
      ${z}
      let cur_indices = ${k.type.indices}(batch, row + i, col);
      let offset = ${k.indicesToOffset("cur_indices")};
      ${k.setByOffset(`offset / ${c}`, "value")};
    }
  }
  `;
    };
    return { name: "MatMulNaive", shaderCache: { hint: `${t.activation};${c};${p};${h};${n}`, inputDependencies: y ? ["rank", "rank", "rank"] : ["rank", "rank"] }, getRunData: () => ({ outputs: [{ dims: s ? s(r) : r, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(f / 64) }, programUniforms: m }), getShaderSource: $ };
  };
}), hp, fp, Bo, za, mp, Do, gp, ps, _l = I(() => {
  "use strict";
  G(), Y(), Q(), ei(), yl(), ml(), hp = (e, t) => e ? `
        mm_Asub[inputRow][inputCol] = mm_readA(batch,
          kStart + inputRow,
          globalRowStart / innerElementSize + inputCol${t ? ", batchIndices" : ""});
        ` : `
        mm_Asub[inputRow][inputCol] = mm_readA(batch,
          globalRow + innerRow,
          kStart / innerElementSize + inputCol${t ? ", batchIndices" : ""});
        `, fp = (e, t) => e ? `
        let ACached0 = mm_Asub[k * innerElementSize][localRow];
        let ACached1 = mm_Asub[k * innerElementSize + 1][localRow];
        let ACached2 = mm_Asub[k * innerElementSize + 2][localRow];
        ${t === 3 ? "" : "let ACached3 = mm_Asub[k * innerElementSize + 3][localRow];"}
        for (var i = 0; i < rowPerThread; i = i + 1) {
          acc[i] = BCached0 * ACached0[i] + acc[i];
          acc[i] = BCached1 * ACached1[i] + acc[i];
          acc[i] = BCached2 * ACached2[i] + acc[i];
          ${t === 3 ? "" : "acc[i] = BCached3 * ACached3[i] + acc[i];"}
        }` : `
        for (var i = 0; i < rowPerThread; i = i + 1) {
          let ACached = mm_Asub[tileRow + i][k];
          acc[i] = BCached0 * ACached.x + acc[i];
          acc[i] = BCached1 * ACached.y + acc[i];
          acc[i] = BCached2 * ACached.z + acc[i];
          ${t === 3 ? "" : "acc[i] = BCached3 * ACached.w + acc[i];"}
        }`, Bo = (e, t, r = "f32", i, n = !1, s = 32, a = !1, o = 32) => {
    let u = t[1] * e[1], l = t[0] * e[0], d = n ? u : s, c = n ? s : u, p = d / t[0], h = s / t[1];
    if (!((n && p === 4 && e[1] === 4 || !n && (p === 3 || p === 4)) && d % t[0] === 0 && s % t[1] === 0 && e[0] === 4)) throw new Error(`If transposeA ${n} is true, innerElementSize ${p} and workPerThread[1] ${e[1]} must be 4.
      Otherwise, innerElementSize ${p} must be 3 or 4.
  tileAWidth ${d} must be divisible by workgroupSize[0]${t[0]}. tileInner ${s} must be divisible by workgroupSize[1] ${t[1]}. colPerThread ${e[0]} must be 4.`);
    return `
var<workgroup> mm_Asub: array<array<vec${p}<${r}>, ${d / p}>, ${c}>;
var<workgroup> mm_Bsub: array<array<vec4<${r}>, ${l / e[0]}>, ${s}>;

const rowPerThread = ${e[1]};
const colPerThread = ${e[0]};
const innerElementSize = ${p};
const tileInner = ${s};

@compute @workgroup_size(${t[0]}, ${t[1]}, ${t[2]})
fn main(@builtin(local_invocation_id) localId : vec3<u32>,
        @builtin(global_invocation_id) globalId : vec3<u32>,
        @builtin(workgroup_id) workgroupId : vec3<u32>) {
  let localRow = i32(localId.y);
  let tileRow = localRow * rowPerThread;
  let tileCol = i32(localId.x);

  let globalRow =i32(globalId.y) * rowPerThread;
  let globalCol = i32(globalId.x);
  let batch = ${a ? "0" : "i32(globalId.z)"};
  ${i ? `let batchIndices = ${i.offsetToIndices("u32(batch)")};` : ""}
  let globalRowStart = i32(workgroupId.y) * ${u};

  let num_tiles = ${a ? `${Math.ceil(o / s)}` : "(uniforms.dim_inner - 1) / tileInner + 1"};
  var kStart = ${a ? `i32(globalId.z) * ${o}` : "0"};

  var acc: array<vec4<${r}>, rowPerThread>;

  // Loop over shared dimension.
  let tileRowB = localRow * ${h};
  for (var t = 0; t < num_tiles; t = t + 1) {
      // Load one tile of A into local memory.
      for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
          let inputRow = tileRow + innerRow;
          let inputCol = tileCol;
          ${hp(n, i)}
      }

      // Load one tile of B into local memory.
      for (var innerRow = 0; innerRow < ${h}; innerRow = innerRow + 1) {
          let inputRow = tileRowB + innerRow;
          let inputCol = tileCol;
          mm_Bsub[inputRow][inputCol] = mm_readB(batch, kStart + inputRow, globalCol${i ? ", batchIndices" : ""});
      }
      kStart = kStart + tileInner;
      workgroupBarrier();

      // Compute acc values for a single thread.
      for (var k = 0; k < tileInner / innerElementSize; k = k + 1) {
          let BCached0 = mm_Bsub[k * innerElementSize][tileCol];
          let BCached1 = mm_Bsub[k * innerElementSize + 1][tileCol];
          let BCached2 = mm_Bsub[k * innerElementSize + 2][tileCol];
          ${p === 3 ? "" : "let BCached3 = mm_Bsub[k * innerElementSize + 3][tileCol];"}

          ${fp(n, p)}
      }

      workgroupBarrier();
  }

  for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      mm_write(batch, globalRow + innerRow, globalCol, acc[innerRow]);
  }
}`;
  }, za = (e, t) => e ? `
            mm_Asub[inputRow][inputCol] = mm_readA(batch,
              kStart + inputRow,
              globalRowStart + inputCol${t ? ", batchIndices" : ""});
            ` : `
            mm_Asub[inputRow][inputCol] = mm_readA(batch,
              globalRowStart + inputRow,
              kStart + inputCol${t ? ", batchIndices" : ""});
            `, mp = (e) => e ? "let ACached = mm_Asub[k][tileRow + innerRow];" : "let ACached = mm_Asub[tileRow + innerRow][k];", Do = (e, t, r = "f32", i, n = !1, s = 32, a = !1, o = 32, u = !1) => {
    let l = e[1] * t[1], d = e[0] * t[0], c = n ? l : s, p = n ? s : l;
    if (!(p % t[1] === 0 && c % t[0] === 0 && s % t[1] === 0)) throw new Error(`tileAHight ${p} must be divisible by workgroupSize[1]${t[1]}, tileAWidth ${c} must be divisible by workgroupSize[0]${t[0]}, tileInner ${s} must be divisible by workgroupSize[1]${t[1]}`);
    let h = p / t[1], f = c / t[0], y = s / t[1], _ = u ? `
    let localRow = i32(localId.y);
    let localCol = i32(localId.x);
    let globalRowStart = i32(workgroupId.y) * ${l};
    let globalColStart = i32(workgroupId.x) * ${d};

    // Loop over shared dimension.
    for (var t = 0; t < num_tiles; t = t + 1) {
      // Load one tile of A into local memory.
      for (var inputRow = localRow; inputRow < ${p}; inputRow = inputRow + ${t[1]}) {
        for (var inputCol = localCol; inputCol < ${c}; inputCol = inputCol + ${t[0]}) {
          ${za(n, i)}
        }
      }
      // Load one tile of B into local memory.
      for (var inputRow = localRow; inputRow < ${s}; inputRow = inputRow + ${t[1]}) {
            for (var inputCol = localCol; inputCol < ${d}; inputCol = inputCol + ${t[0]}) {
          mm_Bsub[inputRow][inputCol] = mm_readB(batch,
            kStart + inputRow,
            globalColStart + inputCol${i ? ", batchIndices" : ""});
        }
      }
      kStart = kStart + tileInner;
      workgroupBarrier();

      // Compute acc values for a single thread.
      var BCached : array<${r}, colPerThread>;
      for (var k = 0; k < tileInner; k = k + 1) {
        for (var inner = 0; inner < colPerThread; inner = inner + 1) {
          BCached[inner] = mm_Bsub[k][localCol + inner * ${t[0]}];
        }
        for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
          let ACached = ${n ? `mm_Asub[k][localRow + innerRow * ${t[1]}];` : `mm_Asub[localRow + innerRow * ${t[1]}][k];`}
          for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
            acc[innerRow][innerCol] = acc[innerRow][innerCol] +
                ACached * BCached[innerCol];
          }
        }
      }
      workgroupBarrier();
    }
    for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      let gRow = globalRowStart + localRow + innerRow * ${t[1]};
      for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
        let gCol = globalColStart + localCol + innerCol * ${t[0]};
        mm_write(batch, gRow, gCol, acc[innerRow][innerCol]);
      }
    }
    ` : `
let tileRow = i32(localId.y) * rowPerThread;
let tileCol = i32(localId.x) * colPerThread;

let globalRow = i32(globalId.y) * rowPerThread;
let globalCol = i32(globalId.x) * colPerThread;
let globalRowStart = i32(workgroupId.y) * ${l};

let tileRowA = i32(localId.y) * ${h};
let tileColA = i32(localId.x) * ${f};
let tileRowB = i32(localId.y) * ${y};
// Loop over shared dimension.
for (var t = 0; t < num_tiles; t = t + 1) {
  // Load one tile of A into local memory.
  for (var innerRow = 0; innerRow < ${h}; innerRow = innerRow + 1) {
    for (var innerCol = 0; innerCol < ${f}; innerCol = innerCol + 1) {
      let inputRow = tileRowA + innerRow;
      let inputCol = tileColA + innerCol;
      ${za(n, i)}
    }
  }

  // Load one tile of B into local memory.
  for (var innerRow = 0; innerRow < ${y}; innerRow = innerRow + 1) {
    for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
      let inputRow = tileRowB + innerRow;
      let inputCol = tileCol + innerCol;
      mm_Bsub[inputRow][inputCol] = mm_readB(batch,
        kStart + inputRow,
        globalCol + innerCol${i ? ", batchIndices" : ""});
    }
  }
  kStart = kStart + tileInner;
  workgroupBarrier();

  // Compute acc values for a single thread.
  var BCached : array<${r}, colPerThread>;
  for (var k = 0; k < tileInner; k = k + 1) {
    for (var inner = 0; inner < colPerThread; inner = inner + 1) {
      BCached[inner] = mm_Bsub[k][tileCol + inner];
    }

    for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      ${mp(n)}
      for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
        acc[innerRow][innerCol] = acc[innerRow][innerCol] + ACached * BCached[innerCol];
      }
    }
  }

  workgroupBarrier();
}

for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
  for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
    mm_write(batch, globalRow + innerRow, globalCol + innerCol,
        acc[innerRow][innerCol]);
  }
}
`;
    return `
  var<workgroup> mm_Asub : array<array<${r}, ${c}>, ${p}>;
  var<workgroup> mm_Bsub : array<array<${r}, ${d}>, ${s}>;
  const rowPerThread = ${e[1]};
  const colPerThread = ${e[0]};
  const tileInner = ${s};

@compute @workgroup_size(${t[0]}, ${t[1]}, ${t[2]})
fn main(@builtin(local_invocation_id) localId : vec3<u32>,
        @builtin(global_invocation_id) globalId : vec3<u32>,
        @builtin(workgroup_id) workgroupId : vec3<u32>) {
    let batch = ${a ? "0" : "i32(globalId.z)"};
    ${i ? `let batchIndices = ${i.offsetToIndices("u32(batch)")};` : ""}
    let num_tiles = ${a ? `${Math.ceil(o / s)}` : "(uniforms.dim_inner - 1) / tileInner + 1"};
    var kStart = ${a ? `i32(globalId.z) * ${o}` : "0"};

    var acc : array<array<${r}, colPerThread>, rowPerThread>;
    ${_}
  }
`;
  }, gp = (e, t, r, i, n = !1) => {
    let [s, a, o, u] = i, l = Ue(i[0].type.tensor);
    return `
    fn mm_readA(batch: i32, row: i32, colIn: i32, batchIndices: ${s.type.indices}) -> ${Ve(e, l)} {
      var value = ${Ve(e, l)}(0.0);
      let col = colIn * ${e};
      if(row < uniforms.dim_a_outer && col < uniforms.dim_inner)
      {
        var aIndices: ${a.type.indices};
        ${sn("aIndices", a, a.rank - 2, s.rank, "batchIndices")}
        ${a.indicesSet("aIndices", a.rank - 2, "u32(row)")}
        ${a.indicesSet("aIndices", a.rank - 1, "u32(colIn)")}
        value = ${a.getByIndices("aIndices")};
      }
      return value;
    }

    fn mm_readB(batch: i32, row: i32, colIn: i32, batchIndices: ${s.type.indices}) -> ${Ve(e, l)} {
      var value = ${Ve(e, l)}(0.0);
      let col = colIn * ${e};
      if(row < uniforms.dim_inner && col < uniforms.dim_b_outer)
      {
        var bIndices: ${o.type.indices};
        ${sn("bIndices", o, o.rank - 2, s.rank, "batchIndices")}
        ${o.indicesSet("bIndices", o.rank - 2, "u32(row)")}
        ${o.indicesSet("bIndices", o.rank - 1, "u32(colIn)")}
        value = ${o.getByIndices("bIndices")};
      }
      return value;
    }

    fn mm_write(batch: i32, row: i32, colIn: i32, valueIn: ${Ve(e, l)}) {
      let col = colIn * ${e};
      if (row < uniforms.dim_a_outer && col < uniforms.dim_b_outer) {
        var value = valueIn;
        let coords = vec3<i32>(batch, row, colIn);
        ${t ? `value = value + ${n ? "bias[colIn]" : `${Ve(e, l)}(bias[row])`};` : ""}
        ${r}
        ${u.setByIndices("vec3<u32>(coords)", "value")}
      }
    }
    `;
  }, ps = (e, t, r, i, n = !1, s) => {
    let a = e[0].dims, o = e[1].dims, u = a.slice(0, -2), l = o.slice(0, -2), d = i ? i.slice(0, -2) : r.slice(0, -2), c = T.size(d), p = a[a.length - 2], h = a[a.length - 1], f = o[o.length - 1], y = h % 4 === 0 && f % 4 === 0, _ = p <= 8 ? [4, 1, 1] : [4, 4, 1], g = [8, 8, 1], m = [Math.ceil(f / g[0] / _[0]), Math.ceil(p / g[1] / _[1]), Math.ceil(c / g[2] / _[2])], $ = y ? 4 : 1, w = [...u, p, h / $], b = w.length, v = [...l, h, f / $], x = v.length, k = [c, p, f / $], S = [{ type: 6, data: p }, { type: 6, data: f }, { type: 6, data: h }];
    Yr(t, S), S.push(...P(d, w, v));
    let z = ["rank", "rank"], V = e.length > 2;
    V && (S.push(...P(e[2].dims)), z.push("rank")), S.push(...P(k));
    let q = (H) => {
      let K = d.length, X = dl("batchDims", e[0].dataType, K, 1), j = Ue(e[0].dataType), C = E("a", e[0].dataType, b, $), ue = E("b", e[1].dataType, x, $), J = O("result", e[0].dataType, k.length, $), Z = [C, ue];
      if (V) {
        let ze = n ? $ : 1;
        Z.push(E("bias", e[2].dataType, e[2].dims.length, ze));
      }
      let A = [{ name: "dim_a_outer", type: "i32" }, { name: "dim_b_outer", type: "i32" }, { name: "dim_inner", type: "i32" }];
      Zr(t, A);
      let M = Ue(J.type.tensor), R = Xr(t, J.type.value, M), B = gp($, V, R, [X, C, ue, J], n);
      return `
  ${H.registerUniforms(A).registerInternalVariables(X).declareVariables(...Z, J)}
  ${B}
  ${y ? Bo(_, g, j, X) : Do(_, g, j, X)}
                   `;
    };
    return { name: "MatMul", shaderCache: { hint: `${_};${t.activation};${y};${n}`, inputDependencies: z }, getRunData: () => ({ outputs: [{ dims: s ? s(r) : r, dataType: e[0].dataType }], dispatchGroup: { x: m[0], y: m[1], z: m[2] }, programUniforms: S }), getShaderSource: q };
  };
}), yp, Rg, B_ = I(() => {
  "use strict";
  G(), lr(), Q(), ei(), ml(), M_(), _l(), yp = (e, t, r, i, n = !1, s, a = 4, o = 4, u = 4, l = "f32") => {
    let d = (S) => {
      switch (S) {
        case 1:
          return "resData = x[xIndex];";
        case 3:
          return `resData = vec3<${l}>(x[xIndex], x[xIndex + 1], x[xIndex + 2]);`;
        case 4:
          return "resData = x[xIndex / 4];";
        default:
          throw new Error(`innerElementSize ${S} is not supported.`);
      }
    }, c = (S) => {
      switch (S) {
        case 1:
          return "return w[row * i32(uniforms.w_shape[3]) + colIn];";
        case 4:
          return "return w[row * i32(uniforms.w_shape[3]) / 4 + colIn];";
        default:
          throw new Error(`innerElementSize ${S} is not supported.`);
      }
    }, p = e ? `
    let coord = vec4<i32>(batch, xRow, xCol, xCh);
    ` : `
    let coord = vec4<i32>(batch, xCh, xRow, xCol);
    `, h = e ? `
    let coords = vec4<i32>(
      batch,
      row / outWidth,
      row % outWidth,
      col);
    ` : `
    let coords = vec4<i32>(
      batch,
      row,
      col / outWidth,
      col % outWidth);
    `, f = e ? "i32(uniforms.x_shape[1])" : "i32(uniforms.x_shape[2])", y = e ? "i32(uniforms.x_shape[2])" : "i32(uniforms.x_shape[3])", _ = e ? "row" : "col", g = e ? "col" : "row", m = `
    let inChannels = i32(uniforms.w_shape[2]);
    let outWidth = ${e ? "i32(uniforms.result_shape[2])" : "i32(uniforms.result_shape[3])"};
    let outRow = ${_} / outWidth;
    let outCol = ${_} % outWidth;

    let WRow = ${g} / (i32(uniforms.w_shape[1]) * inChannels);
    let WCol = ${g} / inChannels % i32(uniforms.w_shape[1]);
    let xRow = outRow * uniforms.stride[0] + uniforms.dilation[0] * WRow - uniforms.pad[0];
    let xCol = outCol * uniforms.stride[1] + uniforms.dilation[1] * WCol - uniforms.pad[1];
    let xCh = ${g} % inChannels;
    var resData = ${Ve(a, l)}(0.0);
    // The bounds checking is always needed since we use it to pad zero for
    // the 'same' padding type.
    if (xRow >= 0 && xRow < ${f} && xCol >= 0 && xCol < ${y}) {
      ${p}
      let xIndex = getIndexFromCoords4D(coord, vec4<i32>(uniforms.x_shape));
      ${d(a)}
    }
    return resData;`, $ = e ? t && i ? `
    let col = colIn * ${a};
    ${m}` : `
    let col = colIn * ${a};
    if (row < uniforms.dim_a_outer && col < uniforms.dim_inner) {
      ${m}
    }
    return ${Ve(a, l)}(0.0);` : i && r ? `
    let col = colIn * ${a};
    ${m}` : `
    let col = colIn * ${a};
    if (row < uniforms.dim_inner && col < uniforms.dim_b_outer) {
      ${m}
    }
    return ${Ve(a, l)}(0.0);`, w = e ? i && r ? c(o) : `
    let col = colIn * ${o};
    if (row < uniforms.dim_inner && col < uniforms.dim_b_outer) {
      ${c(o)}
    }
    return ${Ve(o, l)}(0.0);` : `
    let col = colIn * ${o};
    if (row < uniforms.dim_inner && col < uniforms.dim_a_outer) {
      ${c(o)}
    }
    return ${Ve(o, l)}(0.0);`, b = Ve(u, l), v = Ve(e ? a : o, l), x = Ve(e ? o : a, l), k = Xr(s, b, l);
    return `
    fn mm_readA(batch: i32, row : i32, colIn : i32) -> ${v} {
      ${e ? $ : w}
    }

    fn mm_readB(batch: i32, row : i32, colIn : i32) -> ${x} {
      ${e ? w : $}
    }

    fn mm_write(batch: i32, row : i32, colIn : i32, valueIn : ${b}) {
      let col = colIn * ${u};
      if (row < uniforms.dim_a_outer && col < uniforms.dim_b_outer)
      {
      var value = valueIn;
      let outWidth = ${e ? "i32(uniforms.result_shape[2])" : "i32(uniforms.result_shape[3])"};
      ${h}
      ${zg(n)}
      ${k}
      setOutputAtCoords(coords[0], coords[1], coords[2], coords[3], value);
      }
    }`;
  }, Rg = (e, t, r, i, n, s, a, o, u) => {
    let l = t.format === "NHWC", d = l ? e[0].dims[3] : e[0].dims[1], c = r[0], p = l ? r[2] : r[3], h = l ? r[1] : r[2], f = l ? r[3] : r[1], y = l && (d % 4 === 0 || d % 3 === 0) && f % 4 === 0, _ = l ? f : p * h, g = l ? p * h : f, m = [8, 8, 1], $ = i <= 8 ? [4, 1, 1] : [4, 4, 1], w = [Math.ceil(_ / m[0] / $[0]), Math.ceil(g / m[1] / $[1]), Math.ceil(c / m[2] / $[2])];
    ee("verbose", () => `[conv2d_mm_webgpu] dispatch = ${w}`);
    let b = y ? l && d % 4 !== 0 ? 3 : 4 : 1, v = m[1] * $[1], x = m[0] * $[0], k = Math.max(m[0] * b, m[1]), S = i % v === 0, z = n % x === 0, V = s % k === 0, q = y ? [b, 4, 4] : [1, 1, 1], H = [{ type: 6, data: i }, { type: 6, data: n }, { type: 6, data: s }, { type: 6, data: [t.pads[0], t.pads[1]] }, { type: 6, data: t.strides }, { type: 6, data: t.dilations }];
    Yr(t, H), H.push(...P(e[0].dims, e[1].dims));
    let K = ["rank", "rank"];
    a && (H.push(...P(e[2].dims)), K.push("rank")), H.push(...P(r));
    let X = (j) => {
      let C = [{ name: "dim_a_outer", type: "i32" }, { name: "dim_b_outer", type: "i32" }, { name: "dim_inner", type: "i32" }, { name: "pad", type: "i32", length: 2 }, { name: "stride", type: "i32", length: 2 }, { name: "dilation", type: "i32", length: 2 }];
      Zr(t, C);
      let ue = y ? 4 : 1, J = Ue(e[0].dataType), Z = `
      fn setOutputAtIndex(flatIndex : i32, value : ${y ? `vec4<${J}>` : J}) {
        result[flatIndex] = ${y ? `vec4<${J}>` : J}(value);
      }
      fn setOutputAtCoords(d0 : i32, d1 : i32, d2 : i32, d3 : i32, value : ${y ? `vec4<${J}>` : J}) {
        let flatIndex = getOutputIndexFromCoords(vec4<i32>(d0, d1, d2, d3));
        setOutputAtIndex(flatIndex ${y ? "/ 4" : ""}, value);
      }`, A = E("x", e[0].dataType, e[0].dims.length, b === 3 ? 1 : b), M = E("w", e[1].dataType, e[1].dims.length, ue), R = [A, M], B = O("result", e[0].dataType, r.length, ue);
      if (a) {
        let ze = E("bias", e[2].dataType, e[2].dims.length, ue);
        R.push(ze), Z += `
        fn getBiasByOutputCoords(coords : vec4<i32>) -> ${y ? `vec4<${J}>` : J} {
          return bias[coords.${l ? "w" : "y"}${y ? "/ 4" : ""}];
        }`;
      }
      return `
        ${Og("uniforms.result_strides")}
        //struct Uniforms { xShape : vec4<i32>, wShape : vec4<i32>, outShape : vec4<i32>,
        //  outShapeStrides: vec3<i32>, filterDims : vec2<i32>, pad : vec2<i32>, stride : vec2<i32>,
        //  dilation : vec2<i32>, dimAOuter : i32, dimBOuter : i32, dimInner : i32 };
        ${j.registerUniforms(C).declareVariables(...R, B)}
        ${Z}
        ${yp(l, S, z, V, a, t, q[0], q[1], q[2], J)}
        ${y ? Bo($, m, J, void 0, !l, k) : Do($, m, J, void 0, !l, k, !1, void 0, o)}`;
    };
    return { name: "Conv2DMatMul", shaderCache: { hint: `${t.cacheKey};${b};${y};${S};${z};${V};${v};${x};${k}`, inputDependencies: K }, getRunData: () => ({ outputs: [{ dims: u ? u(r) : r, dataType: e[0].dataType }], dispatchGroup: { x: w[0], y: w[1], z: w[2] }, programUniforms: H }), getShaderSource: X };
  };
}), _p, Oa, Gi, $p, Ra, wp, Mg, Bg, D_ = I(() => {
  "use strict";
  G(), lr(), Y(), Q(), ei(), ml(), _p = (e) => {
    let t = 1;
    for (let r = 0; r < e.length; r++) t *= e[r];
    return t;
  }, Oa = (e) => typeof e == "number" ? [e, e, e] : e, Gi = (e, t) => t <= 1 ? e : e + (e - 1) * (t - 1), $p = (e, t, r, i = 1) => {
    let n = Gi(t, i);
    return Math.floor((e[0] * (r - 1) - r + n) / 2);
  }, Ra = (e, t, r, i, n) => {
    n == null && (n = $p(e, t[0], i[0]));
    let s = [0, 0, 0, r];
    for (let a = 0; a < 3; a++) e[a] + 2 * n >= t[a] && (s[a] = Math.trunc((e[a] - t[a] + 2 * n) / i[a] + 1));
    return s;
  }, wp = (e, t, r, i, n, s, a, o, u, l) => {
    let d, c, p, h;
    if (e === "VALID" && (e = 0), typeof e == "number") {
      d = { top: e, bottom: e, left: e, right: e, front: e, back: e };
      let f = Ra([t, r, i, 1], [o, u, l], 1, [n, s, a], e);
      c = f[0], p = f[1], h = f[2];
    } else if (Array.isArray(e)) {
      if (!e.every((y, _, g) => y === g[0])) throw Error(`Unsupported padding parameter: ${e}`);
      d = { top: e[0], bottom: e[1], left: e[2], right: e[3], front: e[4], back: e[5] };
      let f = Ra([t, r, i, 1], [o, u, l], 1, [n, s, a], e[0]);
      c = f[0], p = f[1], h = f[2];
    } else if (e === "SAME_UPPER") {
      c = Math.ceil(t / n), p = Math.ceil(r / s), h = Math.ceil(i / a);
      let f = (c - 1) * n + o - t, y = (p - 1) * s + u - r, _ = (h - 1) * a + l - i, g = Math.floor(f / 2), m = f - g, $ = Math.floor(y / 2), w = y - $, b = Math.floor(_ / 2), v = _ - b;
      d = { top: $, bottom: w, left: b, right: v, front: g, back: m };
    } else throw Error(`Unknown padding parameter: ${e}`);
    return { padInfo: d, outDepth: c, outHeight: p, outWidth: h };
  }, Mg = (e, t, r, i, n, s = !1, a = "channelsLast") => {
    let o, u, l, d, c;
    if (a === "channelsLast") [o, u, l, d, c] = e;
    else if (a === "channelsFirst") [o, c, u, l, d] = e;
    else throw new Error(`Unknown dataFormat ${a}`);
    let [p, , h, f, y] = t, [_, g, m] = Oa(r), [$, w, b] = Oa(i), v = Gi(h, $), x = Gi(f, w), k = Gi(y, b), { padInfo: S, outDepth: z, outHeight: V, outWidth: q } = wp(n, u, l, d, _, g, m, v, x, k), H = s ? p * c : p, K = [0, 0, 0, 0, 0];
    return a === "channelsFirst" ? K = [o, H, z, V, q] : a === "channelsLast" && (K = [o, z, V, q, H]), { batchSize: o, dataFormat: a, inDepth: u, inHeight: l, inWidth: d, inChannels: c, outDepth: z, outHeight: V, outWidth: q, outChannels: H, padInfo: S, strideDepth: _, strideHeight: g, strideWidth: m, filterDepth: h, filterHeight: f, filterWidth: y, effectiveFilterDepth: v, effectiveFilterHeight: x, effectiveFilterWidth: k, dilationDepth: $, dilationHeight: w, dilationWidth: b, inShape: e, outShape: K, filterShape: t };
  }, Bg = (e, t, r, i, n, s) => {
    let a = s === "channelsLast", o = a ? e[0].dims[3] : e[0].dims[1], u = !1, l = [64, 1, 1], d = { x: r.map((m, $) => $) }, c = [Math.ceil(_p(d.x.map((m) => r[m])) / l[0]), 1, 1];
    ee("verbose", () => `[conv3d_naive_webgpu] dispatch = ${c}`);
    let p = u ? a && o % 4 !== 0 ? 3 : 4 : 1, h = T.size(r), f = [{ type: 12, data: h }, { type: 12, data: i }, { type: 12, data: n }, { type: 12, data: t.strides }, { type: 12, data: t.dilations }];
    Yr(t, f), f.push(...P(e[0].dims, e[1].dims));
    let y = ["rank", "rank"], _ = e.length === 3;
    _ && (f.push(...P(e[2].dims)), y.push("rank")), f.push(...P(r));
    let g = (m) => {
      let $ = [{ name: "output_size", type: "u32" }, { name: "filter_dims", type: "u32", length: i.length }, { name: "pads", type: "u32", length: n.length }, { name: "strides", type: "u32", length: t.strides.length }, { name: "dilations", type: "u32", length: t.dilations.length }];
      Zr(t, $);
      let w = u ? 4 : 1, b = Ue(e[0].dataType), v = E("x", e[0].dataType, e[0].dims.length, p === 3 ? 1 : p), x = E("W", e[1].dataType, e[1].dims.length, w), k = [v, x], S = O("result", e[0].dataType, r.length, w), z = "";
      if (_) {
        let H = E("bias", e[2].dataType, e[2].dims.length, w);
        k.push(H), z += `
        fn getBiasByOutputCoords(coords : array<u32, 5>) -> ${u ? `vec4<${b}>` : b} {
          return bias[${a ? L("coords", 4, 5) : L("coords", 1, 5)}${u ? "/ 4" : ""}];
        }`;
      }
      let V = Ve(p, b), q = Xr(t, V, b);
      return `
            ${z}
            fn getX(d0 : u32, d1 : u32, d2 : u32, d3 : u32, d4 : u32) -> ${b} {
              let aIndices = array<u32, 5>(d0, d1, d2, d3, d4);
              return ${v.getByIndices("aIndices")};
            }
            fn getW(d0 : u32, d1 : u32, d2 : u32, d3 : u32, d4 : u32) -> ${b} {
              let aIndices = array<u32, 5>(d0, d1, d2, d3, d4);
              return ${x.getByIndices("aIndices")};
            }
          ${m.registerUniforms($).declareVariables(...k, S)}
          ${m.mainStart()}
          ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
              let coords = ${S.offsetToIndices("global_idx")};
              let batch = ${L("coords", 0, v.rank)};
              let d2 = ${a ? L("coords", v.rank - 1, v.rank) : L("coords", 1, v.rank)};
              let xFRCCorner = vec3<u32>(${a ? L("coords", 1, v.rank) : L("coords", 2, v.rank)},
              ${a ? L("coords", 2, v.rank) : L("coords", 3, v.rank)},
              ${a ? L("coords", 3, v.rank) : L("coords", 4, v.rank)}) * uniforms.strides - uniforms.pads;
              let xFCorner = xFRCCorner.x;
              let xRCorner = xFRCCorner.y;
              let xCCorner = xFRCCorner.z;
              let xShapeY = ${a ? L("uniforms.x_shape", 1, v.rank) : L("uniforms.x_shape", 2, v.rank)};
              let xShapeZ = ${a ? L("uniforms.x_shape", 2, v.rank) : L("uniforms.x_shape", 3, v.rank)};
              let xShapeW = ${a ? L("uniforms.x_shape", 3, v.rank) : L("uniforms.x_shape", 4, v.rank)};
              let xShapeU = ${a ? L("uniforms.x_shape", 4, v.rank) : L("uniforms.x_shape", 1, v.rank)};
              let inputDepthNearestVec4 = (xShapeU / 4) * 4;
              let inputDepthVec4Remainder = xShapeU % 4;

              var value = ${b}(0);
              for (var wF = 0u; wF < uniforms.filter_dims[0]; wF++) {
                let xF = xFCorner + wF * uniforms.dilations[0];
                if (xF < 0 || xF >= xShapeY) {
                  continue;
                }

                for (var wR = 0u; wR < uniforms.filter_dims[1]; wR++) {
                  let xR = xRCorner + wR * uniforms.dilations[1];
                  if (xR < 0 || xR >= xShapeZ) {
                    continue;
                  }

                  for (var wC = 0u; wC < uniforms.filter_dims[2]; wC++) {
                    let xC = xCCorner + wC * uniforms.dilations[2];
                    if (xC < 0 || xC >= xShapeW) {
                      continue;
                    }

                    for (var d1 = 0u; d1 < inputDepthNearestVec4; d1 += 4) {
                      ${a ? `let xValues = vec4<${b}>(
                               getX(batch, xF, xR, xC, d1),
                               getX(batch, xF, xR, xC, d1 + 1),
                               getX(batch, xF, xR, xC, d1 + 2),
                               getX(batch, xF, xR, xC, d1 + 3));
                            ` : `let xValues = vec4<${b}>(
                               getX(batch, d1, xF, xR, xC),
                               getX(batch, d1 + 1, xF, xR, xC),
                               getX(batch, d1 + 2, xF, xR, xC),
                               getX(batch, d1 + 3, xF, xR, xC));
                            `}
                            let wValues = vec4<${b}>(
                              getW(d2, d1, wF, wR, wC),
                              getW(d2, d1 + 1, wF, wR, wC),
                              getW(d2, d1 + 2, wF, wR, wC),
                              getW(d2, d1 + 3, wF, wR, wC));
                      value += dot(xValues, wValues);
                    }
                    if (inputDepthVec4Remainder == 1) {
                        ${a ? `value += getX(batch, xF, xR, xC, inputDepthNearestVec4)
                          * getW(d2, inputDepthNearestVec4, wF, wR, wC);` : `value += getX(batch, inputDepthNearestVec4, xF, xR, xC)
                          * getW(d2, inputDepthNearestVec4, wF, wR, wC);`}
                    } else if (inputDepthVec4Remainder == 2) {
                      ${a ? `let xValues = vec2<${b}>(
                        getX(batch, xF, xR, xC, inputDepthNearestVec4),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 1));
                      ` : `let xValues = vec2<${b}>(
                        getX(batch, inputDepthNearestVec4, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 1, xF, xR, xC));
                    `}
                    let wValues = vec2<${b}>(
                      getW(d2, inputDepthNearestVec4, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 1, wF, wR, wC));
                      value += dot(xValues, wValues);
                    } else if (inputDepthVec4Remainder == 3) {
                      ${a ? `let xValues = vec3<${b}>(
                        getX(batch, xF, xR, xC, inputDepthNearestVec4),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 1),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 2));
                      ` : `let xValues = vec3<${b}>(
                        getX(batch, inputDepthNearestVec4, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 1, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 2, xF, xR, xC));
                    `}
                    let wValues = vec3<${b}>(
                      getW(d2, inputDepthNearestVec4, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 1, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 2, wF, wR, wC));
                      value += dot(xValues, wValues);
                    }
                  }
                }
              }
              ${_ ? "value = value + getBiasByOutputCoords(coords)" : ""};
              ${q}
              result[global_idx] = ${b}(value);
          }`;
    };
    return { name: "Conv3DNaive", shaderCache: { hint: `${t.cacheKey};${a};${p};${_}`, inputDependencies: y }, getRunData: () => ({ outputs: [{ dims: r, dataType: e[0].dataType }], dispatchGroup: { x: c[0], y: c[1], z: c[2] }, programUniforms: f }), getShaderSource: g };
  };
}), Dg, Lg, L_ = I(() => {
  "use strict";
  G(), Y(), Q(), ei(), Dg = (e, t, r, i) => {
    let n = e.length > 2, s = n ? "value += b[output_channel];" : "", a = e[0].dims, o = e[1].dims, u = t.format === "NHWC", l = u ? r[3] : r[1], d = l / t.group, c = u && d >= 4 ? $e(l) : 1, p = T.size(r) / c, h = [{ type: 12, data: p }, { type: 12, data: t.dilations }, { type: 12, data: [t.strides[0], t.strides[1]] }, { type: 12, data: [t.pads[0], t.pads[1]] }, { type: 12, data: d }];
    Yr(t, h), h.push(...P(a, [o[0], o[1], o[2], o[3] / c]));
    let f = n ? ["rank", "rank", "rank"] : ["rank", "rank"];
    h.push(...P([r[0], r[1], r[2], r[3] / c]));
    let y = (_) => {
      let g = O("output", e[0].dataType, r.length, c), m = Ue(g.type.tensor), $ = Xr(t, g.type.value, m), w = E("x", e[0].dataType, a.length), b = E("w", e[1].dataType, o.length, c), v = [w, b];
      n && v.push(E("b", e[2].dataType, e[2].dims, c));
      let x = [{ name: "output_size", type: "u32" }, { name: "dilations", type: "u32", length: t.dilations.length }, { name: "strides", type: "u32", length: 2 }, { name: "pads", type: "u32", length: 2 }, { name: "output_channels_per_group", type: "u32" }];
      Zr(t, x);
      let k = u ? `
      for (var wHeight: u32 = 0u; wHeight < uniforms.w_shape[0]; wHeight++) {
        let xHeight = xRCCorner.x + wHeight * uniforms.dilations[0];

        if (xHeight < 0u || xHeight >= uniforms.x_shape[1]) {
          continue;
        }

        for (var wWidth: u32 = 0u; wWidth < uniforms.w_shape[1]; wWidth++) {
          let xWidth = xRCCorner.y + wWidth * uniforms.dilations[1];
          if (xWidth < 0u || xWidth >= uniforms.x_shape[2]) {
            continue;
          }

          for (var wInChannel: u32 = 0u; wInChannel < uniforms.w_shape[2]; wInChannel++) {
            let input_channel = in_channel_offset + wInChannel;
            let xVal = ${w.get("batch", "xHeight", "xWidth", "input_channel")};
            let wVal = ${b.get("wHeight", "wWidth", "wInChannel", "output_channel")};
            value += xVal * wVal;
          }
        }
      }
      ` : `
      for (var wInChannel: u32 = 0u; wInChannel < uniforms.w_shape[1]; wInChannel++) {
        let input_channel = in_channel_offset + wInChannel;
        for (var wHeight: u32 = 0u; wHeight < uniforms.w_shape[2]; wHeight++) {
          let xHeight = xRCCorner.x + wHeight * uniforms.dilations[0];

          if (xHeight < 0u || xHeight >= uniforms.x_shape[2]) {
            continue;
          }

          for (var wWidth: u32 = 0u; wWidth < uniforms.w_shape[3]; wWidth++) {
            let xWidth = xRCCorner.y + wWidth * uniforms.dilations[1];
            if (xWidth < 0u || xWidth >= uniforms.x_shape[3]) {
              continue;
            }

            let xVal = ${w.get("batch", "input_channel", "xHeight", "xWidth")};
            let wVal = ${b.get("output_channel", "wInChannel", "wHeight", "wWidth")};
            value += xVal * wVal;
          }
        }
      }
      `;
      return `
  ${_.registerUniforms(x).declareVariables(...v, g)}

  ${_.mainStart()}
    ${_.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let outputIndices = ${g.offsetToIndices("global_idx")};
    let batch: u32 = outputIndices[0];
    let output_channel: u32 = outputIndices[${u ? 3 : 1}];
    let xRCCorner: vec2<u32> = vec2<u32>(outputIndices[${u ? 1 : 2}], outputIndices[${u ? 2 : 3}]) * uniforms.strides - uniforms.pads;
    let group_id: u32 = output_channel * ${c} / uniforms.output_channels_per_group;
    var in_channel_offset = group_id * uniforms.w_shape[${u ? 2 : 1}];

    var value: ${g.type.value} = ${g.type.value}(0);
    ${k}
    ${s}
    ${$}
    ${g.setByOffset("global_idx", "value")}
  }`;
    };
    return { name: "GroupedConv", shaderCache: { hint: `${t.cacheKey}_${c}`, inputDependencies: f }, getRunData: () => ({ outputs: [{ dims: i ? i(r) : r, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(p / 64) }, programUniforms: h }), getShaderSource: y };
  }, Lg = (e, t, r, i) => {
    let n = e.length > 2, s = $e(r[3]), a = $e(r[2]), o = T.size(r) / s / a, u = [e[0].dims[0], e[0].dims[1], e[0].dims[2], e[0].dims[3] / s], l = [e[1].dims[0], e[1].dims[1], e[1].dims[2], e[1].dims[3] / s], d = [r[0], r[1], r[2], r[3] / s], c = [{ type: 12, data: o }, { type: 6, data: [t.strides[0], t.strides[1]] }, { type: 6, data: [t.pads[0], t.pads[1]] }];
    Yr(t, c), c.push(...P(u, l, d));
    let p = (a - 1) * t.strides[1] + l[1], h = (f) => {
      let y = O("output", e[0].dataType, d.length, s), _ = Ue(y.type.tensor), g = Xr(t, y.type.value, _), m = E("x", e[0].dataType, u.length, s), $ = E("w", e[1].dataType, l.length, s), w = [m, $];
      n && w.push(E("b", e[2].dataType, e[2].dims, s));
      let b = n ? "value += b[output_channel];" : "", v = [{ name: "output_size", type: "u32" }, { name: "strides", type: "i32", length: 2 }, { name: "pads", type: "i32", length: 2 }];
      return Zr(t, v), `
  ${f.registerUniforms(v).declareVariables(...w, y)}
  ${f.mainStart()}
    ${f.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let width0 = uniforms.output_shape[3];
    let output_channel = global_idx % width0;
    var index1 = global_idx / width0;
    let width1 = uniforms.output_shape[2] / ${a}u;
    let col = (index1 % width1) * ${a}u;
    index1 = index1 / width1;
    let row = index1 % uniforms.output_shape[1];
    let batch = index1 / uniforms.output_shape[1];

    let x_corner = vec2<i32>(i32(row), i32(col)) * uniforms.strides - uniforms.pads;

    var x_vals: array<${m.type.value}, ${p}>;
    var values: array<${y.type.value}, ${a}>;
    let input_channel = output_channel;
    // Use constant instead of uniform can give better performance for w's height/width.
    for (var w_height: u32 = 0u; w_height < ${l[0]}; w_height++) {
      let x_height = x_corner.x + i32(w_height);
      if (x_height >= 0 && u32(x_height) < uniforms.x_shape[1]) {
        for (var i = 0; i < ${p}; i++) {
          let x_width = x_corner.y + i;
          if (x_width >= 0 && u32(x_width) < uniforms.x_shape[2]) {
            x_vals[i] = ${m.get("batch", "u32(x_height)", "u32(x_width)", "input_channel")};
          } else {
            x_vals[i] = ${m.type.value}(0);
          }
        }
        for (var w_width: u32 = 0u; w_width < ${l[1]}; w_width++) {
          let w_val = ${$.get("w_height", "w_width", "0", "output_channel")};
          for (var i = 0u; i < ${a}u; i++) {
            values[i] = fma(x_vals[i * u32(uniforms.strides[1]) + w_width], w_val, values[i]);
          }
        }
      }
    }

    for (var i = 0u; i < ${a}u; i++) {
      var value = values[i];
      ${b}
      ${g}
      ${y.set("batch", "row", "col + i", "output_channel", "value")};
    }
  }`;
    };
    return { name: "GroupedConv-Vectorize", shaderCache: { hint: `${t.cacheKey};${s};${a};${p};${l[0]};${l[1]}`, inputDependencies: n ? ["rank", "rank", "type"] : ["rank", "rank"] }, getRunData: () => ({ outputs: [{ dims: i ? i(r) : r, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(o / 64) }, programUniforms: c }), getShaderSource: h };
  };
}), bp, On, vp, Rn, Lo, Ma, xp, Tp, Po, P_ = I(() => {
  "use strict";
  Y(), B_(), D_(), _l(), L_(), ei(), yl(), zr(), bp = (e, t, r, i, n, s) => {
    let a = e[0], o = e.slice(s ? 1 : 2, s ? 3 : 4), u = o.length, l = t[0], d = t.slice(2).map((p, h) => p + (p - 1) * (r[h] - 1)), c = o.map((p, h) => p + i[h] + i[h + u]).map((p, h) => Math.floor((p - d[h] + n[h]) / n[h]));
    return c.splice(0, 0, a), c.splice(s ? 3 : 1, 0, l), c;
  }, On = [2, 3, 1, 0], vp = (e, t) => {
    if (!e || e.length !== 2 && e.length !== 3) throw new Error("Conv requires 2 or 3 inputs");
    if (e[0].dims.length > 5) throw new Error("greater than 5D is not supported");
    if (e[0].dims.length !== e[1].dims.length) throw new Error("filter does not have same dimension as input");
    let r = e[0].dims[t.format === "NHWC" ? e[0].dims.length - 1 : 1], i = e[1].dims[1] * t.group;
    if (r !== i) throw new Error("FILTER_IN_CHANNEL should be equal to DATA_CHANNEL");
    if (e.length === 3 && (e[2].dims.length !== 1 || e[1].dims[0] !== e[2].dims[0])) throw new Error("invalid bias");
    let n = e[0].dims.length - 2;
    if (t.dilations.length !== n) throw new Error(`dilations should be ${n}D`);
    if (t.strides.length !== n) throw new Error(`strides should be ${n}D`);
    if (t.pads.length !== n * 2) throw new Error(`pads should be ${n * 2}D`);
    if (t.kernelShape.length !== 0 && t.kernelShape.length !== e[1].dims.length - 2) throw new Error("invalid kernel shape");
  }, Rn = (e, t) => {
    let r = e.kernelShape.slice();
    r.length < t[1].dims.length - 2 && r.push(...Array(t[1].dims.length - 2 - r.length).fill(0));
    for (let s = 2; s < t[1].dims.length; ++s) r[s - 2] === 0 && (r[s - 2] = t[1].dims[s]);
    let i = e.pads.slice();
    ds.adjustPadsBasedOnAutoPad(t[0].dims, e.strides, e.dilations, r, i, e.format === "NHWC", e.autoPad);
    let n = Object.assign({}, e);
    return Object.assign(n, { kernelShape: r, pads: i }), n;
  }, Lo = (e) => {
    let t = fl(e), r = e.format, i = ["NOTSET", "VALID", "SAME_UPPER", "SAME_LOWER"][e.auto_pad], n = e.dilations, s = e.group, a = e.kernel_shape, o = e.pads, u = e.strides, l = e.w_is_const();
    return { autoPad: i, format: r, dilations: n, group: s, kernelShape: a, pads: o, strides: u, wIsConst: l, ...t, cacheKey: `${e.format};${t.activation};` };
  }, Ma = (e, t, r, i) => {
    let n = r.format === "NHWC", s = bp(t[0].dims, t[1].dims, r.dilations, r.pads, r.strides, n);
    if (r.group !== 1) {
      let v = [t[0]];
      if (n) {
        let x = e.kernelCustomData.wT ?? e.compute(ht(t[1], On), { inputs: [1], outputs: [r.wIsConst ? -2 : -1] })[0];
        r.wIsConst && !e.kernelCustomData.wT && (e.kernelCustomData.wT = x), v.push(x);
      } else v.push(t[1]);
      t.length === 3 && v.push(t[2]), !e.adapterInfo.isArchitecture("ampere") && n && t[1].dims[0] === r.group && t[1].dims[1] === 1 && r.dilations[0] === 1 && r.dilations[1] === 1 ? e.compute(Lg(v, r, s, i), { inputs: v }) : e.compute(Dg(v, r, s, i), { inputs: v });
      return;
    }
    let a = t.length === 3, o = t[0].dims[n ? 1 : 2], u = t[0].dims[n ? 2 : 3], l = t[0].dims[n ? 3 : 1], d = t[1].dims[2], c = t[1].dims[3], p = s[n ? 1 : 2], h = s[n ? 2 : 3], f = s[n ? 3 : 1], y = n && d === o && c === u && r.pads[0] === 0 && r.pads[1] === 0;
    if (y || d === 1 && c === 1 && r.dilations[0] === 1 && r.dilations[1] === 1 && r.strides[0] === 1 && r.strides[1] === 1 && r.pads[0] === 0 && r.pads[1] === 0) {
      let v = s[0], x, k, S, z = [];
      if (n) {
        let H = e.kernelCustomData.wT ?? e.compute(ht(t[1], On), { inputs: [1], outputs: [r.wIsConst ? -2 : -1] })[0];
        if (r.wIsConst && !e.kernelCustomData.wT && (e.kernelCustomData.wT = H), y) {
          let K = o * u * l;
          x = t[0].reshape([1, v, K]), k = H.reshape([1, K, f]), S = [1, v, f];
        } else x = t[0].reshape([v, o * u, l]), k = H.reshape([1, l, f]), S = [v, p * h, f];
        z.push(x), z.push(k);
      } else x = t[0].reshape([v, l, o * u]), k = t[1].reshape([1, f, l]), S = [v, f, p * h], z.push(k), z.push(x);
      a && z.push(t[2]);
      let V = S[2], q = z[0].dims[z[0].dims.length - 1];
      V < 8 && q < 8 ? e.compute(gl(z, r, s, S, n, i), { inputs: z }) : e.compute(ps(z, r, s, S, n, i), { inputs: z });
      return;
    }
    let _ = !0, g = e.kernelCustomData.wT ?? e.compute(ht(t[1], On), { inputs: [1], outputs: [r.wIsConst ? -2 : -1] })[0];
    r.wIsConst && !e.kernelCustomData.wT && (e.kernelCustomData.wT = g);
    let m = [t[0], g];
    a && m.push(t[2]);
    let $ = n ? p * h : f, w = n ? f : p * h, b = d * c * l;
    e.compute(Rg(m, r, s, $, w, b, a, _, i), { inputs: m });
  }, xp = (e, t) => {
    let r = t.format === "NHWC", i = [e.inputs[0].reshape(r ? [e.inputs[0].dims[0], 1, e.inputs[0].dims[1], e.inputs[0].dims[2]] : [e.inputs[0].dims[0], e.inputs[0].dims[1], 1, e.inputs[0].dims[2]]), e.inputs[1].reshape([e.inputs[1].dims[0], e.inputs[1].dims[1], 1, e.inputs[1].dims[2]])];
    e.inputs.length === 3 && i.push(e.inputs[2]);
    let n = [0, t.pads[0], 0, t.pads[1]], s = [1].concat(t.strides), a = [1].concat(t.dilations), o = [1].concat(t.kernelShape), u = Rn({ ...t, pads: n, strides: s, dilations: a, kernelShape: o }, i);
    Ma(e, i, u, (l) => r ? [l[0], l[2], l[3]] : [l[0], l[1], l[3]]);
  }, Tp = (e, t, r) => {
    let i = r.format === "NHWC" ? "channelsLast" : "channelsFirst", n = Rn(r, t), s = r.autoPad === "NOTSET" ? r.pads : r.autoPad, a = Mg(t[0].dims, t[1].dims, r.strides, r.dilations, s, !1, i);
    e.compute(Bg(t, n, a.outShape, [a.filterDepth, a.filterHeight, a.filterWidth], [a.padInfo.front, a.padInfo.top, a.padInfo.left], i));
  }, Po = (e, t) => {
    if (vp(e.inputs, t), e.inputs[0].dims.length === 3) xp(e, t);
    else if (e.inputs[0].dims.length === 5) Tp(e, e.inputs, t);
    else {
      let r = Rn(t, e.inputs);
      Ma(e, e.inputs, r);
    }
  };
}), Pg, U_ = I(() => {
  "use strict";
  G(), lr(), Y(), Q(), Pg = (e, t, r) => {
    let i = e.length > 2, n = t.outputShape, s = t.format === "NHWC", a = t.group, o = e[1].dims, u = o[2] / a, l = o[3], d = s ? $e(u) : 1, c = s && l === 1 && u >= 4, p = c ? Math.floor(u / 4) * 4 : Math.floor(u / d) * d, h = u - p, f = s ? $e(l) : 1, y = s ? l === 1 ? d : f : 1, _ = T.size(n) / f, g = [Math.ceil(_ / 64), 1, 1];
    ee("verbose", () => `[conv2d_backprop_webgpu] dispatch = ${g}`);
    let m = ["rank", "rank"], $ = [t.strides[0], t.strides[1]], w = [t.kernelShape[s ? 1 : 2], t.kernelShape[s ? 2 : 3]], b = [t.dilations[0], t.dilations[1]], v = [w[0] + (t.dilations[0] <= 1 ? 0 : (t.kernelShape[s ? 1 : 2] - 1) * (t.dilations[0] - 1)), w[1] + (t.dilations[1] <= 1 ? 0 : (t.kernelShape[s ? 2 : 3] - 1) * (t.dilations[1] - 1))], x = [v[0] - 1 - Math.floor((t.pads[0] + t.pads[2]) / 2), v[1] - 1 - Math.floor((t.pads[1] + t.pads[3]) / 2)], k = [{ type: 12, data: _ }, { type: 12, data: $ }, { type: 12, data: w }, { type: 12, data: b }, { type: 12, data: v }, { type: 6, data: x }, { type: 12, data: p }, { type: 12, data: u }, { type: 12, data: l }, ...P(e[0].dims, e[1].dims)];
    i && (k.push(...P(e[2].dims)), m.push("rank")), k.push(...P(n));
    let S = (z) => {
      let V = [{ name: "output_size", type: "u32" }, { name: "strides", type: "u32", length: $.length }, { name: "filter_dims", type: "u32", length: w.length }, { name: "dilations", type: "u32", length: w.length }, { name: "effective_filter_dims", type: "u32", length: v.length }, { name: "pads", type: "i32", length: x.length }, { name: "input_channels_per_group_int", type: "u32" }, { name: "input_channels_per_group", type: "u32" }, { name: "output_channels_per_group", type: "u32" }], q = Ue(e[0].dataType), H = s ? 1 : 2, K = s ? 2 : 3, X = s ? 3 : 1, j = E("W", e[1].dataType, e[1].dims.length, y), C = E("Dy", e[0].dataType, e[0].dims.length, d), ue = [C, j];
      i && ue.push(E("bias", e[2].dataType, [n[X]].length, f));
      let J = O("result", e[0].dataType, n.length, f), Z = () => {
        let R = "";
        if (c) d === 4 ? R += `
        let xValue = ${C.getByOffset("x_offset")};
        let wValue = ${j.getByOffset("w_offset")};
        dotProd = dotProd + dot(xValue, wValue);
        x_offset += 1u;
        w_offset += 1u;` : d === 2 ? R += `
          dotProd = dotProd + dot(vec4<${q}>(${C.getByOffset("x_offset")}, ${C.getByOffset("x_offset + 1u")}), vec4<${q}>(${j.getByOffset("w_offset")}, ${j.getByOffset("w_offset + 1u")}));
          x_offset += 2u;
          w_offset += 2u;` : d === 1 && (R += `
          dotProd = dotProd + dot(vec4<${q}>(${C.getByOffset("x_offset")}, ${C.getByOffset("x_offset + 1u")}, ${C.getByOffset("x_offset + 2u")}, ${C.getByOffset("x_offset + 3u")}), vec4<${q}>(${j.getByOffset("w_offset")}, ${j.getByOffset("w_offset + 1u")}, ${j.getByOffset("w_offset + 2u")}, ${j.getByOffset("w_offset + 3u")}));
          x_offset += 4u;
          w_offset += 4u;`);
        else if (R += `
                  let xValue = ${s ? C.getByOffset(`${C.indicesToOffset(`${C.type.indices}(batch, idyR, idyC, inputChannel)`)} / ${d}`) : C.get("batch", "inputChannel", "idyR", "idyC")};
        `, d === 1) R += `
          let w_offset = ${j.indicesToOffset(`${j.type.indices}(u32(wRPerm), u32(wCPerm), inputChannel, wOutChannel)`)};
          let wValue = ${j.getByOffset(`w_offset / ${y}`)};
          dotProd = dotProd + xValue * wValue;`;
        else for (let B = 0; B < d; B++) R += `
            let wValue${B} = ${j.getByOffset(`${j.indicesToOffset(`${j.type.indices}(u32(wRPerm), u32(wCPerm), inputChannel + ${B}, wOutChannel)`)} / ${y}`)};
            dotProd = dotProd + xValue[${B}] * wValue${B};`;
        return R;
      }, A = () => {
        if (h === 0) return "";
        if (!c) throw new Error(`packInputAs4 ${c} is not true.`);
        let R = "";
        if (d === 1) {
          R += "dotProd = dotProd";
          for (let B = 0; B < h; B++) R += `
            + ${C.getByOffset(`x_offset + ${B}`)} * ${j.getByOffset(`w_offset + ${B}`)}`;
          R += ";";
        } else if (d === 2) {
          if (h !== 2) throw new Error(`Invalid inputChannelsRemainder ${h}.`);
          R += `
          let xValue = ${C.getByOffset("x_offset")};
          let wValue = ${j.getByOffset("w_offset")};
          dotProd = dotProd + dot(xValue, wValue);`;
        }
        return R;
      }, M = `
            let outputIndices = ${J.offsetToIndices(`global_idx * ${f}`)};
            let batch = ${J.indicesGet("outputIndices", 0)};
            let d1 = ${J.indicesGet("outputIndices", X)};
            let r = ${J.indicesGet("outputIndices", H)};
            let c = ${J.indicesGet("outputIndices", K)};
            let dyCorner = vec2<i32>(i32(r), i32(c)) - uniforms.pads;
            let dyRCorner = dyCorner.x;
            let dyCCorner = dyCorner.y;
            let groupId = d1 / uniforms.output_channels_per_group;
            let wOutChannel = d1 - groupId * uniforms.output_channels_per_group;
            // Convolve dy(?, ?, d2) with w(:, :, d1, d2) to compute dx(xR, xC, d1).
            // ? = to be determined. : = across all values in that axis.
            var dotProd = ${J.type.value}(0.0);
            var wR: u32 = 0;
            if (uniforms.dilations.x == 1) {
              // Minimum wR >= 0 that satisfies (dyRCorner + wR) % (uniforms.strides.x) == 0
              wR = u32(((dyRCorner + i32(uniforms.strides.x) - 1) / i32(uniforms.strides.x)) * i32(uniforms.strides.x) - dyRCorner);
            }
            for (; wR < uniforms.effective_filter_dims.x; wR = wR + 1) {
              if (wR % uniforms.dilations.x != 0) {
                continue;
              }
              let dyR = (${q}(dyRCorner) + ${q}(wR)) / ${q}(uniforms.strides[0]);
              let wRPerm = uniforms.filter_dims.x - 1 - wR / uniforms.dilations.x;
              if (dyR < 0.0 || dyR >= ${q}(uniforms.Dy_shape[${H}]) || fract(dyR) > 0.0 ||
                  wRPerm < 0) {
                continue;
              }
              let idyR: u32 = u32(dyR);
              var wC: u32 = 0;
              if (uniforms.dilations.y == 1) {
                // Minimum wC >= 0 that satisfies (dyCCorner + wC) % (uniforms.strides.y) == 0
                wC = u32(((dyCCorner + i32(uniforms.strides.y) - 1) / i32(uniforms.strides.y)) * i32(uniforms.strides.y) - dyCCorner);
              }
              for (; wC < uniforms.effective_filter_dims.y; wC = wC + 1) {
                if (wC % uniforms.dilations.y != 0) {
                  continue;
                }
                let dyC = (${q}(dyCCorner) + ${q}(wC)) / ${q}(uniforms.strides.y);
                let wCPerm = uniforms.filter_dims.y - 1 - wC / uniforms.dilations.y;
                if (dyC < 0.0 || dyC >= ${q}(uniforms.Dy_shape[${K}]) ||
                    fract(dyC) > 0.0 || wCPerm < 0) {
                  continue;
                }
                let idyC: u32 = u32(dyC);
                var inputChannel = groupId * uniforms.input_channels_per_group;
                ${c ? `
                var x_offset = ${C.indicesToOffset(`${C.type.indices}(batch, idyR, idyC, inputChannel)`)} / ${d};
                var w_offset = ${j.indicesToOffset(`${j.type.indices}(wRPerm, wCPerm, inputChannel, wOutChannel)`)} / ${y};
                  ` : ""}
                for (var d2: u32 = 0; d2 < uniforms.input_channels_per_group_int; d2 = d2 + ${c ? 4 : d}) {
                  ${Z()}
                  inputChannel = inputChannel + ${c ? 4 : d};
                }
                ${A()}
                wC = wC + uniforms.strides.y - 1;
              }
              wR = wR + uniforms.strides[0] - 1;
            }
            let value = dotProd${i ? ` + bias[d1 / ${f}]` : ""};
            ${J.setByOffset("global_idx", "value")};
          `;
      return `
    ${z.registerUniforms(V).declareVariables(...ue, J)}
      ${z.mainStart()}
      ${z.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")};
    ${M}}`;
    };
    return { name: "ConvTranspose2D", shaderCache: { hint: `${t.cacheKey};${d}${y}${f}${c}${h}`, inputDependencies: m }, getRunData: () => ({ dispatchGroup: { x: g[0], y: g[1], z: g[2] }, outputs: [{ dims: r ? r(n) : n, dataType: e[0].dataType }], programUniforms: k }), getShaderSource: S };
  };
}), kp, Ep, Sp, Ba, Ug, Ip, Da, Ap, Ng, N_ = I(() => {
  "use strict";
  U_(), ei(), zr(), kp = (e, t, r, i, n, s) => (e - 1) * t + r + (i - 1) * n + 1 - s, Ep = (e, t, r, i, n) => {
    let s = Math.floor(e / 2);
    t === "SAME_UPPER" ? (r[i] = s, r[n] = e - s) : t === "SAME_LOWER" && (r[i] = e - s, r[n] = s);
  }, Sp = (e, t, r, i, n, s, a, o, u, l) => {
    let d = e.length - 2, c = l.length === 0;
    u.length < d && u.push(...Array(d - u.length).fill(0));
    let p = e[0], h = t[o ? 3 : 1] * n;
    for (let f = 0, y = e.length - d - (o ? 1 : 0); f < d; ++f, ++y) {
      let _ = e[y], g = c ? _ * a[f] : l[f], m = kp(_, a[f], s[f], t[y], r[f], g);
      Ep(m, i, s, f, f + d), c && l.push(a[f] * (_ - 1) + u[f] + (t[y] - 1) * r[f] + 1 - s[f] - s[f + d]);
    }
    l.splice(0, 0, p), l.splice(o ? 3 : 1, 0, h);
  }, Ba = (e, t) => {
    let r = e.kernelShape.slice();
    if (e.kernelShape.length === 0 || e.kernelShape.reduce((c, p) => c * p, 1) === 0) {
      r.length = 0;
      for (let c = 2; c < t[1].dims.length; ++c) r.push(t[1].dims[c]);
    }
    let i = e.format === "NHWC";
    r.splice(0, 0, t[1].dims[0]), r.splice(i ? 3 : 1, 0, t[1].dims[1]);
    let n = e.pads.slice(), s = e.outputShape.slice(), a = e.outputPadding.slice(), o = t[0].dims, u = e.dilations.slice();
    if (u.reduce((c, p) => c + p, 0) === 0) {
      let c = t[0].dims.length - 2;
      u = new Array(c).fill(1);
    }
    let l = e.strides.slice();
    if (l.reduce((c, p) => c + p, 0) === 0) {
      let c = t[0].dims.length - 2;
      l = new Array(c).fill(1);
    }
    Sp(o, r, u, e.autoPad, e.group, n, l, i, a, s);
    let d = Object.assign({}, e);
    return Object.assign(d, { kernelShape: r, pads: n, outputPadding: a, outputShape: s, dilations: u, strides: l }), d;
  }, Ug = (e) => {
    let t = fl(e), r = e.format, i = ["NOTSET", "VALID", "SAME_UPPER", "SAME_LOWER"][typeof e.autoPad > "u" ? 0 : e.autoPad], n = e.dilations, s = e.group ?? 1, a = e.kernelShape, o = e.pads, u = e.strides, l = e.wIsConst(), d = e.outputPadding, c = e.outputShape;
    return { autoPad: i, format: r, dilations: n, group: s, kernelShape: a, outputPadding: d, outputShape: c, pads: o, strides: u, wIsConst: l, ...t, cacheKey: `${e.format};${t.activation};` };
  }, Ip = (e, t) => {
    if (!e || e.length !== 2 && e.length !== 3) throw new Error("Conv requires 2 or 3 inputs");
    if (e[0].dims.length !== 4 && e[0].dims.length !== 3) throw new Error("currently only support 2-dimensional conv");
    if (e[0].dims.length !== e[1].dims.length) throw new Error("filter does not have same dimension as input");
    let r = e[0].dims[t.format === "NHWC" ? e[0].dims.length - 1 : 1], i = e[1].dims[0];
    if (r !== i) throw new Error("FILTER_IN_CHANNEL should be equal to DATA_CHANNEL");
    let n = e[1].dims[1] * t.group;
    if (e.length === 3 && (e[2].dims.length !== 1 || e[2].dims[0] !== n)) throw new Error("invalid bias");
    let s = e[0].dims.length - 2;
    if (t.dilations.reduce((a, o) => a + o, 0) > 0 && t.dilations.length !== s) throw new Error(`dilations should be ${s}D`);
    if (t.strides.reduce((a, o) => a + o, 0) > 0 && t.strides.length !== s) throw new Error(`strides should be ${s}D`);
    if (t.pads.reduce((a, o) => a + o, 0) > 0 && t.pads.length !== s * 2) throw new Error(`pads should be ${s * 2}D`);
    if (t.outputPadding.length !== s && t.outputPadding.length !== 0) throw new Error(`output_padding should be ${s}D`);
    if (t.kernelShape.reduce((a, o) => a + o, 0) > 0 && t.kernelShape.length !== 0 && t.kernelShape.length !== e[1].dims.length - 2) throw new Error("invalid kernel shape");
    if (t.outputShape.length !== 0 && t.outputShape.length !== e[0].dims.length - 2) throw new Error("invalid output shape");
  }, Da = (e, t, r, i) => {
    let n = e.kernelCustomData.wT ?? e.compute(ht(t[1], [2, 3, 0, 1]), { inputs: [1], outputs: [r.wIsConst ? -2 : -1] })[0];
    r.wIsConst && !e.kernelCustomData.wT && (e.kernelCustomData.wT = n);
    let s = [t[0], n];
    t.length === 3 && s.push(t[2]), e.compute(Pg(s, r, i), { inputs: s });
  }, Ap = (e, t) => {
    let r = t.format === "NHWC", i = [e.inputs[0].reshape(r ? [e.inputs[0].dims[0], 1, e.inputs[0].dims[1], e.inputs[0].dims[2]] : [e.inputs[0].dims[0], e.inputs[0].dims[1], 1, e.inputs[0].dims[2]]), e.inputs[1].reshape([e.inputs[1].dims[0], e.inputs[1].dims[1], 1, e.inputs[1].dims[2]])];
    e.inputs.length === 3 && i.push(e.inputs[2]);
    let n = t.kernelShape;
    (n.length === 0 || n[0] === 0) && (n = [e.inputs[1].dims[2]]);
    let s = t.dilations;
    (s.length === 0 || s[0] === 0) && (s = [1]);
    let a = t.strides;
    (a.length === 0 || a[0] === 0) && (a = [1]);
    let o = t.pads;
    o.length === 0 && (o = [0, 0]), o = [0, o[0], 0, o[1]], a = [1].concat(a), s = [1].concat(s), n = [1].concat(n);
    let u = t.outputPadding;
    u = [0].concat(u);
    let l = Ba({ ...t, pads: o, strides: a, dilations: s, kernelShape: n, outputPadding: u }, i);
    Da(e, i, l, (d) => r ? [d[0], d[2], d[3]] : [d[0], d[1], d[3]]);
  }, Ng = (e, t) => {
    if (Ip(e.inputs, t), e.inputs[0].dims.length === 3) Ap(e, t);
    else {
      let r = Ba(t, e.inputs);
      Da(e, e.inputs, r);
    }
  };
}), Cp, Fg, Gg, F_ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), Cp = (e, t, r, i) => {
    let n = T.size(t), s = t.length, a = E("input", e, s), o = O("output", e, s), u = r.dataType === 6 ? r.getInt32Array()[0] : Number(r.getBigInt64Array()[0]), l = T.normalizeAxis(u, s), d = (c) => {
      let p = ` i32(${a.indicesGet("inputIndices", "uniforms.axis")}) `, h = L("uniforms.input_shape", "uniforms.axis", s), f = i.reverse ? p + (i.exclusive ? " + 1" : "") : "0", y = i.reverse ? h : p + (i.exclusive ? "" : " + 1");
      return `
                ${c.registerUniform("outputSize", "u32").registerUniform("axis", "u32").declareVariables(a, o)}
                ${c.mainStart()}
                  ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
                  var inputIndices = ${o.offsetToIndices("global_idx")};
                  var sum = ${o.type.value}(0);
                  let first : i32 = ${f};
                  let last : i32 = ${y};
                  for (var i : i32 = first; i < last; i++) {
                    ${a.indicesSet("inputIndices", "uniforms.axis", "u32(i)")};
                    sum = sum + ${a.getByIndices("inputIndices")};
                  }
                  ${o.setByOffset("global_idx", "sum")};
                }`;
    };
    return { name: "CumSum", shaderCache: { hint: i.cacheKey, inputDependencies: ["rank"] }, getRunData: () => ({ outputs: [{ dims: t, dataType: e }], dispatchGroup: { x: Math.ceil(n / 64) }, programUniforms: [{ type: 12, data: n }, { type: 12, data: l }, ...P(t, t)] }), getShaderSource: d };
  }, Fg = (e, t) => {
    let r = e.inputs[0].dims, i = e.inputs[0].dataType, n = e.inputs[1];
    e.compute(Cp(i, r, n, t), { inputs: [0] });
  }, Gg = (e) => {
    let t = e.exclusive === 1, r = e.reverse === 1;
    return se({ exclusive: t, reverse: r });
  };
}), zp, Op, Rp, Vg, qg, G_ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), zp = (e) => {
    if (!e || e.length !== 1) throw new Error("DepthToSpace requires 1 input.");
    if (e[0].dims.length !== 4) throw new Error("DepthToSpace requires 4D input.");
  }, Op = (e, t, r, i) => {
    let n = [];
    n.push(`fn perm(i: ${i.type.indices}) -> ${r.type.indices} {
    var a: ${r.type.indices};`);
    for (let s = 0; s < t; ++s) n.push(r.indicesSet("a", e[s], `i[${s}]`));
    return n.push("return a;}"), n.join(`
`);
  }, Rp = (e, t) => {
    let r, i, n, s, a, o, u = t.format === "NHWC", l = t.blocksize, d = t.mode === "DCR";
    u ? ([r, i, n, s] = e.dims, a = d ? [r, i, n, l, l, s / l ** 2] : [r, i, n, s / l ** 2, l, l], o = d ? [0, 1, 3, 2, 4, 5] : [0, 1, 4, 2, 5, 3]) : ([r, i, n, s] = [e.dims[0], e.dims[2], e.dims[3], e.dims[1]], a = d ? [r, l, l, s / l ** 2, i, n] : [r, s / l ** 2, l, l, i, n], o = d ? [0, 3, 4, 1, 5, 2] : [0, 1, 4, 2, 5, 3]);
    let c = e.reshape(a), p = c.dims.length, h = e.dataType, f = E("a", h, p), y = O("output", h, p), _ = (g) => `
  ${g.registerUniform("output_size", "u32").declareVariables(f, y)}

  ${Op(o, p, f, y)}

  ${g.mainStart()}
    ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let indices = ${y.offsetToIndices("global_idx")};
    let aIndices = perm(indices);

    ${y.setByOffset("global_idx", f.getByIndices("aIndices"))}
  }`;
    return { name: "DepthToSpace", shaderCache: { hint: `${e.dims};${t.blocksize};${t.mode}`, inputDependencies: ["rank"] }, getRunData: (g) => {
      let m = u ? [r, i * l, n * l, s / l ** 2] : [r, s / l ** 2, i * l, n * l], $ = T.size(m), w = c.dims, b = T.sortBasedOnPerm(w, o);
      return { outputs: [{ dims: m, dataType: g[0].dataType }], dispatchGroup: { x: Math.ceil($ / 64) }, programUniforms: [{ type: 12, data: $ }, ...P(w, b)] };
    }, getShaderSource: _ };
  }, Vg = (e, t) => {
    zp(e.inputs), e.compute(Rp(e.inputs[0], t));
  }, qg = (e) => se({ blocksize: e.blocksize, mode: e.mode, format: e.format });
}), Jt, Vi, Mn, La, pr, Mp, Bp, Dp, Pa, Ua, Na, Lp, Pp, Fa, Up, Wg, jg, V_ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), Jt = 256, Vi = 512, Mn = 2 * Math.PI, La = (e) => {
    let t = [], r = e;
    for (let i of [4, 2, 3, 5]) for (; r % i === 0; ) t.push(i), r /= i;
    return r === 1 ? t : void 0;
  }, pr = (e) => {
    let t = e.toPrecision(9);
    return /[.eE]/.test(t) ? t : `${t}.0`;
  }, Mp = (e, t, r, i, n) => {
    let s = r / e, a = Vi - i, o = (l) => `smem[${a}u + base + ${l * t}u]`, u = `  for (var t = local_idx; t < ${s}u; t += ${Jt}u) {
`;
    u += `    let twiddleIndex = t % ${t}u;
    let angleUnit = f32(twiddleIndex);
`, u += `    var leg: array<vec2<f32>, 5>;
`;
    for (let l = 0; l < e; l++) {
      let d = `${i}u + t + ${l * s}u`;
      if (l === 0) u += `    leg[0] = smem[${d}];
`;
      else {
        let c = n * Mn * l / (e * t);
        u += `    { let a = ${pr(c)} * angleUnit; leg[${l}] = cmul(smem[${d}], vec2<f32>(cos(a), sin(a))); }
`;
      }
    }
    if (u += `    let base = (t / ${t}u) * ${t * e}u + twiddleIndex;
`, e === 2) u += `    ${o(0)} = leg[0] + leg[1];
    ${o(1)} = leg[0] - leg[1];
`;
    else if (e === 4) {
      let l = n < 0 ? "vec2<f32>(oddDiff.y, -oddDiff.x)" : "vec2<f32>(-oddDiff.y, oddDiff.x)";
      u += `    let evenSum = leg[0] + leg[2]; let evenDiff = leg[0] - leg[2];
`, u += `    let oddSum = leg[1] + leg[3]; let oddDiff = leg[1] - leg[3];
`, u += `    let oddRot = ${l};
`, u += `    ${o(0)} = evenSum + oddSum;
    ${o(1)} = evenDiff + oddRot;
`, u += `    ${o(2)} = evenSum - oddSum;
    ${o(3)} = evenDiff - oddRot;
`;
    } else for (let l = 0; l < e; l++) {
      let d = ["leg[0]"];
      for (let c = 1; c < e; c++) {
        let p = n * Mn * (c * l) / e, h = pr(Math.cos(p)), f = pr(Math.sin(p));
        d.push(`vec2<f32>(leg[${c}].x*${h} - leg[${c}].y*${f}, leg[${c}].x*${f} + leg[${c}].y*${h})`);
      }
      u += `    ${o(l)} = ${d.join(" + ")};
`;
    }
    return `${u}  }
  workgroupBarrier();
`;
  }, Bp = (e, t, r) => {
    let i = "", n = 1, s = 0;
    for (let a of e) i += Mp(a, n, t, s, r), n *= a, s = Vi - s;
    return { code: i, resultOffset: s };
  }, Dp = (e, t, r, i, n) => {
    let s = e.dims, a = s.length, o = s[a - 1], u = s[t], l = r && i ? (u - 1) * 2 : u;
    n !== void 0 && (l = n);
    let d = r && i ? 1 : 2, c = i && !r ? Math.floor(l / 2) + 1 : l, p = s.slice();
    p[t] = c, p[a - 1] = d;
    let h = 1;
    for (let y = t + 1; y < a - 1; y++) h *= s[y];
    let f = T.size(s) / o / u;
    return { dataType: e.dataType, outputDims: p, length: l, signalLength: u, inner: h, batch: f, inputComponents: o, outputComponents: d, outputLength: c, inverse: r, onesided: i };
  }, Pa = (e, t) => [t, e.length, e.inputComponents, e.outputComponents, e.inverse, e.onesided].join(";"), Ua = (e) => [{ type: 12, data: e.batch }, { type: 12, data: e.signalLength }, { type: 12, data: e.inner }, { type: 12, data: e.outputLength }], Na = (e, t, r) => e.registerUniform("batch", "u32").registerUniform("signalLength", "u32").registerUniform("inner", "u32").registerUniform("outputLength", "u32").declareVariables(t, r), Lp = (e) => {
    let { dataType: t, length: r, inputComponents: i, outputComponents: n, inverse: s, onesided: a } = e, o = De(t), u = s ? 1 : -1, l = s ? 1 / r : 1, d = La(r), c = (p) => {
      let h = E("x", t, [1]), f = O("y", t, [1]), y = (b) => {
        let v = `inBase + (${b}) * uniforms.inner * ${i}u`, x = `f32(${h.getByOffset(v)})`, k = i === 2 ? `f32(${h.getByOffset(`${v} + 1u`)})` : "0.0";
        return `vec2<f32>(${x}, ${k})`;
      }, _;
      if (s && a) {
        let b = Math.floor(r / 2) + 1, v = r % 2 === 0 ? `select(provided, provided - 1u, provided == ${b}u)` : "provided";
        _ = `
    let provided = min(uniforms.signalLength, ${b}u);
    for (var i = local_idx; i < ${r}u; i += ${Jt}u) {
      if (i < provided) { smem[i] = ${y("i")}; } else { smem[i] = vec2<f32>(0.0); }
    }
    workgroupBarrier();
    for (var k = local_idx + 1u; k < ${v}; k += ${Jt}u) {
      let h = smem[k];
      smem[${r}u - k] = vec2<f32>(h.x, -h.y);
    }
    workgroupBarrier();`;
      } else _ = `
    let loadCount = min(uniforms.signalLength, ${r}u);
    for (var i = local_idx; i < ${r}u; i += ${Jt}u) {
      if (i < loadCount) { smem[i] = ${y("i")}; } else { smem[i] = vec2<f32>(0.0); }
    }
    workgroupBarrier();`;
      let { code: g, resultOffset: m } = Bp(d, r, u), $ = l === 1 ? `smem[${m}u + i]` : `smem[${m}u + i] * ${pr(l)}`, w = n === 2 ? f.setByOffset("off + 1u", `${o}(v.y)`) : "";
      return `
  ${Na(p, h, f)}
  var<workgroup> smem: array<vec2<f32>, ${2 * Vi}>;
  fn cmul(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
    return vec2<f32>(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
  }
  ${p.mainStart(Jt)}
    let row = workgroup_index;
    if (row >= uniforms.batch) { return; }
    let outer = row / uniforms.inner;
    let within = row % uniforms.inner;
    let inBase = (outer * uniforms.signalLength * uniforms.inner + within) * ${i}u;
    let outBase = (outer * uniforms.outputLength * uniforms.inner + within) * ${n}u;
    ${_}
${g}    for (var i = local_idx; i < uniforms.outputLength; i += ${Jt}u) {
      let v = ${$};
      let off = outBase + i * uniforms.inner * ${n}u;
      ${f.setByOffset("off", `${o}(v.x)`)}
      ${w}
    }
  }`;
    };
    return { name: "DFT", shaderCache: { hint: Pa(e, "fft"), inputDependencies: ["type"] }, getShaderSource: c, getRunData: () => ({ outputs: [{ dims: e.outputDims, dataType: t }], programUniforms: Ua(e), dispatchGroup: { x: e.batch } }) };
  }, Pp = (e) => {
    let { dataType: t, length: r, inputComponents: i, outputComponents: n, inverse: s, onesided: a } = e, o = De(t), u = s ? 1 : -1, l = s ? 1 / r : 1, d = (c) => {
      let p = E("x", t, [1]), h = O("y", t, [1]), f = ($) => {
        let w = `inBase + (${$}) * uniforms.inner * ${i}u`, b = `f32(${p.getByOffset(w)})`, v = i === 2 ? `f32(${p.getByOffset(`${w} + 1u`)})` : "0.0";
        return `vec2<f32>(${b}, ${v})`;
      }, y = s && a ? `fn spectrum(inBase: u32, k: u32) -> vec2<f32> {
    let provided = min(uniforms.signalLength, ${Math.floor(r / 2) + 1}u);
    if (k < provided) { return ${f("k")}; }
    let m = ${r}u - k;
    if (m < provided) {
      let h = ${f("m")};
      return vec2<f32>(h.x, -h.y);
    }
    return vec2<f32>(0.0, 0.0);
  }` : `fn spectrum(inBase: u32, n: u32) -> vec2<f32> {
    if (n < uniforms.signalLength) { return ${f("n")}; }
    return vec2<f32>(0.0, 0.0);
  }`, _ = `
      let angle = ${pr(u * Mn)} * f32(knMod) / ${pr(r)};
      acc += cmul(spectrum(inBase, n), vec2<f32>(cos(angle), sin(angle)));
      knMod += k;
      if (knMod >= ${r}u) { knMod -= ${r}u; }`, g = n === 2 ? h.setByOffset("off + 1u", `${o}(v.y)`) : "", m = l === 1 ? "acc" : `acc * ${pr(l)}`;
      return `
  ${Na(c, p, h)}
  fn cmul(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
    return vec2<f32>(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
  }
  ${y}
  ${c.mainStart(Jt)}
    let row = workgroup_index;
    if (row >= uniforms.batch) { return; }
    let outer = row / uniforms.inner;
    let within = row % uniforms.inner;
    let inBase = (outer * uniforms.signalLength * uniforms.inner + within) * ${i}u;
    let outBase = (outer * uniforms.outputLength * uniforms.inner + within) * ${n}u;
    for (var k = local_idx; k < uniforms.outputLength; k += ${Jt}u) {
      var acc = vec2<f32>(0.0, 0.0);
      var knMod = 0u;
      for (var n = 0u; n < ${r}u; n++) {${_}
      }
      let v = ${m};
      let off = outBase + k * uniforms.inner * ${n}u;
      ${h.setByOffset("off", `${o}(v.x)`)}
      ${g}
    }
  }`;
    };
    return { name: "DFT", shaderCache: { hint: Pa(e, "direct"), inputDependencies: ["type"] }, getShaderSource: d, getRunData: () => ({ outputs: [{ dims: e.outputDims, dataType: t }], programUniforms: Ua(e), dispatchGroup: { x: e.batch } }) };
  }, Fa = (e) => {
    if (!e || e.dataType === 0) return;
    if (T.size(e.dims) !== 1) throw new Error("DFT optional scalar inputs must have exactly 1 element.");
    if (e.dataType === 6) return e.getInt32Array()[0];
    let t = Number(e.getBigInt64Array()[0]);
    if (!Number.isSafeInteger(t)) throw new Error("DFT optional scalar inputs are out of JavaScript safe integer range.");
    return t;
  }, Up = (e) => {
    if (!e || e.length < 1) throw new Error("DFT requires at least 1 input.");
    let t = e[0].dims;
    if (t.length < 2) throw new Error("DFT input must have at least 2 dimensions.");
    let r = t[t.length - 1];
    if (r !== 1 && r !== 2) throw new Error("DFT input's innermost dimension must be 1 (real) or 2 (complex).");
  }, Wg = (e, t) => {
    Up(e.inputs);
    let r = e.inputs[0], i = r.dims.length, n = t.inverse !== 0, s = t.onesided !== 0, a = Fa(e.inputs[1]);
    if (a !== void 0 && a <= 0) throw new Error("dft_length must be greater than zero.");
    let o = T.normalizeAxis(Fa(e.inputs[2]) ?? t.axis, i);
    if (o === i - 1) throw new Error("DFT axis must refer to a signal dimension, not the innermost (real/imaginary) dimension.");
    if (n && s && r.dims[i - 1] !== 2) throw new Error("Inverse one-sided DFT (IRFFT) requires complex-valued input (innermost dimension 2).");
    let u = Dp(r, o, n, s, a);
    if (u.length <= 0) throw new Error(`Invalid DFT length: ${u.length}`);
    let l = u.length <= Vi && La(u.length) !== void 0 ? Lp(u) : Pp(u);
    e.compute(l, { inputs: [0] });
  }, jg = (e) => se({ axis: e.axis ?? 1, inverse: e.inverse ?? 0, onesided: e.onesided ?? 0 });
}), Bn, qi, Ga, Np, Fp, Gp, Vp, Va, qp, Hg, Kg, q_ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), Bn = "[a-zA-Z]|\\.\\.\\.", qi = "(" + Bn + ")+", Ga = "^" + qi + "$", Np = "(" + qi + ",)*" + qi, Fp = "^" + Np + "$", Gp = class {
    constructor(e = -1) {
      this.symbolToIndices = /* @__PURE__ */ new Map(), this.inputIndex = e;
    }
    addSymbol(e, t) {
      let r = this.symbolToIndices.get(e);
      r === void 0 ? r = [t] : r.push(t), this.symbolToIndices.set(e, r);
    }
  }, Vp = class {
    constructor(e, t) {
      this.equation = t, this.hasEllipsis = !1, this.symbolToInfo = /* @__PURE__ */ new Map(), this.lhs = new Array(), this.outputDims = [];
      let [r, i] = t.includes("->") ? t.split("->", 2) : [t, ""];
      if (!r.match(RegExp(Fp))) throw new Error("Invalid LHS term");
      if (r.split(",").forEach((n, s) => {
        let a = e[s].dims.slice();
        if (!n.match(RegExp(Ga))) throw new Error("Invalid LHS term");
        let o = this.processTerm(n, !0, a, s);
        this.lhs.push(o);
      }), i === "") i += [...this.symbolToInfo.entries()].filter(([n, s]) => s.count === 1 || n === "...").map(([n]) => n).join("");
      else if (!i.match(RegExp(qi))) throw new Error("Invalid RHS");
      i.match(RegExp(Bn, "g"))?.forEach((n) => {
        if (n === "...") this.outputDims = this.outputDims.concat(this.ellipsisDims);
        else {
          let s = this.symbolToInfo.get(n);
          if (s === void 0) throw new Error("Invalid RHS symbol");
          this.outputDims.push(s.dimValue);
        }
      }), this.rhs = this.processTerm(i, !1, this.outputDims);
    }
    addSymbol(e, t, r) {
      let i = this.symbolToInfo.get(e);
      if (i !== void 0) {
        if (i.dimValue !== t && i.count !== 1) throw new Error("Dimension mismatch");
        i.count++, i.inputIndices.push(r);
      } else i = { count: 1, dimValue: t, inputIndices: [r] };
      this.symbolToInfo.set(e, i);
    }
    processTerm(e, t, r, i = -1) {
      let n = r.length, s = !1, a = [], o = 0;
      if (!e.match(RegExp(Ga)) && !t && e !== "") throw new Error("Invalid LHS term");
      let u = e.match(RegExp(Bn, "g")), l = new Gp(i);
      return u?.forEach((d, c) => {
        if (d === "...") {
          if (s) throw new Error("Only one ellipsis is allowed per input term");
          s = !0;
          let p = n - u.length + 1;
          if (p < 0) throw new Error("Ellipsis out of bounds");
          if (a = r.slice(o, o + p), this.hasEllipsis) {
            if (this.ellipsisDims.length !== a.length || this.ellipsisDims.toString() !== a.toString()) throw new Error("Ellipsis dimensions mismatch");
          } else if (t) this.hasEllipsis = !0, this.ellipsisDims = a;
          else throw new Error("Ellipsis must be specified in the LHS");
          for (let h = 0; h < a.length; h++) {
            let f = String.fromCharCode(48 + h);
            l.addSymbol(f, c + h), this.addSymbol(f, r[o++], i);
          }
        } else l.addSymbol(d, c + (this.hasEllipsis ? this.ellipsisDims.length - 1 : 0)), this.addSymbol(d, r[o++], i);
      }), l;
    }
  }, Va = (e) => e + "_max", qp = (e, t, r, i) => {
    let n = e.map((l) => l.length).map((l, d) => E(`input${d}`, t, l)), s = T.size(i), a = O("output", t, i.length), o = [...r.symbolToInfo.keys()].filter((l) => !r.rhs.symbolToIndices.has(l)), u = (l) => {
      let d = [], c = "var prod = 1.0;", p = "var sum = 0.0;", h = "sum += prod;", f = [], y = [], _ = [], g = [], m = r.symbolToInfo.size === r.rhs.symbolToIndices.size;
      r.symbolToInfo.forEach((w, b) => {
        if (r.rhs.symbolToIndices.has(b)) {
          let v = r.rhs.symbolToIndices.get(b)?.[0];
          v !== void 0 && r.lhs.forEach((x, k) => {
            if (w.inputIndices.includes(k)) {
              let S = x.symbolToIndices.get(b);
              if (S === void 0) throw new Error("Invalid symbol error");
              S.forEach((z) => {
                d.push(`${n[k].indicesSet(`input${k}Indices`, z, a.indicesGet("outputIndices", v))}`);
              });
            }
          });
        } else r.lhs.forEach((v, x) => {
          if (w.inputIndices.includes(x)) {
            let k = v.symbolToIndices.get(b);
            if (k === void 0) throw new Error("Invalid symbol error");
            k.forEach((S) => {
              f.push(`${n[x].indicesSet(`input${x}Indices`, S, `${b}`)}`);
            }), g.push(`prod *= ${n[x].getByIndices(`input${x}Indices`)};`);
          }
        }), y.push(`for(var ${b}: u32 = 0; ${b} < uniforms.${Va(b)}; ${b}++) {`), _.push("}");
      });
      let $ = m ? [...d, `let sum = ${n.map((w, b) => w.getByIndices(`input${b}Indices`)).join(" * ")};`] : [...d, p, ...y, ...f, c, ...g, h, ..._];
      return `
            ${l.registerUniforms(o.map((w) => ({ name: `${Va(w)}`, type: "u32" }))).registerUniform("outputSize", "u32").declareVariables(...n, a)}

            ${l.mainStart()}
            ${l.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
            var outputIndices = ${a.offsetToIndices("global_idx")};
            ${n.map((w, b) => `var input${b}Indices: ${n[b].type.indices};`).join(`
`)}
            ${$.join(`
`)};
            ${a.setByOffset("global_idx", "sum")};
          }`;
    };
    return { name: "Einsum", shaderCache: { hint: r.equation, inputDependencies: e.map(() => "rank") }, getRunData: () => {
      let l = o.filter((c) => r.symbolToInfo.has(c)).map((c) => ({ type: 12, data: r.symbolToInfo.get(c)?.dimValue || 0 }));
      l.push({ type: 12, data: s });
      let d = e.map((c, p) => [...P(c)]).reduce((c, p) => c.concat(p), l);
      return d.push(...P(i)), { outputs: [{ dims: i, dataType: t }], dispatchGroup: { x: Math.ceil(s / 64) }, programUniforms: d };
    }, getShaderSource: u };
  }, Hg = (e, t) => {
    let r = new Vp(e.inputs, t.equation), i = r.outputDims, n = e.inputs.map((s, a) => s.dims);
    e.compute(qp(n, e.inputs[0].dataType, r, i));
  }, Kg = (e) => {
    let t = e.equation.replace(/\s+/g, "");
    return se({ equation: t });
  };
}), Wp, qa, jp, Hp, Xg, W_ = I(() => {
  "use strict";
  G(), Y(), Q(), Wp = (e) => {
    if (!e || e.length !== 2) throw new Error("Expand requires 2 input.");
    let t = e[0].dims, r = Array.from(e[1].getBigInt64Array(), Number), i = r.length < t.length ? 0 : r.length - t.length, n = t.length < r.length ? 0 : t.length - r.length;
    for (; i < r.length && n < t.length; ++i, ++n) if (r[i] !== t[n] && r[i] !== 1 && t[n] !== 1) throw new Error("Expand requires shape to be broadcastable to input");
  }, qa = (e, t) => {
    let r = e.length - t.length, i = [];
    for (let n = 0; n < r; ++n) i.push(e[n]);
    for (let n = 0; n < t.length; ++n) i.push(t[n] === 1 ? e[n + r] : t[n]);
    return i;
  }, jp = (e, t) => e.length > t.length ? qa(e, t) : qa(t, e), Hp = (e) => {
    let t = e[0].dims, r = Array.from(e[1].getBigInt64Array(), Number), i = jp(t, r), n = e[0].dataType, s = n === 9 || T.size(t) === 1, a = n === 9 || t.length > 0 && t[t.length - 1] % 4 === 0 ? 4 : 1, o = s || i.length > 0 && i[i.length - 1] % 4 === 0 ? 4 : 1, u = Math.ceil(T.size(i) / o), l = (c) => {
      let p = E("input", n, t.length, a), h = O("output", n, i.length, o), f;
      if (n === 9) {
        let y = (_, g, m = "") => `
          let outputIndices${g} = ${h.offsetToIndices(`outputOffset + ${g}u`)};
          let offset${g} = ${p.broadcastedIndicesToOffset(`outputIndices${g}`, h)};
          let index${g} = offset${g} / 4u;
          let component${g} = offset${g} % 4u;
          ${_}[${g}] = ${m}(${p.getByOffset(`index${g}`)}[component${g}]);
        `;
        f = `
        let outputOffset = global_idx * ${o};
        var data = vec4<u32>(0);
        ${y("data", 0, "u32")}
        ${y("data", 1, "u32")}
        ${y("data", 2, "u32")}
        ${y("data", 3, "u32")}
        ${h.setByOffset("global_idx", "data")}
      }`;
      } else f = `
        let outputIndices = ${h.offsetToIndices(`global_idx * ${o}`)};
        let inputOffset = ${p.broadcastedIndicesToOffset("outputIndices", h)};
        let data = ${h.type.value}(${p.getByOffset(`inputOffset / ${a}`)});
        ${h.setByOffset("global_idx", "data")}
      }`;
      return `
    ${c.registerUniform("vec_size", "u32").declareVariables(p, h)}
    ${c.mainStart()}
    ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
    ${f}`;
    }, d = [{ type: 12, data: u }, ...P(t, i)];
    return { name: "Expand", shaderCache: { hint: `${i.length};${a}${o}`, inputDependencies: ["rank"] }, getShaderSource: l, getRunData: () => ({ outputs: [{ dims: i, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(u / 64) }, programUniforms: d }) };
  }, Xg = (e) => {
    Wp(e.inputs), e.compute(Hp(e.inputs), { inputs: [0] });
  };
}), Kp, Yg, j_ = I(() => {
  "use strict";
  G(), Y(), Q(), hl(), Kp = (e) => {
    let t = e[0].dataType, r = T.size(e[0].dims), i = T.size(e[1].dims), n = i % 4 === 0, s = (a) => {
      let o = E("x", t, [1], 4), u = E("bias", t, [1], 4), l = O("y", t, [1], 4), d = [{ name: "output_vec_size", type: "u32" }, { name: "bias_size", type: "u32" }], c = (h) => `
      let bias${h}_offset: u32 = (global_idx * 4 + ${h}) % uniforms.bias_size;
      let bias${h} = ${u.getByOffset(`bias${h}_offset / 4`)}[bias${h}_offset % 4];`, p = n ? `
      let bias = ${u.getByOffset("global_idx % (uniforms.bias_size / 4)")};` : `${c(0)}${c(1)}${c(2)}${c(3)}
      let bias = ${o.type.value}(bias0, bias1, bias2, bias3);`;
      return `${a.registerUniforms(d).declareVariables(o, u, l)}

    ${Ro(De(t))}

    ${a.mainStart(wi)}
      ${a.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_vec_size")}

      let x = ${o.getByOffset("global_idx")};
      ${p}
      let x_in = x + bias;
      ${l.setByOffset("global_idx", Mo("x_in"))}
    }`;
    };
    return { name: "FastGeluWithBias", shaderCache: { hint: `${n}`, inputDependencies: ["type", "type"] }, getShaderSource: s, getRunData: (a) => ({ outputs: [{ dims: a[0].dims, dataType: a[0].dataType }], programUniforms: [{ type: 12, data: Math.ceil(r / 4) }, { type: 12, data: i }], dispatchGroup: { x: Math.ceil(r / wi / 4) } }) };
  }, Yg = (e) => {
    e.inputs.length < 2 || T.size(e.inputs[1].dims) === 0 ? fg(e) : e.compute(Kp(e.inputs));
  };
}), Xp, Yp, Zg, Qg, H_ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), Xp = (e) => {
    if (!e || e.length !== 2) throw new Error("Gather requires 2 inputs.");
  }, Yp = (e, t) => {
    let r = e[0].dims, i = e[1].dims, n = r.length, s = T.normalizeAxis(t.axis, n), a = r.slice(0);
    a.splice(s, 1, ...i);
    let o = r[s], u = e[0].dataType === 9 ? 4 : 1, l = Math.ceil(T.size(a) / u), d = [{ type: 12, data: l }, { type: 6, data: o }, { type: 12, data: s }, ...P(e[0].dims, e[1].dims, a)], c = (p) => {
      let h = E("data", e[0].dataType, e[0].dims.length, u), f = E("inputIndices", e[1].dataType, e[1].dims.length), y = O("output", e[0].dataType, a.length, u), _ = (m) => {
        let $ = i.length, w = `var indicesIndices${m}  = ${f.type.indices}(0);`;
        for (let b = 0; b < $; b++) w += `${$ > 1 ? `indicesIndices${m}[${b}]` : `indicesIndices${m}`} = ${a.length > 1 ? `outputIndices${m}[uniforms.axis + ${b}]` : `outputIndices${m}`};`;
        w += `
          var idx${m} = ${f.getByIndices(`indicesIndices${m}`)};
          if (idx${m} < 0) {
            idx${m} = idx${m} + uniforms.axisDimLimit;
          }
          var dataIndices${m} : ${h.type.indices};
        `;
        for (let b = 0, v = 0; b < n; b++) b === s ? (w += `${n > 1 ? `dataIndices${m}[${b}]` : `dataIndices${m}`} = u32(idx${m});`, v += $) : (w += `${n > 1 ? `dataIndices${m}[${b}]` : `dataIndices${m}`} = ${a.length > 1 ? `outputIndices${m}[${v}]` : `outputIndices${m}`};`, v++);
        return w;
      }, g;
      if (e[0].dataType === 9) {
        let m = ($, w, b = "") => `
          let outputIndices${w} = ${y.offsetToIndices(`outputOffset + ${w}u`)};
          ${_(w)};
          let offset${w} = ${h.indicesToOffset(`dataIndices${w}`)};
          let index${w} = offset${w} / 4u;
          let component${w} = offset${w} % 4u;
          ${$}[${w}] = ${b}(${h.getByOffset(`index${w}`)}[component${w}]);
        `;
        g = `
        let outputOffset = global_idx * ${u};
        var value = vec4<u32>(0);
        ${m("value", 0, "u32")}
        ${m("value", 1, "u32")}
        ${m("value", 2, "u32")}
        ${m("value", 3, "u32")}
        ${y.setByOffset("global_idx", "value")}
      `;
      } else g = `
      let outputIndices = ${y.offsetToIndices("global_idx")};
      ${_("")};
      let value = ${h.getByIndices("dataIndices")};
      ${y.setByOffset("global_idx", "value")};
      `;
      return `
      ${p.registerUniform("outputSize", "u32").registerUniform("axisDimLimit", "i32").registerUniform("axis", "u32").declareVariables(h, f, y)}
      ${p.mainStart()}
        ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
        ${g}
      }`;
    };
    return { name: "Gather", shaderCache: { hint: t.cacheKey, inputDependencies: ["rank", "rank"] }, getRunData: () => ({ outputs: [{ dims: a, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(l / 64) }, programUniforms: d }), getShaderSource: c };
  }, Zg = (e) => se({ axis: e.axis }), Qg = (e, t) => {
    let r = e.inputs;
    Xp(r), e.compute(Yp(e.inputs, t));
  };
}), Zp, Jg, e0, K_ = I(() => {
  "use strict";
  G(), Y(), Q(), Zp = (e, t, r, i, n, s, a, o, u) => {
    let l = [{ type: 12, data: s }, { type: 12, data: i }, { type: 12, data: n }, { type: 12, data: r }, { type: 12, data: a }, { type: 12, data: o }, { type: 12, data: u }], d = [s];
    l.push(...P(t.dims, d));
    let c = (p) => {
      let h = E("indices_data", t.dataType, t.dims.length), f = O("input_slice_offsets_data", 12, 1, 1), y = [h, f], _ = [{ name: "output_size", type: "u32" }, { name: "batch_dims", type: "u32" }, { name: "input_dims", type: "u32", length: n.length }, { name: "sizes_from_slice_dims_data", type: "u32", length: r.length }, { name: "num_slices_per_batch", type: "u32" }, { name: "input_batch_stride", type: "u32" }, { name: "num_slice_dims", type: "u32" }];
      return `
  ${p.registerUniforms(_).declareVariables(...y)}
  ${p.mainStart()}
    ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let batch_idx = global_idx / uniforms.num_slices_per_batch;
    let base_offset = batch_idx * uniforms.input_batch_stride;

    let slice_indices_base_offset = global_idx * uniforms.num_slice_dims;
    var relative_slice_offset = 0;
    for (var dim_idx = 0u; dim_idx < uniforms.num_slice_dims; dim_idx ++) {
      var index = i32(indices_data[dim_idx + slice_indices_base_offset].x);
      let input_dim_idx = uniforms.batch_dims + dim_idx;
      if (index < 0) {
        ${n.length === 1 ? "index += i32(uniforms.input_dims);" : "index += i32(uniforms.input_dims[input_dim_idx]);"}
      }
      ${r.length === 1 ? "relative_slice_offset += index * i32(uniforms.sizes_from_slice_dims_data);" : "relative_slice_offset += index * i32(uniforms.sizes_from_slice_dims_data[dim_idx]);"}
    }

    input_slice_offsets_data[global_idx] =  base_offset + u32(relative_slice_offset);
  }`;
    };
    return e.compute({ name: "computeSliceOffsets", shaderCache: { hint: `${n.length}_${r.length}`, inputDependencies: ["rank"] }, getRunData: () => ({ outputs: [{ dims: d, dataType: e.inputs[1].dataType }], dispatchGroup: { x: Math.ceil(s / 64) }, programUniforms: l }), getShaderSource: c }, { inputs: [t], outputs: [-1] })[0];
  }, Jg = (e, t) => {
    let r = e.inputs, i = r[0].dims, n = r[0].dataType, s = r[1].dims, a = s[s.length - 1], o = T.sizeToDimension(s, s.length - 1), u = T.sizeFromDimension(i, t.batchDims + a), l = T.sizeToDimension(i, t.batchDims), d = T.sizeFromDimension(i, t.batchDims), c = o / l, p = new Array(a), h = u;
    for (let w = 0; w < a; ++w) p[a - 1 - w] = h, h *= i[t.batchDims + a - 1 - w];
    let f = Zp(e, r[1], p, t.batchDims, i, o, c, d, a), y = t.batchDims + a;
    if (y > i.length) throw new Error("last dimension of indices must not be larger than rank of input tensor");
    let _ = s.slice(0, -1).concat(i.slice(y)), g = T.size(_), m = [{ type: 12, data: g }, { type: 12, data: u }, ...P(r[0].dims, f.dims, _)], $ = (w) => {
      let b = E("data", r[0].dataType, r[0].dims.length), v = E("slice_offsets", 12, f.dims.length), x = O("output", r[0].dataType, _.length);
      return `
          ${w.registerUniform("output_size", "u32").registerUniform("slice_size", "u32").declareVariables(b, v, x)}
            ${w.mainStart()}
            ${w.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          let slice_offset = slice_offsets[global_idx / uniforms.slice_size];
          output[global_idx] = data[u32(slice_offset) + global_idx % uniforms.slice_size];
        }`;
    };
    e.compute({ name: "GatherND", shaderCache: { hint: t.cacheKey, inputDependencies: ["rank", "rank"] }, getRunData: () => ({ outputs: [{ dims: _, dataType: n }], dispatchGroup: { x: Math.ceil(g / 64) }, programUniforms: m }), getShaderSource: $ }, { inputs: [r[0], f] });
  }, e0 = (e) => ({ batchDims: e.batch_dims, cacheKey: "" });
}), Qp, Jp, t0, r0, X_ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), Qp = (e, t) => {
    if (e.length < 3 || e.length > 4) throw new Error("GatherBlockQuantized requires 3 or 4 inputs.");
    let r = T.normalizeAxis(t.quantizeAxis, e[0].dims.length), i = t.blockSize, n = e[0], s = e[2], a = e.length === 4 ? e[3] : void 0;
    if (s.dims.length !== n.dims.length || !n.dims.map((o, u) => u === r ? Math.ceil(o / i) === s.dims[u] : o === s.dims[u]).reduce((o, u) => o && u, !0)) throw new Error("Scales must have the same rank as the input tensor and the dims should match except on gatherAxis.");
    if (a) {
      if (a.dataType !== n.dataType) throw new Error("Zero point must have the same data type as the input tensor.");
      if (a.dims.length !== s.dims.length || !a.dims.map((o, u) => o === s.dims[u]).reduce((o, u) => o && u, !0)) throw new Error("Zero point must have the same rank as the input tensor and the dims should match except on quantizeAxis.");
    }
  }, Jp = (e, t) => {
    let r = e[0].dims, i = e[1].dims, n = r.length, s = T.normalizeAxis(t.gatherAxis, n), a = T.normalizeAxis(t.quantizeAxis, n), o = r.slice(0);
    o.splice(s, 1, ...i);
    let u = T.size(o), l = e[2].dataType, d = e[0].dataType === 22, c = [{ type: 12, data: u }, { type: 12, data: a }, { type: 12, data: s }, { type: 12, data: t.blockSize }, ...P(...e.map((h, f) => h.dims), o)], p = (h) => {
      let f = E("data", e[0].dataType, e[0].dims.length), y = E("inputIndices", e[1].dataType, e[1].dims.length), _ = E("scales", e[2].dataType, e[2].dims.length), g = e.length > 3 ? E("zeroPoint", e[3].dataType, e[3].dims.length) : void 0, m = O("output", l, o.length), $ = [f, y, _];
      g && $.push(g);
      let w = [{ name: "output_size", type: "u32" }, { name: "quantize_axis", type: "u32" }, { name: "gather_axis", type: "u32" }, { name: "block_size", type: "u32" }];
      return `
        ${h.registerUniforms(w).declareVariables(...$, m)}
        ${h.mainStart()}
        let output_indices = ${m.offsetToIndices("global_idx")};
        var indices_indices = ${y.type.indices}(0);
        ${i.length > 1 ? `
          for (var i: u32 = 0; i < ${i.length}; i++) {
            let index = ${m.indicesGet("output_indices", "uniforms.gather_axis + i")};
            ${y.indicesSet("indices_indices", "i", "index")};
          }` : `indices_indices = ${m.indicesGet("output_indices", "uniforms.gather_axis")};`};
        var data_indices = ${f.type.indices}(0);
        for (var i: u32 = 0; i < uniforms.gather_axis; i++) {
          let index = ${m.indicesGet("output_indices", "i")};
          ${f.indicesSet("data_indices", "i", "index")};
        }
        var index_from_indices = ${y.getByIndices("indices_indices")};
        if (index_from_indices < 0) {
          index_from_indices += ${r[s]};
        }
        ${f.indicesSet("data_indices", "uniforms.gather_axis", "u32(index_from_indices)")};
        for (var i = uniforms.gather_axis + 1; i < ${o.length}; i++) {
          let index = ${m.indicesGet("output_indices", `i + ${i.length} - 1`)};
          ${f.indicesSet("data_indices", "i", "index")};
        }
        let data_offset = ${f.indicesToOffset("data_indices")};
        let data_index = data_offset % 8;
        // Convert 4-bit packed data to 8-bit packed data.
        let packed_4bit_quantized_data = ${f.getByOffset("data_offset / 8")};
        let packed_8bit_quantized_data = (packed_4bit_quantized_data >> (4 * (data_index % 2))) & 0x0f0f0f0f;
        let quantized_data_vec = ${d ? "unpack4xI8" : "unpack4xU8"}(u32(packed_8bit_quantized_data));
        let quantized_data = quantized_data_vec[data_index / 2];
        var scale_indices = data_indices;
        let quantize_axis_index = ${_.indicesGet("data_indices", "uniforms.quantize_axis")} / uniforms.block_size;
        ${_.indicesSet("scale_indices", "uniforms.quantize_axis", "quantize_axis_index")};
        var scale = ${_.getByIndices("scale_indices")};
        ${g ? `
              let zero_point_indices = scale_indices;
              let zero_point_offset = ${g.indicesToOffset("zero_point_indices")};
              let zero_point_index = zero_point_offset % 8;
              let packed_4bit_zero_points = ${g.getByOffset("zero_point_offset / 8")};
              let packed_8bit_zero_points = (packed_4bit_zero_points >> (4 * (zero_point_index % 2))) & 0x0f0f0f0f;
              let zero_point_vec = ${d ? "unpack4xI8" : "unpack4xU8"}(u32(packed_8bit_zero_points));
              let zero_point = zero_point_vec[zero_point_index / 2];` : "var zero_point = 0"};
        let dequantized_data = ${De(l)}(quantized_data - zero_point) * scale;
        ${m.setByOffset("global_idx", "dequantized_data")};
    }`;
    };
    return { name: "GatherBlockQuantized", shaderCache: { hint: `${t.cacheKey};${e.filter((h, f) => f !== 1).map((h) => h.dims.join("_")).join(";")}`, inputDependencies: Array.from({ length: e.length }, (h, f) => "rank") }, getRunData: () => ({ outputs: [{ dims: o, dataType: l }], dispatchGroup: { x: Math.ceil(u / 64) }, programUniforms: c }), getShaderSource: p };
  }, t0 = (e, t) => {
    let r = e.inputs;
    Qp(r, t), e.compute(Jp(e.inputs, t));
  }, r0 = (e) => se({ blockSize: e.blockSize, gatherAxis: e.gatherAxis, quantizeAxis: e.quantizeAxis });
}), eh, th, i0, n0, Y_ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), eh = (e) => {
    if (!e || e.length !== 2) throw new Error("GatherElements requires 2 inputs.");
    if (e[0].dims.length < 1) throw new Error("GatherElements requires that the data input be rank >= 1.");
    if (e[0].dims.length !== e[1].dims.length) throw new Error(`GatherElements requires that the data input and
                     indices input tensors be of same rank.`);
  }, th = (e, t) => {
    let r = e[0].dims, i = e[0].dataType, n = r.length, s = e[1].dims, a = e[1].dataType, o = T.normalizeAxis(t.axis, n), u = r[o], l = s.slice(0), d = T.size(l), c = E("input", i, n), p = E("indicesInput", a, s.length), h = O("output", i, l.length), f = [{ type: 12, data: d }, { type: 6, data: u }, { type: 12, data: o }];
    return f.push(...P(r, s, l)), { name: "GatherElements", shaderCache: { inputDependencies: ["rank", "rank"] }, getRunData: () => ({ outputs: [{ dims: l, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(d / 64) }, programUniforms: f }), getShaderSource: (y) => `
      ${y.registerUniform("outputSize", "u32").registerUniform("axisDimLimit", "i32").registerUniform("axis", "u32").declareVariables(c, p, h)}
      ${y.mainStart()}
      ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

      let outputIndices = ${h.offsetToIndices("global_idx")};

      var idx = ${p.getByOffset("global_idx")};
      if (idx < 0) {
        idx = idx + uniforms.axisDimLimit;
      }
      var inputIndices = ${c.type.indices}(outputIndices);
      ${c.indicesSet("inputIndices", "uniforms.axis", "u32(idx)")};
      let value = ${c.getByIndices("inputIndices")};

      ${h.setByOffset("global_idx", "value")};
  }` };
  }, i0 = (e) => se({ axis: e.axis }), n0 = (e, t) => {
    let r = e.inputs;
    eh(r), e.compute(th(e.inputs, t));
  };
}), rh, ih, s0, a0, Z_ = I(() => {
  "use strict";
  G(), Y(), Q(), rh = (e) => {
    if (!e) throw new Error("Input is missing");
    if (e.length < 2 || e.length > 3) throw new Error("Invaid input number.");
    if (e.length === 3 && e[2].dims.length > 2) throw new Error("Invalid input shape of C");
    if (e[0].dataType !== e[1].dataType || e.length === 3 && e[0].dataType !== e[2].dataType) throw new Error("Input types are mismatched");
  }, ih = (e, t) => {
    let r = e[0].dims.slice(), i = e[1].dims.slice(), [n, s, a] = e2.getShapeOfGemmResult(r, t.transA, i, t.transB, e.length === 3 ? e[2].dims : void 0), o = [n, s];
    if (!o) throw new Error("Can't use gemm on the given tensors");
    let u = 16, l = Math.ceil(s / u), d = Math.ceil(n / u), c = !0, p = T.size(o), h = [{ type: 12, data: c ? l : p }, { type: 12, data: n }, { type: 12, data: s }, { type: 12, data: a }, { type: 1, data: t.alpha }, { type: 1, data: t.beta }], f = ["type", "type"];
    e.length === 3 && (h.push(...P(e[2].dims)), f.push("rank")), h.push(...P(o));
    let y = (g) => {
      let m = "";
      t.transA && t.transB ? m = "value += a[k * uniforms.M + m] * b[n * uniforms.K + k];" : t.transA && !t.transB ? m = "value += a[k * uniforms.M + m] * b[k * uniforms.N + n];" : !t.transA && t.transB ? m = "value += a[m * uniforms.K + k] * b[n * uniforms.K + k];" : !t.transA && !t.transB && (m = "value += a[m * uniforms.K + k] * b[k * uniforms.N + n];");
      let $ = t.alpha === 1 ? "" : "value *= uniforms.alpha;", w = E("a", e[0].dataType, e[0].dims), b = E("b", e[1].dataType, e[1].dims), v = w.type.value, x = null, k = [w, b];
      e.length === 3 && (x = E("c", e[2].dataType, e[2].dims.length), k.push(x));
      let S = O("output", e[0].dataType, o.length);
      k.push(S);
      let z = [{ name: "output_size", type: "u32" }, { name: "M", type: "u32" }, { name: "N", type: "u32" }, { name: "K", type: "u32" }, { name: "alpha", type: "f32" }, { name: "beta", type: "f32" }];
      return `
  ${g.registerUniforms(z).declareVariables(...k)}

  ${g.mainStart()}
    ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let m = global_idx / uniforms.N;
    let n = global_idx % uniforms.N;

    var value = ${v}(0);
    for (var k: u32 = 0u; k < uniforms.K; k++) {
      ${m}
    }

    ${$}
    ${x != null ? `let cOffset = ${x.broadcastedIndicesToOffset("vec2(m, n)", S)}; value += ${v}(uniforms.beta) * ${x.getByOffset("cOffset")};` : ""}
    output[global_idx] = value;
  }`;
    }, _ = (g) => {
      let m = E("a", e[0].dataType, e[0].dims), $ = E("b", e[1].dataType, e[1].dims), w = null, b = [m, $];
      e.length === 3 && (w = E("c", e[2].dataType, e[2].dims.length), b.push(w));
      let v = O("output", e[0].dataType, o.length);
      b.push(v);
      let x = [{ name: "num_tile_n", type: "u32" }, { name: "M", type: "u32" }, { name: "N", type: "u32" }, { name: "K", type: "u32" }, { name: "alpha", type: "f32" }, { name: "beta", type: "f32" }], k = "", S = "";
      t.transA && t.transB ? (S = `
      var col = tile_row_start + local_id.x;
      var row = k_start + local_id.y;
      if (col < uniforms.M && row < uniforms.K) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.M + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${m.type.value}(0);
      }

      col = k_start + local_id.x;
      row = tile_col_start + local_id.y;
      if (col < uniforms.K && row < uniforms.N) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.K + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${$.type.value}(0);
      }
      `, k = "value += tile_a[k][local_id.y] * tile_b[local_id.x][k];") : t.transA && !t.transB ? (S = `
      var col = tile_row_start + local_id.x;
      var row = k_start + local_id.y;
      if (col < uniforms.M && row < uniforms.K) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.M + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${m.type.value}(0);
      }

      col = tile_col_start + local_id.x;
      row = k_start + local_id.y;
      if (col < uniforms.N && row < uniforms.K) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.N + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${$.type.value}(0);
      }
      `, k = "value += tile_a[k][local_id.y] * tile_b[k][local_id.x];") : !t.transA && t.transB ? (S = `
      var col = k_start + local_id.x;
      var row = tile_row_start + local_id.y;
      if (col < uniforms.K && row < uniforms.M) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.K + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${m.type.value}(0);
      }

      col = k_start + local_id.x;
      row = tile_col_start + local_id.y;
      if (col < uniforms.K && row < uniforms.N) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.K + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${$.type.value}(0);
      }
      `, k = "value += tile_a[local_id.y][k] * tile_b[local_id.x][k];") : !t.transA && !t.transB && (S = `
      var col = k_start + local_id.x;
      var row = tile_row_start + local_id.y;
      if (col < uniforms.K && row < uniforms.M) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.K + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${m.type.value}(0);
      }

      col = tile_col_start + local_id.x;
      row = k_start + local_id.y;
      if (col < uniforms.N && row < uniforms.K) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.N + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${$.type.value}(0);
      }
      `, k = "value += tile_a[local_id.y][k] * tile_b[k][local_id.x];");
      let z = t.alpha === 1 ? "" : "value *= uniforms.alpha;";
      return `
  ${g.registerUniforms(x).declareVariables(...b)}
  var<workgroup> tile_a: array<array<${m.type.storage}, ${u}>, ${u}>;
  var<workgroup> tile_b: array<array<${$.type.storage}, ${u}>, ${u}>;
  ${g.mainStart([u, u, 1])}
    let tile_col_start = (workgroup_index % uniforms.num_tile_n) * ${u};
    let tile_row_start = (workgroup_index / uniforms.num_tile_n) * ${u};
    let num_tiles = (uniforms.K - 1) / ${u} + 1;
    var k_start = 0u;
    var value = ${v.type.value}(0);
    for (var t: u32 = 0u; t < num_tiles; t++) {
      ${S}
      k_start = k_start + ${u};
      workgroupBarrier();

      for (var k: u32 = 0u; k < ${u}; k++) {
        ${k}
      }
      workgroupBarrier();
    }

    ${z}
    let m = tile_row_start + local_id.y;
    let n = tile_col_start + local_id.x;
    ${w != null ? `let cOffset = ${w.broadcastedIndicesToOffset("vec2(m, n)", v)}; value += ${v.type.value}(uniforms.beta) * ${w.getByOffset("cOffset")};` : ""}
    if (m < uniforms.M && n < uniforms.N) {
      output[m * uniforms.N + n] = value;
    }
  }`;
    };
    return c ? { name: "GemmShared", shaderCache: { hint: `${t.cacheKey}`, inputDependencies: f }, getRunData: () => ({ outputs: [{ dims: o, dataType: e[0].dataType }], dispatchGroup: { x: l * d }, programUniforms: h }), getShaderSource: _ } : { name: "Gemm", shaderCache: { hint: `${t.cacheKey}`, inputDependencies: f }, getRunData: () => ({ outputs: [{ dims: o, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(p / 64) }, programUniforms: h }), getShaderSource: y };
  }, s0 = (e) => {
    let t = e.transA, r = e.transB, i = e.alpha, n = e.beta;
    return { transA: t, transB: r, alpha: i, beta: n, cacheKey: `${e.transA};${e.transB};${e.alpha === 1}` };
  }, a0 = (e, t) => {
    rh(e.inputs), e.compute(ih(e.inputs, t));
  };
}), Vt, er, Mr, Br, nh, sh, ah, oh, uh, lh, dh, ch, o0, u0, Q_ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), [Vt, er, Mr, Br] = [0, 1, 2, 3], nh = (e) => {
    if (e[0].dims.length !== 4) throw new Error("only 4-D tensor is supported.");
    if (e[0].dims.length !== e[1].dims.length) throw new Error("input dimensions must be equal to grid dimensions");
    if (e[0].dims.length - 2 !== e[1].dims[e[1].dims.length - 1]) throw new Error(`last dimension of grid must be equal to ${e[0].dims.length - 2}`);
    if (e[0].dims[0] !== e[1].dims[0]) throw new Error("grid batch size must match input batch size");
  }, sh = `
  fn gs_get_cubic_coeffs(x: f32) -> vec4<f32> {
    let cubic_alpha = -0.75f;
    let x_abs = abs(x);
    var coeffs: vec4<f32>;
    coeffs[0] = (((cubic_alpha * (x_abs + 1) - 5 * cubic_alpha) * (x_abs + 1) + 8 * cubic_alpha) * (x_abs + 1) - 4 * cubic_alpha);
    coeffs[1] = (((cubic_alpha + 2) * x_abs - (cubic_alpha + 3)) * x_abs * x_abs + 1);
    coeffs[2] = (((cubic_alpha + 2) * (1 - x_abs) - (cubic_alpha + 3)) * (1 - x_abs) * (1 - x_abs) + 1);
    coeffs[3] = (((cubic_alpha * (2 - x_abs) - 5 * cubic_alpha) * (2 - x_abs) + 8 * cubic_alpha) * (2 - x_abs) - 4 * cubic_alpha);
    return coeffs;
  }
`, ah = (e) => `
  fn gs_bicubic_interpolate(p: mat4x4<${e}>, x: f32, y: f32) -> ${e} {
    var v: vec4<f32>;
    var coeffs = gs_get_cubic_coeffs(x);
    for (var i = 0; i < 4; i++) {
      v[i] = coeffs[0] * p[i][0] + coeffs[1] * p[i][1] + coeffs[2] * p[i][2] + coeffs[3] * p[i][3];
    }
    coeffs = gs_get_cubic_coeffs(y);
    let pixel = ${e}(coeffs[0] * v[0] + coeffs[1] * v[1] + coeffs[2] * v[2] + coeffs[3] * v[3]);
    return pixel;
  }
`, oh = (e) => `
  fn gs_denormalize(n: f32, length: i32) -> f32 {
    ${e.alignCorners === 0 ? `
    // alignCorners: false => [-1, 1] to [-0.5, length - 0.5]
    return ((n + 1.0) * f32(length) - 1.0) / 2.0;
    ` : `
    // alignCorners: true => [-1, 1] to [0, length - 1]
    return (n + 1.0) / 2.0 * (f32(length - 1));
    `}
  }
`, uh = (e) => `
  ${e.paddingMode === "reflection" ? `
      fn gs_reflect(x: i32, x_min: f32, x_max: f32) -> u32 {
        var dx = 0.0;
        var fx = f32(x);
        let range = x_max - x_min;
        if (fx < x_min) {
          dx = x_min - fx;
          let n = u32(dx / range);
          let r = dx - f32(n) * range;
          if (n % 2 == 0) {
            fx = x_min + r;
          } else {
            fx = x_max - r;
          }
        } else if (fx > x_max) {
          dx = fx - x_max;
          let n = u32(dx / range);
          let r = dx - f32(n) * range;
          if (n % 2 == 0) {
            fx = x_max - r;
          } else {
            fx = x_min + r;
          }
        }
        return u32(fx);
      }` : ""}
`, lh = (e, t, r) => `
  fn pixel_at_grid(r: i32, c: i32, H: i32, W: i32, batch: u32, channel: u32, border: vec4<f32>) -> ${t} {
     var pixel = ${t}(0);
     var indices = vec4<u32>(0);
     indices[${Vt}] = batch;
     indices[${er}] = channel;` + (() => {
    switch (r.paddingMode) {
      case "zeros":
        return `
          if (r >= 0 && r < H && c >=0 && c < W) {
            indices[${Mr}] = u32(r);
            indices[${Br}] = u32(c);
          } else {
            return ${t}(0);
          }
        `;
      case "border":
        return `
          indices[${Mr}] = u32(clamp(r, 0, H - 1));
          indices[${Br}] = u32(clamp(c, 0, W - 1));
        `;
      case "reflection":
        return `
          indices[${Mr}] = gs_reflect(r, border[1], border[3]);
          indices[${Br}] = gs_reflect(c, border[0], border[2]);
        `;
      default:
        throw new Error(`padding mode ${r.paddingMode} is not supported`);
    }
  })() + `
    return ${e.getByIndices("indices")};
  }
`, dh = (e, t, r) => (() => {
    switch (r.mode) {
      case "nearest":
        return `
          let result = pixel_at_grid(i32(round(y)), i32(round(x)), H_in, W_in, indices[${Vt}], indices[${er}], border);
        `;
      case "bilinear":
        return `
          let x1 = i32(floor(x));
          let y1 = i32(floor(y));
          let x2 = x1 + 1;
          let y2 = y1 + 1;

          let p11 = pixel_at_grid(y1, x1, H_in, W_in, indices[${Vt}], indices[${er}], border);
          let p12 = pixel_at_grid(y1, x2, H_in, W_in, indices[${Vt}], indices[${er}], border);
          let p21 = pixel_at_grid(y2, x1, H_in, W_in, indices[${Vt}], indices[${er}], border);
          let p22 = pixel_at_grid(y2, x2, H_in, W_in, indices[${Vt}], indices[${er}], border);

          let dx2 = ${t}(f32(x2) - x);
          let dx1 = ${t}(x - f32(x1));
          let dy2 = ${t}(f32(y2) - y);
          let dy1 = ${t}(y - f32(y1));
          let result = dy2 * (dx2 * p11 + dx1 * p12) + dy1 * (dx2 * p21 + dx1 * p22);
        `;
      case "bicubic":
        return `
          let x0 = i32(floor(x)) - 1;
          let y0 = i32(floor(y)) - 1;
          var p: mat4x4<${t}>;
          for (var h = 0; h < 4; h++) {
            for (var w = 0; w < 4; w++) {
              p[h][w] = pixel_at_grid(h + y0, w + x0, H_in, W_in, indices[${Vt}], indices[${er}], border);
            }
          }

          let dx = x - f32(x0 + 1);
          let dy = y - f32(y0 + 1);
          let result = gs_bicubic_interpolate(p, dx, dy);
        `;
      default:
        throw new Error(`mode ${r.mode} is not supported`);
    }
  })() + `${e.setByOffset("global_idx", "result")}`, ch = (e, t) => {
    let r = E("x", e[0].dataType, e[0].dims.length), i = [e[1].dims[0], e[1].dims[1], e[1].dims[2]], n = E("grid", e[1].dataType, i.length, 2), s = [e[0].dims[0], e[0].dims[1], e[1].dims[1], e[1].dims[2]];
    t.format === "NHWC" && (s = [e[0].dims[0], e[1].dims[1], e[1].dims[2], e[0].dims[3]], [Vt, er, Mr, Br] = [0, 3, 1, 2]);
    let a = O("output", e[0].dataType, s.length), o = r.type.value, u = T.size(s), l = [{ type: 12, data: u }, ...P(e[0].dims, i, s)], d = (c) => `
  ${c.registerUniform("output_size", "u32").declareVariables(r, n, a)}
  ${sh}
  ${ah(o)}
  ${oh(t)}
  ${uh(t)}
  ${lh(r, o, t)}

  ${c.mainStart()}
    ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let H_in = i32(uniforms.x_shape[${Mr}]);
      let W_in = i32(uniforms.x_shape[${Br}]);

      ${t.alignCorners === 0 ? `
      let x_min = -0.5;
      let x_max = f32(W_in) - 0.5;
      let y_min = -0.5;
      let y_max = f32(H_in) - 0.5;
      ` : `
      let x_min = 0.0;
      let x_max = f32(W_in) - 1.0;
      let y_min = 0.0;
      let y_max = f32(H_in) - 1.0;
      `};
      let border = vec4<f32>(x_min, y_min, x_max, y_max);

      let indices = ${a.offsetToIndices("global_idx")};
      var grid_indices = vec3<u32>(indices[${Vt}], indices[${Mr}], indices[${Br}]);
      let nxy = ${n.getByIndices("grid_indices")};
      var x = gs_denormalize(f32(nxy[0]), W_in);
      var y = gs_denormalize(f32(nxy[1]), H_in);

      ${dh(a, o, t)}
  }`;
    return { name: "GridSample", shaderCache: { hint: `${t.cacheKey}`, inputDependencies: ["type", "type"] }, getRunData: (c) => {
      let p = T.size(s);
      return { outputs: [{ dims: s, dataType: c[0].dataType }], dispatchGroup: { x: Math.ceil(p / 64) }, programUniforms: l };
    }, getShaderSource: d };
  }, o0 = (e, t) => {
    nh(e.inputs), e.compute(ch(e.inputs, t));
  }, u0 = (e) => se({ alignCorners: e.align_corners, mode: e.mode, paddingMode: e.padding_mode, format: e.format });
}), He, ph, l0, Wa, hh, en, d0, c0 = I(() => {
  "use strict";
  G(), Y(), be(), ll(), pl(), Q(), zr(), He = (e, t) => e.length > t && e[t].dims.length > 0 ? e[t] : void 0, ph = (e, t) => {
    let r = e[0], i = He(e, 1), n = He(e, 2), s = He(e, 3), a = He(e, 4), o = He(e, 5), u = He(e, 6), l = He(e, 7);
    if (r.dims.length !== 3 && r.dims.length !== 5) throw new Error("Input query is expected to have 3 or 5 dimensions");
    let d = r.dims[0], c = r.dims[1], p = r.dims.length === 3 ? r.dims[2] : t.numHeads * r.dims[4], h = c, f = 0, y = 0, _ = Math.floor(p / t.numHeads);
    if (u && l && T.size(u.dims) && T.size(l.dims)) {
      if (u.dims.length !== 4) throw new Error('Input "past_key" is expected to have 4 dimensions');
      if (u.dims[0] !== d || u.dims[1] !== t.numHeads || u.dims[3] !== _) throw new Error('Input "past_key" shape (batch_size, num_heads, past_sequence_length, head_size)');
      if (l.dims[0] !== d || l.dims[1] !== t.numHeads || l.dims[3] !== _) throw new Error('Input "past_value" shape (batch_size, num_heads, past_sequence_length, head_size)');
      if (u.dims[2] !== l.dims[2]) throw new Error('Input "past_key" and "past_value" shall have same dim 2 (past_sequence_length)');
      if (l.dims.length !== 4) throw new Error('Input "past_value" is expected to have 4 dimensions');
      f = u.dims[2], y = u.dims[2];
    } else if (u && T.size(u.dims) || l && T.size(l.dims)) throw new Error('Input "past_key" and "past_value" shall be both present or both absent');
    let g;
    if (i && T.size(i.dims) > 0) {
      if (r.dims.length !== 3) throw new Error('Input "query" is expected to have 3 dimensions when key is given');
      if (i.dims.length < 3 || i.dims.length > 5) throw new Error('Input "key" is expected to have 3, 4, or 5 dimensions');
      if (r.dims[0] !== i.dims[0]) throw new Error('Input "query" and "key" shall have same dim 0 (batch size)');
      if (i.dims.length === 3) {
        if (i.dims[2] !== r.dims[2]) throw new Error('Input "query" and "key" shall have same dim 2 (hidden_size)');
        g = 2, h = i.dims[1];
      } else if (i.dims.length === 5) {
        if (i.dims[2] !== t.numHeads || i.dims[3] !== 2 || i.dims[4] !== _) throw new Error('Expect "key" shape (batch_size, kv_sequence_length, num_heads, 2, head_size) for packed kv');
        if (n) throw new Error('Expect "value" be none when "key" has packed kv format.');
        g = 5, h = i.dims[1];
      } else {
        if (i.dims[1] !== t.numHeads || i.dims[3] !== _) throw new Error('Expect "key" shape (batch_size, num_heads, kv_sequence_length, head_size) for past_key');
        g = 0, h = i.dims[2];
      }
    } else {
      if (r.dims.length !== 5) throw new Error('Input "query" is expected to have 5 dimensions when key is empty');
      if (r.dims[2] !== t.numHeads || r.dims[3] !== 3) throw new Error('Expect "query" shape (batch_size, kv_sequence_length, num_heads, 3, head_size) for packed kv');
      g = 3;
    }
    if (s && T.size(s.dims) > 0) {
      if (s.dims.length !== 1) throw new Error('Input "bias" is expected to have 1 dimension');
      if (i && i.dims.length === 5 && i.dims[3] === 2) throw new Error("bias is not allowed for packed kv.");
    }
    let m = f + h, $ = 0;
    if (a && T.size(a.dims) > 0) {
      $ = 8;
      let x = a.dims;
      throw x.length === 1 ? x[0] === d ? $ = 1 : x[0] === 3 * d + 2 && ($ = 3) : x.length === 2 && x[0] === d && x[1] === m && ($ = 5), $ === 8 ? new Error('Input "key_padding_mask" shape shall be (batch_size) or (batch_size, total_sequence_length)') : new Error("Mask not supported");
    }
    let w = !1, b = p;
    if (n && T.size(n.dims) > 0) {
      if (n.dims.length !== 3 && n.dims.length !== 4) throw new Error('Input "value" is expected to have 3 or 4 dimensions');
      if (r.dims[0] !== n.dims[0]) throw new Error('Input "query" and "value" shall have same dim 0 (batch_size)');
      if (n.dims.length === 3) {
        if (h !== n.dims[1]) throw new Error('Input "key" and "value" shall have the same dim 1 (kv_sequence_length)');
        b = n.dims[2];
      } else {
        if (h !== n.dims[2]) throw new Error('Input "key" and "value" shall have the same dim 2 (kv_sequence_length)');
        b = n.dims[1] * n.dims[3], w = !0;
      }
    }
    let v = !1;
    if (a && T.size(a.dims) > 0) throw new Error("Key padding mask is not supported");
    if (o && T.size(o.dims) > 0) {
      if (o.dims.length !== 4) throw new Error('Input "attention_bias" is expected to have 4 dimensions');
      if (o.dims[0] !== d || o.dims[1] !== t.numHeads || o.dims[2] !== c || o.dims[3] !== m) throw new Error('Expect "attention_bias" shape (batch_size, num_heads, sequence_length, total_sequence_length)');
    }
    return { batchSize: d, sequenceLength: c, pastSequenceLength: f, kvSequenceLength: h, totalSequenceLength: m, maxSequenceLength: y, inputHiddenSize: 0, hiddenSize: p, vHiddenSize: b, headSize: _, vHeadSize: Math.floor(b / t.numHeads), numHeads: t.numHeads, isUnidirectional: !1, pastPresentShareBuffer: !1, maskFilterValue: t.maskFilterValue, maskType: $, scale: t.scale, broadcastResPosBias: v, passPastInKv: w, qkvFormat: g };
  }, l0 = (e) => se({ ...e }), Wa = se({ perm: [0, 2, 1, 3] }), hh = (e, t, r, i, n, s, a) => {
    let o = [i, n, s], u = T.size(o), l = [{ type: 12, data: u }, { type: 12, data: a }, { type: 12, data: s }], d = (c) => {
      let p = O("qkv_with_bias", t.dataType, o), h = E("qkv", t.dataType, o), f = E("bias", r.dataType, o), y = [{ name: "output_size", type: "u32" }, { name: "bias_offset", type: "u32" }, { name: "hidden_size", type: "u32" }];
      return `
  ${c.registerUniforms(y).declareVariables(h, f, p)}
  ${c.mainStart()}
    ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let bias_offset_idx = (global_idx % uniforms.hidden_size) + uniforms.bias_offset;

    qkv_with_bias[global_idx] = qkv[global_idx] + bias[bias_offset_idx];
  }`;
    };
    return e.compute({ name: "MultiHeadAttentionAddBias", shaderCache: { inputDependencies: ["type", "type"] }, getRunData: () => ({ outputs: [{ dims: o, dataType: t.dataType, gpuDataType: 0 }], dispatchGroup: { x: Math.ceil(u / 64) }, programUniforms: l }), getShaderSource: d }, { inputs: [t, r], outputs: [-1] })[0];
  }, en = (e, t, r, i, n, s, a, o) => {
    let u = s;
    if (a && T.size(a.dims) > 0) {
      if (i === 1) throw new Error("AddBiasReshape is not implemented. Please export your model with packed QKV or KV");
      return u = hh(e, s, a, t, i, r * n, o), u = u.reshape([t, i, r, n]), r === 1 || i === 1 ? u : e.compute(ht(u, Wa.perm), { inputs: [u], outputs: [-1] })[0];
    } else return s.dims.length === 3 && (u = s.reshape([t, i, r, n])), r === 1 || i === 1 ? u : e.compute(ht(u, Wa.perm), { inputs: [u], outputs: [-1] })[0];
  }, d0 = (e, t) => {
    let r = ph(e.inputs, t), i = e.inputs[0], n = He(e.inputs, 1), s = He(e.inputs, 2), a = He(e.inputs, 3), o = He(e.inputs, 4), u = He(e.inputs, 5), l = He(e.inputs, 6), d = He(e.inputs, 7);
    if (i.dims.length === 5) throw new Error("Packed QKV is not implemented");
    if (n?.dims.length === 5) throw new Error("Packed KV is not implemented");
    let c = n && s && n.dims.length === 4 && s.dims.length === 4, p = en(e, r.batchSize, r.numHeads, r.sequenceLength, r.headSize, i, a, 0);
    if (c) return pn(e, p, n, s, o, void 0, l, d, u, r);
    if (!n || !s) throw new Error("key and value must be provided");
    let h = en(e, r.batchSize, r.numHeads, r.kvSequenceLength, r.headSize, n, a, r.hiddenSize), f = en(e, r.batchSize, r.numHeads, r.kvSequenceLength, r.vHeadSize, s, a, 2 * r.hiddenSize);
    pn(e, p, h, f, o, void 0, l, d, u, r);
  };
}), fh, mh, gh, yh, Uo, p0, h0, f0 = I(() => {
  "use strict";
  G(), Y(), be(), Q(), fh = (e) => {
    if (!e || e.length < 1) throw new Error("too few inputs");
  }, mh = (e, t) => {
    let r = [], i = t.numOutputs;
    return e[1].dims[0] > 0 && (e[1].getBigInt64Array().forEach((n) => r.push(Number(n))), i = r.length), se({ numOutputs: i, axis: t.axis, splitSizes: r });
  }, gh = (e) => `
fn calculateOutputIndex(index: u32) -> u32 {
    for (var i: u32 = 0u; i < ${e}u; i += 1u ) {
    if (index < ${L("uniforms.size_in_split_axis", "i", e)}) {
        return i;
    }
    }
    return ${e}u;
}`, yh = (e) => {
    let t = e.length, r = [];
    for (let i = 0; i < t; ++i) {
      let n = e[i].setByIndices("indices", "input[global_idx]");
      t === 1 ? r.push(n) : i === 0 ? r.push(`if (output_number == ${i}u) { ${n} }`) : i === t - 1 ? r.push(`else { ${n} }`) : r.push(`else if (output_number == ${i}) { ${n} }`);
    }
    return `
      fn writeBufferData(output_number: u32, indices: ${e[0].type.indices}, global_idx: u32) {
        ${r.join(`
`)}
      }`;
  }, Uo = (e, t) => {
    let r = e[0].dims, i = T.size(r), n = e[0].dataType, s = T.normalizeAxis(t.axis, r.length), a = new Array(t.numOutputs), o = E("input", n, r.length), u = new Array(t.numOutputs), l = [], d = [], c = 0, p = [{ type: 12, data: i }];
    for (let f = 0; f < t.numOutputs; f++) {
      c += t.splitSizes[f], u[f] = c;
      let y = r.slice();
      y[s] = t.splitSizes[f], d.push(y), a[f] = O(`output${f}`, n, y.length), l.push({ dims: d[f], dataType: e[0].dataType });
    }
    p.push({ type: 12, data: u }, ...P(r, ...d));
    let h = (f) => `
  ${f.registerUniform("input_size", "u32").registerUniform("size_in_split_axis", "u32", u.length).declareVariables(o, ...a)}
  ${gh(u.length)}
  ${yh(a)}

  ${f.mainStart()}
    ${f.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.input_size")}

    var indices = ${o.offsetToIndices("global_idx")};
    var index = ${o.indicesGet("indices", s)};
    let output_number = calculateOutputIndex(index);
    if (output_number != 0) {
      index -= ${L("uniforms.size_in_split_axis", "output_number - 1u", u.length)};
      ${o.indicesSet("indices", s, "index")};
    }
    writeBufferData(output_number, indices, global_idx);
  }`;
    return { name: "Split", shaderCache: { hint: t.cacheKey, inputDependencies: ["rank"] }, getShaderSource: h, getRunData: () => ({ outputs: l, dispatchGroup: { x: Math.ceil(i / 64) }, programUniforms: p }) };
  }, p0 = (e, t) => {
    fh(e.inputs);
    let r = e.inputs.length === 1 ? t : mh(e.inputs, t);
    e.compute(Uo(e.inputs, r), { inputs: [0] });
  }, h0 = (e) => {
    let t = e.axis, r = e.splitSizes, i = e.numOutputs < 0 ? r.length : e.numOutputs;
    if (i !== r.length) throw new Error("numOutputs and splitSizes length must be equal");
    return se({ axis: t, numOutputs: i, splitSizes: r });
  };
}), _h, hs, m0, g0 = I(() => {
  "use strict";
  G(), Y(), be(), Q(), _h = (e, t) => {
    let [r, i, n, s] = e, { numHeads: a, rotaryEmbeddingDim: o } = t;
    if (r.dims.length !== 3 && r.dims.length !== 4) throw new Error(`Input 'x' is expected to have 3 or 4 dimensions, got ${r.dims.length}`);
    if (!T.areEqual(i.dims, []) && !T.areEqual(i.dims, [1]) && i.dims.length !== 2) throw new Error(`Input 'position_ids' is expected to have 0, 1, or 2 dimensions, got ${i.dims.length}`);
    if (n.dims.length !== 2) throw new Error(`Input 'cos_cache' is expected to have 2 dimensions, got ${n.dims.length}`);
    if (s.dims.length !== 2) throw new Error(`Input 'sin_cache' is expected to have 2 dimensions, got ${s.dims.length}`);
    if (!T.areEqual(n.dims, s.dims)) throw new Error("Inputs 'cos_cache' and 'sin_cache' are expected to have the same shape");
    if (o > 0 && a === 0) throw new Error("num_heads must be provided if rotary_embedding_dim is specified");
    let u = r.dims[0], l = r.dims[r.dims.length - 2], d = n.dims[0], c = T.sizeFromDimension(r.dims, 1) / l, p = o === 0 ? n.dims[1] * 2 : c / a;
    if (o > p) throw new Error("rotary_embedding_dim must be less than or equal to head_size");
    if (i.dims.length === 2) {
      if (u !== i.dims[0]) throw new Error(`Input 'position_ids' dimension 0 should be of size batch_size, got ${i.dims[0]}`);
      if (l !== i.dims[1]) throw new Error(`Input 'position_ids' dimension 1 should be of size sequence_length, got ${i.dims[1]}`);
    }
    if (l > d) throw new Error("Updating cos_cache and sin_cache in RotaryEmbedding is not currently supported");
    if (p / 2 !== n.dims[1] && o / 2 !== n.dims[1]) throw new Error(`Input 'cos_cache' dimension 1 should be same as head_size / 2 or rotary_embedding_dim / 2, got ${n.dims[1]}`);
  }, hs = (e, t) => {
    let { interleaved: r, numHeads: i, rotaryEmbeddingDim: n, scale: s } = t, a = e[0].dims[0], o = T.sizeFromDimension(e[0].dims, 1), u = e[0].dims[e[0].dims.length - 2], l = o / u, d = e[2].dims[1], c = n === 0 ? d * 2 : l / i, p = new Array(a, u, l / c, c - d), h = T.computeStrides(p), f = [{ type: 1, data: s }, { type: 12, data: p }, { type: 12, data: h }, ...e[0].dims.length === 3 ? new Array({ type: 12, data: [o, l, c, 1] }) : [], ...e[0].dims.length === 4 ? new Array({ type: 12, data: [o, c, u * c, 1] }) : [], ...P(e[0].dims, e[1].dims, e[2].dims, e[3].dims, e[0].dims)], y = (_) => {
      let g = E("input", e[0].dataType, e[0].dims.length), m = E("position_ids", e[1].dataType, e[1].dims.length), $ = E("cos_cache", e[2].dataType, e[2].dims.length), w = E("sin_cache", e[3].dataType, e[3].dims.length), b = O("output", e[0].dataType, e[0].dims.length);
      return _.registerUniforms([{ name: "scale", type: "f32" }, { name: "global_shape", type: "u32", length: p.length }, { name: "global_strides", type: "u32", length: h.length }, { name: "input_output_strides", type: "u32", length: h.length }]), `
        ${_.declareVariables(g, m, $, w, b)}

        ${_.mainStart(wi)}
          let half_rotary_emb_dim = uniforms.${$.name}_shape[1];
          let bsnh = global_idx / uniforms.global_strides % uniforms.global_shape;
          let size = uniforms.global_shape[0] * uniforms.global_strides[0];
          ${_.guardAgainstOutOfBoundsWorkgroupSizes("size")}

          if (bsnh[3] < half_rotary_emb_dim) {
            let position_ids_idx =
                ${m.broadcastedIndicesToOffset("bsnh.xy", O("", m.type.tensor, 2))};
            let position_id =
                u32(${m.getByOffset("position_ids_idx")}) + select(0, bsnh[1], position_ids_idx == 0);
            let i = dot(bsnh, uniforms.input_output_strides) + select(0, bsnh[3], ${r});
            let j = i + select(half_rotary_emb_dim, 1, ${r});
            let re = ${g.getByOffset("i")} * ${$.get("position_id", "bsnh[3]")} -
                ${g.getByOffset("j")} * ${w.get("position_id", "bsnh[3]")};
            ${b.setByOffset("i", "re")}
            let im = ${g.getByOffset("i")} * ${w.get("position_id", "bsnh[3]")} +
                ${g.getByOffset("j")} * ${$.get("position_id", "bsnh[3]")};
            ${b.setByOffset("j", "im")}
          } else {
            let k = dot(bsnh, uniforms.input_output_strides) + half_rotary_emb_dim;
            ${b.setByOffset("k", g.getByOffset("k"))}
          }
        }`;
    };
    return { name: "RotaryEmbedding", shaderCache: { hint: se({ interleaved: r }).cacheKey, inputDependencies: ["rank", "rank", "rank", "rank"] }, getShaderSource: y, getRunData: () => ({ outputs: [{ dims: e[0].dims, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(T.size(p) / wi) }, programUniforms: f }) };
  }, m0 = (e, t) => {
    _h(e.inputs, t), e.compute(hs(e.inputs, t));
  };
}), $h, wh, ja, bh, y0, J_ = I(() => {
  "use strict";
  be(), G(), pl(), c0(), f0(), zr(), g0(), Q(), $h = (e, t) => {
    if (t.doRotary && e.length <= 7) throw new Error("cos_cache and sin_cache inputs are required if do_rotary is specified");
    let r = e[0], i = e[1], n = e[2], s = e[3], a = e[4];
    if (t.doRotary !== 0 && e.length <= 7) throw new Error("cos_cast and sin_cache are expected if do_rotary attribute is non-zero");
    if (t.localWindowSize !== -1) throw new Error("Local attention is not supported");
    if (t.softcap !== 0) throw new Error("Softcap is not supported");
    if (t.rotaryInterleaved !== 0) throw new Error("Rotary interleaved is not supported");
    if (t.smoothSoftmax) throw new Error("Smooth softmax is not supported");
    if (r.dims.length !== 3 && r.dims.length !== 5) throw new Error("Input query is expected to have 3 or 5 dimensions");
    let o = !1, u = r.dims[0], l = r.dims[1], d = r.dims.length === 3 ? o ? r.dims[2] / 3 : r.dims[2] : t.numHeads * r.dims[4], c = l, p = 0, h = !i || i.dims.length === 0, f = Math.floor(h ? d / (t.numHeads + 2 * t.kvNumHeads) : d / t.numHeads);
    h && (d = f * t.numHeads);
    let y = s && s.dims.length !== 0, _ = a && a.dims.length !== 0;
    if (y && s.dims.length === 4 && s.dims[0] === u && s.dims[1] !== t.kvNumHeads && s.dims[2] === t.kvNumHeads && s.dims[3] === f) throw new Error("BSNH pastKey/pastValue is not supported");
    if (y && _) {
      if (s.dims.length !== 4) throw new Error('Input "past_key" is expected to have 4 dimensions');
      if (a.dims.length !== 4) throw new Error('Input "past_value" is expected to have 4 dimensions');
      p = s.dims[2];
    } else if (y || _) throw new Error('Input "past_key" and "past_value" shall be both present or both absent');
    let g = 1;
    if (i && i.dims.length > 0) {
      if (r.dims.length !== 3) throw new Error('Input "query" is expected to have 3 dimensions when key is given');
      if (i.dims.length < 3 || i.dims.length > 5) throw new Error('Input "key" is expected to have 3, 4, or 5 dimensions');
      if (r.dims[0] !== i.dims[0]) throw new Error('Input "query" and "key" shall have same dim 0 (batch size)');
      if (i.dims.length === 3) {
        if (r.dims[2] % i.dims[2] !== 0) throw new Error('Dimension 2 of "query" should be a multiple of "key"');
        c = i.dims[1];
      } else if (i.dims.length === 5) {
        if (i.dims[2] !== t.numHeads || i.dims[3] !== 2 || i.dims[4] !== f) throw new Error('Expect "key" shape (batch_size, kv_sequence_length, num_heads, 2, head_size) for packed kv');
        if (n) throw new Error('Expect "value" be none when "key" has packed kv format.');
        c = i.dims[1];
      } else {
        if (i.dims[1] !== t.numHeads || i.dims[3] !== f) throw new Error('Expect "key" shape (batch_size, num_heads, kv_sequence_length, head_size) for past_key');
        c = i.dims[2];
      }
    } else {
      if (r.dims.length !== 3 && r.dims.length !== 5) throw new Error('Input "query" is expected to have 3 or 5 dimensions when key is empty');
      if (r.dims.length === 5 && (r.dims[2] !== t.numHeads || r.dims[3] !== 3)) throw new Error('Expect "query" shape (batch_size, kv_sequence_length, num_heads, 3, head_size) for packed kv');
      g = 3;
    }
    let m = 0, $ = !1, w = t.kvNumHeads ? f * t.kvNumHeads : d;
    if (n && n.dims.length > 0) {
      if (n.dims.length !== 3 && n.dims.length !== 4) throw new Error('Input "value" is expected to have 3 or 4 dimensions');
      if (r.dims[0] !== n.dims[0]) throw new Error('Input "query" and "value" shall have same dim 0 (batch_size)');
      if (n.dims.length === 3) {
        if (c !== n.dims[1]) throw new Error('Input "key" and "value" shall have the same dim 1 (kv_sequence_length)');
        w = n.dims[2];
      } else {
        if (c !== n.dims[2]) throw new Error('Input "past_key" and "past_value" shall have the same dim 2 (kv_sequence_length)');
        w = n.dims[1] * n.dims[3], $ = !0;
      }
    }
    let b = e.length > 4 ? e[5] : void 0;
    if (b) {
      if (b.dims.length === 0) throw new Error("seqlens_k must be at least 1D, got scalar.");
      let v = b.dims.reduce((x, k) => x * k, 1);
      if (v !== u) throw new Error(`seqlens_k must have batch_size (${u}) elements, got ${v}.`);
      for (let x = 0; x < b.dims.length; x++) if (b.dims[x] !== 1 && b.dims[x] !== u) throw new Error(`seqlens_k has unexpected shape. Each dimension must be 1 or batch_size (${u}), got dims[${x}] = ${b.dims[x]}.`);
    }
    return { batchSize: u, sequenceLength: l, pastSequenceLength: p, kvSequenceLength: c, totalSequenceLength: -1, maxSequenceLength: -1, inputHiddenSize: 0, hiddenSize: d, vHiddenSize: w, headSize: f, vHeadSize: Math.floor(w / t.kvNumHeads), numHeads: t.numHeads, kvNumHeads: t.kvNumHeads, nReps: t.numHeads / t.kvNumHeads, pastPresentShareBuffer: !1, maskType: m, scale: t.scale, broadcastResPosBias: !1, passPastInKv: $, qkvFormat: g };
  }, wh = se({ perm: [0, 2, 1, 3] }), ja = (e, t, r) => {
    let i = t, n = r.kvNumHeads;
    return t.dims.length === 3 && r.kvSequenceLength !== 0 && (i = t.reshape([r.batchSize, r.kvSequenceLength, n, r.headSize]), i = e.compute(ht(i, wh.perm), { inputs: [i], outputs: [-1] })[0]), i;
  }, bh = (e, t, r, i) => {
    let n = 7, s = ["type", "type"], a = [e * t], o = e * t, u = [{ type: 12, data: o }, { type: 12, data: t }, { type: 12, data: e }], l = (d) => {
      let c = E("seq_lens", r.dataType, r.dims), p = E("total_seq_lens", i.dataType, i.dims), h = O("pos_ids", n, a), f = [{ name: "output_size", type: "u32" }, { name: "sequence_length", type: "u32" }, { name: "batch_size", type: "u32" }];
      return `
  ${d.registerUniforms(f).declareVariables(c, p, h)}
  ${d.mainStart()}
    ${d.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let total_sequence_length = u32(${p.getByOffset("0")});
    let is_subsequent_prompt = uniforms.sequence_length > 1 && uniforms.sequence_length != total_sequence_length;
    let is_first_prompt = !is_subsequent_prompt && uniforms.sequence_length == total_sequence_length;
    let batch_idx = global_idx / uniforms.sequence_length;
    let sequence_idx = i32(global_idx % uniforms.sequence_length);
    var pos_id: i32 = 0;
    let seqlen = ${c.getByOffset("batch_idx")};
    let total_seqlen = seqlen + 1;
    if (is_first_prompt) {
      if (sequence_idx < total_seqlen) {
        pos_id = sequence_idx;
      } else {
        pos_id = 1;
      }
      ${h.setByOffset("global_idx", "pos_id")}
    } else if (is_subsequent_prompt) {
      let past_seqlen = total_seqlen - i32(uniforms.sequence_length);
      if (past_seqlen + sequence_idx < total_seqlen) {
        pos_id = past_seqlen + sequence_idx;
      } else {
        pos_id = 1;
      }
      ${h.setByOffset("global_idx", "pos_id")}
    } else if (global_idx < uniforms.batch_size) {
      ${h.setByOffset("global_idx", "seqlen")}
    };
  }
  `;
    };
    return { name: "GeneratePositionIds", shaderCache: { hint: `${e};${t}`, inputDependencies: s }, getRunData: () => ({ outputs: [{ dims: a, dataType: n }], dispatchGroup: { x: Math.ceil(o / 64) }, programUniforms: u }), getShaderSource: l };
  }, y0 = (e, t) => {
    if (e.inputs.length > 14 && e.inputs[14] || e.inputs.length > 15 && e.inputs[15]) throw new Error("GroupQueryAttention (JSEP): q_norm_weight / k_norm_weight inputs are not supported. The per-head Q/K RMS normalization prologue is implemented only on the CUDA and native WebGPU EPs.");
    let r = $h(e.inputs, t);
    if (e.inputs[0].dims.length === 5) throw new Error("Packed QKV is not implemented");
    if (e.inputs[1]?.dims.length === 5) throw new Error("Packed KV is not implemented");
    let i = e.inputs[0], n = e.inputs[1] && e.inputs[1].dims.length > 0 ? e.inputs[1] : void 0, s = e.inputs[2] && e.inputs[2].dims.length > 0 ? e.inputs[2] : void 0, a = e.inputs[3] && e.inputs[3].dims.length !== 0 ? e.inputs[3] : void 0, o = e.inputs[4] && e.inputs[4].dims.length !== 0 ? e.inputs[4] : void 0, u = e.inputs.length > 4 ? e.inputs[5] : void 0, l = e.inputs.length > 5 ? e.inputs[6] : void 0, d = r.kvNumHeads ? r.kvNumHeads : r.numHeads, c = se({ axis: 2, numOutputs: 3, splitSizes: [r.numHeads * r.headSize, d * r.headSize, d * r.headSize] }), [p, h, f] = !n && !s ? e.compute(Uo([i], c), { inputs: [i], outputs: [-1, -1, -1] }) : [i, n, s], y, _;
    if (t.doRotary) {
      let w = e.compute(bh(r.batchSize, r.sequenceLength, u, l), { inputs: [u, l], outputs: [-1] })[0], b = e.inputs[7], v = e.inputs[8], x = se({ interleaved: t.rotaryInterleaved !== 0, numHeads: r.numHeads, rotaryEmbeddingDim: 0, scale: t.scale }), k = [p, w, b, v], S = [-1];
      y = e.compute(hs(k, x), { inputs: k, outputs: S })[0], k.splice(0, 1, h);
      let z = se({ interleaved: t.rotaryInterleaved !== 0, numHeads: r.kvNumHeads, rotaryEmbeddingDim: 0, scale: t.scale });
      _ = e.compute(hs(k, z), { inputs: k, outputs: S })[0];
    }
    let g = en(e, r.batchSize, r.numHeads, r.sequenceLength, r.headSize, t.doRotary ? y : p, void 0, 0), m = ja(e, t.doRotary ? _ : h, r), $ = ja(e, f, r);
    pn(e, g, m, $, void 0, void 0, a, o, void 0, r, u, l);
  };
}), Ha, vh, xh, _0, e$ = I(() => {
  "use strict";
  G(), Y(), zr(), Q(), Ha = (e, t, r, i, n, s, a, o) => {
    let u = $e(s), l = u === 1 ? "f32" : `vec${u}f`, d = u === 1 ? "vec2f" : `mat2x${u}f`, c = n * a, p = 64;
    c === 1 && (p = 256);
    let h = [n, a, s / u], f = [n, a, 2], y = ["rank", "type", "type"], _ = [];
    _.push(...P(h, f));
    let g = (m) => {
      let $ = E("x", t.dataType, 3, u), w = E("scale", r.dataType, r.dims), b = E("bias", i.dataType, i.dims), v = O("output", 1, 3, 2), x = [$, w, b, v];
      return `
  var<workgroup> workgroup_shared : array<${d}, ${p}>;
  const workgroup_size = ${p}u;
  ${m.declareVariables(...x)}
  ${m.mainStart(p)}
    let batch = workgroup_index / uniforms.x_shape[1];
    let channel = workgroup_index % uniforms.x_shape[1];
    let hight = uniforms.x_shape[2];
    // initialize workgroup memory
    var sum = ${l}(0);
    var squared_sum = ${l}(0);
    for (var h = local_idx; h < hight; h += workgroup_size) {
      let value = ${l}(${$.get("batch", "channel", "h")});
      sum += value;
      squared_sum += value * value;
    }
    workgroup_shared[local_idx] = ${d}(sum, squared_sum);
    workgroupBarrier();

    for (var currSize = workgroup_size >> 1;  currSize > 0; currSize = currSize >> 1) {
      if (local_idx < currSize) {
        workgroup_shared[local_idx] = workgroup_shared[local_idx] + workgroup_shared[local_idx + currSize];
      }
      workgroupBarrier();
    }
    if (local_idx == 0) {
      let sum_final = ${Sr("workgroup_shared[0][0]", u)} / f32(hight * ${u});
      let squared_sum_final = ${Sr("workgroup_shared[0][1]", u)} / f32(hight * ${u});

      let inv_std_dev = inverseSqrt(squared_sum_final - sum_final * sum_final + f32(${o}));
      let channel_scale = inv_std_dev * f32(scale[channel]);
      let channel_shift = f32(bias[channel]) - sum_final * channel_scale;
      output[workgroup_index] = vec2f(channel_scale, channel_shift);
    }
  }`;
    };
    return e.compute({ name: "InstanceNormComputeChannelScaleShift", shaderCache: { hint: `${u};${o};${p}`, inputDependencies: y }, getRunData: () => ({ outputs: [{ dims: f, dataType: 1 }], dispatchGroup: { x: c }, programUniforms: _ }), getShaderSource: g }, { inputs: [t, r, i], outputs: [-1] })[0];
  }, vh = (e, t, r) => {
    let i = t[0].dims, n = i, s = 2, a = i[0], o = i[1], u = T.sizeFromDimension(i, s), l = $e(u), d = T.size(n) / l, c = Ha(e, t[0], t[1], t[2], a, u, o, r.epsilon), p = [a, o, u / l], h = [a, o], f = ["type", "none"], y = (_) => {
      let g = E("x", t[0].dataType, p.length, l), m = E("scale_shift", 1, h.length, 2), $ = O("output", t[0].dataType, p.length, l), w = [g, m, $];
      return `
  ${_.registerUniform("output_size", "u32").declareVariables(...w)}
  ${_.mainStart()}
  ${_.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let outputIndices = ${$.offsetToIndices("global_idx")};
      let batch = outputIndices[0];
      let channel = outputIndices[1];
      let scale_shift = ${m.getByIndices("vec2<u32>(batch, channel)")};
      let value = ${g.getByOffset("global_idx")} * ${$.type.value}(scale_shift.x) + ${$.type.value}(scale_shift.y);
      ${$.setByOffset("global_idx", "value")};
  }`;
    };
    e.compute({ name: "InstanceNormalization", shaderCache: { hint: `${l}`, inputDependencies: f }, getRunData: () => ({ outputs: [{ dims: n, dataType: t[0].dataType }], dispatchGroup: { x: Math.ceil(d / 64) }, programUniforms: [{ type: 12, data: d }, ...P(p, h, p)] }), getShaderSource: y }, { inputs: [t[0], c] });
  }, xh = (e, t, r) => {
    let i = t[0].dims, n = i, s = i[0], a = i[i.length - 1], o = T.sizeFromDimension(i, 1) / a, u = $e(a), l = T.size(n) / u, d = [{ type: 12, data: o }, { type: 12, data: Math.floor(a / u) }], c = ["type", "type"], p = !1, h = [0, i.length - 1];
    for (let g = 0; g < i.length - 2; g++) p = p || i[g + 1] !== 1, h.push(g + 1);
    p = p && i[i.length - 1] !== 1;
    let f = p ? e.compute(ht(e.inputs[0], h), { inputs: [e.inputs[0]], outputs: [-1] })[0] : e.inputs[0].reshape(Array.from({ length: i.length }, (g, m) => i[h[m]])), y = Ha(e, f, t[1], t[2], s, o, a, r.epsilon), _ = (g) => {
      let m = Ue(t[0].dataType), $ = u === 1 ? "vec2f" : `mat${u}x2f`, w = (x) => {
        let k = x === 0 ? "x" : "y", S = u === 1 ? "f32" : `vec${u}f`;
        switch (u) {
          case 1:
            return `${m}(${S}(scale.${k}))`;
          case 2:
            return `vec2<${m}>(${S}(scale[0].${k}, scale[1].${k}))`;
          case 4:
            return `vec4<${m}>(${S}(scale[0].${k}, scale[1].${k}, scale[2].${k}, scale[3].${k}))`;
          default:
            throw new Error(`Not supported compoents ${u}`);
        }
      }, b = E("input", t[0].dataType, t[0].dims, u), v = O("output", t[0].dataType, n, u);
      return `
  @group(0) @binding(0) var<storage, read> input : array<${b.type.storage}>;
  @group(0) @binding(1) var<storage, read> scale_input : array<${$}>;
  @group(0) @binding(2) var<storage, read_write> output : array<${v.type.storage}>;
  struct Uniforms {H: u32, C : u32};
  @group(0) @binding(3) var<uniform> uniforms: Uniforms;

  ${g.mainStart()}
    let current_image_number = global_idx / (uniforms.C * uniforms.H);
    let current_channel_number = global_idx % uniforms.C;

    let scale_offset = current_image_number * uniforms.C + current_channel_number;
    let scale = scale_input[scale_offset];
    output[global_idx] = fma(input[global_idx], ${w(0)}, ${w(1)});
  }`;
    };
    e.compute({ name: "InstanceNormalizationNHWC", shaderCache: { hint: `${u}`, inputDependencies: c }, getRunData: () => ({ outputs: [{ dims: n, dataType: t[0].dataType }], dispatchGroup: { x: Math.ceil(l / 64) }, programUniforms: d }), getShaderSource: _ }, { inputs: [t[0], y] });
  }, _0 = (e, t) => {
    t.format === "NHWC" ? xh(e, e.inputs, t) : vh(e, e.inputs, t);
  };
}), Th, kh, $0, t$ = I(() => {
  "use strict";
  G(), Y(), Q(), Th = (e) => {
    if (!e || e.length < 2) throw new Error("layerNorm requires at least 2 inputs.");
  }, kh = (e, t, r) => {
    let i = t.simplified, n = e[0].dims, s = e[1], a = !i && e[2], o = n, u = T.normalizeAxis(t.axis, n.length), l = T.sizeToDimension(n, u), d = T.sizeFromDimension(n, u), c = T.size(s.dims), p = a ? T.size(a.dims) : 0;
    if (c !== d || a && p !== d) throw new Error(`Size of X.shape()[axis:] == ${d}.
       Size of scale and bias (if provided) must match this.
       Got scale size of ${c} and bias size of ${p}`);
    let h = [];
    for (let b = 0; b < n.length; ++b) b < u ? h.push(n[b]) : h.push(1);
    let f = $e(d), y = ["type", "type"], _ = [{ type: 12, data: l }, { type: 1, data: d }, { type: 12, data: Math.floor(d / f) }, { type: 1, data: t.epsilon }];
    a && y.push("type");
    let g = r > 1, m = r > 2, $ = (b) => {
      let v = Ue(e[0].dataType), x = [E("x", e[0].dataType, e[0].dims, f), E("scale", s.dataType, s.dims, f)];
      a && x.push(E("bias", a.dataType, a.dims, f)), x.push(O("output", e[0].dataType, o, f)), g && x.push(O("mean_data_output", 1, h)), m && x.push(O("inv_std_output", 1, h));
      let k = [{ name: "norm_count", type: "u32" }, { name: "norm_size", type: "f32" }, { name: "norm_size_vectorized", type: "u32" }, { name: "epsilon", type: "f32" }];
      return `
  ${b.registerUniforms(k).declareVariables(...x)}
  ${b.mainStart()}
    ${b.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.norm_count")}
    let offset = global_idx * uniforms.norm_size_vectorized;
    var mean_vector = ${Co("f32", f)};
    var mean_square_vector = ${Co("f32", f)};

    for (var h: u32 = 0u; h < uniforms.norm_size_vectorized; h++) {
      let value = ${ai(v, f, "x[h + offset]")};
      mean_vector += value;
      mean_square_vector += value * value;
    }
    let mean = ${Sr("mean_vector", f)} / uniforms.norm_size;
    let inv_std_dev = inverseSqrt(${Sr("mean_square_vector", f)} / uniforms.norm_size ${i ? "" : "- mean * mean"} + uniforms.epsilon);

    for (var j: u32 = 0; j < uniforms.norm_size_vectorized; j++) {
      let f32input = ${ai(v, f, "x[j + offset]")};
      let f32scale = ${ai(v, f, "scale[j]")};
      output[j + offset] = ${x[0].type.value}((f32input ${i ? "" : "- mean"}) * inv_std_dev * f32scale
        ${a ? `+ ${ai(v, f, "bias[j]")}` : ""}
      );
    }

    ${g ? "mean_data_output[global_idx] = mean" : ""};
    ${m ? "inv_std_output[global_idx] = inv_std_dev" : ""};
  }`;
    }, w = [{ dims: o, dataType: e[0].dataType }];
    return g && w.push({ dims: h, dataType: 1 }), m && w.push({ dims: h, dataType: 1 }), { name: "LayerNormalization", shaderCache: { hint: `${f};${r};${i}`, inputDependencies: y }, getRunData: () => ({ outputs: w, dispatchGroup: { x: Math.ceil(l / 64) }, programUniforms: _ }), getShaderSource: $ };
  }, $0 = (e, t) => {
    Th(e.inputs), e.compute(kh(e.inputs, t, e.outputCount));
  };
}), Eh, w0, r$ = I(() => {
  "use strict";
  Y(), yl(), _l(), Eh = (e) => {
    if (!e || e.length !== 2) throw new Error("MatMul requires 2 inputs.");
    if (e[0].dims[e[0].dims.length - 1] !== e[1].dims[e[1].dims.length - 2]) throw new Error("shared dimension does not match.");
  }, w0 = (e) => {
    Eh(e.inputs);
    let t = $i.calcShape(e.inputs[0].dims, e.inputs[1].dims, !0);
    if (!t) throw new Error("Can't use matmul on the given tensors");
    let r = t[t.length - 1], i = e.inputs[0].dims[e.inputs[0].dims.length - 1];
    if (r < 8 && i < 8) e.compute(gl(e.inputs, { activation: "" }, t));
    else {
      let n = t[t.length - 2], s = T.size(e.inputs[0].dims.slice(0, -2)), a = T.size(e.inputs[1].dims.slice(0, -2));
      if (s !== 1 && n === 1 && a === 1) {
        let o = e.inputs[0].reshape([1, s, i]), u = e.inputs[1].reshape([1, i, r]), l = [1, s, r], d = [o, u];
        e.compute(ps(d, { activation: "" }, t, l), { inputs: d });
      } else e.compute(ps(e.inputs, { activation: "" }, t));
    }
  };
}), Sh, Ih, Ah, b0, v0, i$ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), Sh = (e, t) => {
    if (e.length < 3 || e.length > 4) throw new Error("MatMulNBits requires 3 or 4 inputs");
    let r = e[0], i = r.dims.length;
    if (r.dims[i - 1] !== t.k) throw new Error("The last dim of input shape does not match the k value");
    let n = Math.floor((t.k + t.blockSize - 1) / t.blockSize), s = t.blockSize / 8 * t.bits, a = e[1];
    if (!T.areEqual(a.dims, [t.n, n, s])) throw new Error("The second inputs must be 3D tensor with shape N X nBlocksPerCol X blobSize");
    let o = e[2].dims;
    if (T.size(o) !== t.n * n) throw new Error("scales input size error.");
    if (e.length === 4) {
      let u = e[3].dims, l = t.n * (t.bits === 8 ? n : Math.floor((n * t.bits + 7) / 8));
      if (T.size(u) !== l) throw new Error("zeroPoints input size error.");
    }
  }, Ih = (e, t) => {
    let r = e[0].dims, i = r.length, n = r[i - 2], s = t.k, a = t.n, o = r.slice(0, i - 2), u = T.size(o), l = e[1].dims[2] / 4, d = e[0].dataType, c = $e(t.k), p = $e(l), h = $e(a), f = o.concat([n, a]), y = n > 1 && a / h % 2 === 0 ? 2 : 1, _ = T.size(f) / h / y, g = 64, m = [], $ = [u, n, s / c], w = T.convertShape(e[1].dims).slice();
    w.splice(-1, 1, l / p), m.push(...P($)), m.push(...P(w)), m.push(...P(e[2].dims)), e.length === 4 && m.push(...P(T.convertShape(e[3].dims)));
    let b = [u, n, a / h];
    m.push(...P(b));
    let v = (x) => {
      let k = $.length, S = E("a", e[0].dataType, k, c), z = E("b", 12, w.length, p), V = E("scales", e[2].dataType, e[2].dims.length), q = [S, z, V], H = e.length === 4 ? E("zero_points", 12, e[3].dims.length) : void 0;
      H && q.push(H);
      let K = b.length, X = O("output", e[0].dataType, K, h), j = Ue(e[0].dataType), C = (() => {
        switch (c) {
          case 1:
            return `array<${j}, 8>`;
          case 2:
            return `mat4x2<${j}>`;
          case 4:
            return `mat2x4<${j}>`;
          default:
            throw new Error(`${c}-component is not supported.`);
        }
      })(), ue = Math.floor(32 / t.bits), J = Math.floor(ue / 8), Z = () => {
        let R = "";
        for (let B = 0; B < J; B++) {
          let ze = B * t.bits * 4, dr = ze + t.bits;
          R += `
          // reuse a data (pass ${B})
            var input_offset${B > 0 ? B : ""} = ${B === 0 ? S.indicesToOffset(`${S.type.indices}(batch, row, word_offset)`) : "input_offset"};
            var a_data${B > 0 ? B : ""}: ${C};
            for (var j${B > 0 ? B : ""}: u32 = 0; j${B > 0 ? B : ""} < ${8 / c}; j${B > 0 ? B : ""}++) {
              a_data${B > 0 ? B : ""}[j${B > 0 ? B : ""}] = ${S.getByOffset(`input_offset${B > 0 ? B : ""}`)};
              input_offset${B > 0 ? B : ""}++;
            }
          `;
          for (let et = 0; et < h * y; et++) R += `
            b_value = ${p === 1 ? `b${et}_data` : `b${et}_data[i]`};
            ${t.bits === 2 ? `{
              let half_word = b_value >> ${B * 16}u;
              let byte_lo = half_word & 0xFFu;
              let byte_hi = (half_word >> 8u) & 0xFFu;
              let spread_word = (byte_lo & 0xFu) | ((byte_lo >> 4u) << 8u) | ((byte_hi & 0xFu) << 16u) | ((byte_hi >> 4u) << 24u);
              b_value_lower = unpack4xU8(spread_word & b_mask);
              b_value_upper = unpack4xU8((spread_word >> 2u) & b_mask);
            }` : `b_value_lower = unpack4xU8((b_value >> ${ze}u) & b_mask);
            b_value_upper = unpack4xU8((b_value >> ${dr}u) & b_mask);`}
            b_quantized_values = ${C}(${Array.from({ length: 4 }, (qe, Ne) => `${j}(b_value_lower[${Ne}]), ${j}(b_value_upper[${Ne}])`).join(", ")});
            b_dequantized_values = ${c === 1 ? `${C}(${Array.from({ length: 8 }, (qe, Ne) => `(b_quantized_values[${Ne}] - ${H ? `zero_point${et}` : "zero_point"}) * scale${et}`).join(", ")});` : `(b_quantized_values - ${C}(${Array(8).fill(`${H ? `zero_point${et}` : "zero_point"}`).join(",")})) * scale${et};`};
            workgroup_shared[local_id.x * ${y} + ${Math.floor(et / h)}]${h > 1 ? `[${et % h}]` : ""} += ${Array.from({ length: 8 / c }, (qe, Ne) => `${c === 1 ? `a_data${B > 0 ? B : ""}[${Ne}] * b_dequantized_values[${Ne}]` : `dot(a_data${B > 0 ? B : ""}[${Ne}], b_dequantized_values[${Ne}])`}`).join(" + ")};
          `;
        }
        return R;
      }, A = () => {
        let R = `
            var col_index = col * ${h};
            ${H ? `
            let zero_point_values_per_byte: u32 = ${Math.floor(8 / t.bits)}u;
            let zero_point_bytes_per_col = (nBlocksPerCol + zero_point_values_per_byte - 1u) / zero_point_values_per_byte;
            var zero_point_byte_count: u32;
            var zero_point_word_index: u32;
            var zero_point_byte_offset: u32;
            let zero_point_sub_offset: u32 = block % zero_point_values_per_byte;
            var zero_point_bits_offset: u32;
            var zero_point_word: u32;` : `
            // The default zero point is ${Math.pow(2, t.bits - 1)} for unsigned ${t.bits}-bit quantization.
            let zero_point = ${j}(${Math.pow(2, t.bits - 1).toFixed(1)});`}
            `;
        for (let B = 0; B < h * y; B++) R += `
            let scale${B} = ${V.getByOffset("col_index * nBlocksPerCol + block")};
            ${H ? `
            zero_point_byte_count = col_index * zero_point_bytes_per_col + (block / zero_point_values_per_byte);
            zero_point_word_index = zero_point_byte_count >> 0x2u;
            zero_point_byte_offset = zero_point_byte_count & 0x3u;
            zero_point_bits_offset = (zero_point_byte_offset << 3) + (zero_point_sub_offset * ${t.bits}u);
            zero_point_word = ${H.getByOffset("zero_point_word_index")} >> zero_point_bits_offset;
            let zero_point${B} = ${j}((zero_point_word) & ${t.bits === 2 ? "0x3u" : "0xFu"});` : ""}
            col_index += 1;`;
        return R;
      }, M = () => {
        let R = `col_index = col * ${h};`;
        for (let B = 0; B < h * y; B++) R += `
            let b${B}_data = ${z.getByIndices(`${z.type.indices}(col_index, block, word)`)};
            col_index += 1;`;
        return R += `
            var b_value: u32;
            let b_mask: u32 = ${t.bits === 2 ? "0x03030303u" : "0x0F0F0F0Fu"};
            var b_value_lower: vec4<u32>;
            var b_value_upper: vec4<u32>;
            var b_quantized_values: ${C};
            var b_dequantized_values: ${C};`, R;
      };
      return `
        var<workgroup> workgroup_shared: array<${X.type.value}, ${y * g}>;
        ${x.declareVariables(...q, X)}
        ${x.mainStart([g, 1, 1])}
          let output_indices = ${X.offsetToIndices(`(global_idx / ${g}) * ${y}`)};
          let col = output_indices[2];
          let row = output_indices[1];
          let batch = output_indices[0];
          let nBlocksPerCol = uniforms.b_shape[1];

          for (var block = local_id.x; block < nBlocksPerCol; block += ${g}) {
            //process one block
            var word_offset: u32 = block * ${t.blockSize / c};
            ${A()}
            for (var word: u32 = 0; word < ${l}; word += ${p}) {
              ${M()}
              for (var i: u32 = 0; i < ${p}; i++) {
                ${Z()}
                word_offset += ${ue / c};
              }
            }
          }
          workgroupBarrier();

          if (local_id.x < ${y}) {
            var output_value: ${X.type.value} = ${X.type.value}(0);
            var workgroup_shared_offset: u32 = local_id.x;
            for (var b: u32 = 0u; b < ${g}u; b++) {
              output_value += workgroup_shared[workgroup_shared_offset];
              workgroup_shared_offset += ${y};
            }
            ${X.setByIndices(`${X.type.indices}(batch, row, col + local_id.x)`, "output_value")};
          }
        }`;
    };
    return { name: "MatMulNBits", shaderCache: { hint: `${t.blockSize};${t.bits};${c};${p};${h};${y};${g}`, inputDependencies: Array(e.length).fill("rank") }, getRunData: () => ({ outputs: [{ dims: f, dataType: d }], dispatchGroup: { x: _ }, programUniforms: m }), getShaderSource: v };
  }, Ah = (e, t) => {
    let r = e[0].dims, i = r.length, n = r[i - 2], s = t.k, a = t.n, o = r.slice(0, i - 2), u = T.size(o), l = e[1].dims[2] / 4, d = e[0].dataType, c = $e(t.k), p = $e(l), h = o.concat([n, a]), f = 128, y = a % 8 === 0 ? 8 : a % 4 === 0 ? 4 : 1, _ = f / y, g = Math.floor(32 / t.bits), m = _ * p * g, $ = m / c, w = m / t.blockSize, b = T.size(h) / y, v = [], x = [u, n, s / c], k = T.convertShape(e[1].dims).slice();
    k.splice(-1, 1, l / p), v.push(...P(x)), v.push(...P(k)), v.push(...P(e[2].dims)), e.length === 4 && v.push(...P(T.convertShape(e[3].dims)));
    let S = [u, n, a];
    v.push(...P(S));
    let z = (V) => {
      let q = x.length, H = E("a", e[0].dataType, q, c), K = E("b", 12, k.length, p), X = E("scales", e[2].dataType, e[2].dims.length), j = [H, K, X], C = e.length === 4 ? E("zero_points", 12, e[3].dims.length) : void 0;
      C && j.push(C);
      let ue = S.length, J = O("output", e[0].dataType, ue), Z = Ue(e[0].dataType), A = () => {
        switch (c) {
          case 1:
            return `
          let a_data0 = vec4<${Z}>(sub_a[word_offset], sub_a[word_offset + 1], sub_a[word_offset + 2], sub_a[word_offset + 3]);
          let a_data1 = vec4<${Z}>(sub_a[word_offset + 4], sub_a[word_offset + 5], sub_a[word_offset + 6], sub_a[word_offset + 7]);`;
          case 2:
            return `
          let a_data0 = vec4<${Z}>(sub_a[word_offset], sub_a[word_offset + 1]);
          let a_data1 = vec4<${Z}>(sub_a[word_offset + 2], sub_a[word_offset + 3]);`;
          case 4:
            return `
          let a_data0 = sub_a[word_offset];
          let a_data1 = sub_a[word_offset + 1];`;
          default:
            throw new Error(`${c}-component is not supported.`);
        }
      };
      return `
        var<workgroup> sub_a: array<${H.type.value}, ${$}>;
        var<workgroup> inter_results: array<array<${J.type.value}, ${_}>, ${y}>;
        ${V.declareVariables(...j, J)}
        ${V.mainStart([_, y, 1])}
          let output_indices = ${J.offsetToIndices(`workgroup_index * ${y}`)};
          let col = output_indices[2];
          let row = output_indices[1];
          let batch = output_indices[0];
          let n_blocks_per_col = uniforms.b_shape[1];
          let num_tiles =  (n_blocks_per_col - 1) / ${w} + 1;

          // Loop over shared dimension.
          for (var tile: u32 = 0; tile < num_tiles; tile += 1) {
            let a_col_start = tile * ${$};
            // load one tile A data into shared memory.
            for (var a_offset = local_idx; a_offset < ${$}; a_offset += ${f})
            {
              let a_col = a_col_start + a_offset;
              if (a_col < uniforms.a_shape[2])
              {
                sub_a[a_offset] = ${H.getByIndices(`${H.type.indices}(batch, row, a_col)`)};
              } else {
                sub_a[a_offset] = ${H.type.value}(0);
              }
            }
            workgroupBarrier();

            // each thread process one block
            let b_row = col + local_id.y;
            let block = tile * ${w} + local_id.x;
            ${C ? `
            let zero_point_values_per_byte: u32 = ${Math.floor(8 / t.bits)}u;
            let zero_point_bytes_per_col = (n_blocks_per_col + zero_point_values_per_byte - 1u) / zero_point_values_per_byte;
            let zero_point_byte_count = b_row * zero_point_bytes_per_col + (block / zero_point_values_per_byte);
            let zero_point_word_index = zero_point_byte_count >> 0x2u;
            let zero_point_byte_offset = zero_point_byte_count & 0x3u;
            let zero_point_sub_offset: u32 = block % zero_point_values_per_byte;
            let zero_point_bits_offset = (zero_point_byte_offset << 3) + (zero_point_sub_offset * ${t.bits}u);
            let zero_point_word = ${C.getByOffset("zero_point_word_index")} >> zero_point_bits_offset;
            let zero_point = ${Z}((zero_point_word) & ${t.bits === 2 ? "0x3u" : "0xFu"});` : `
            // The default zero point is ${Math.pow(2, t.bits - 1)} for unsigned ${t.bits}-bit quantization.
            let zero_point = ${Z}(${Math.pow(2, t.bits - 1).toFixed(1)});`}
            let scale = ${X.getByOffset("b_row * n_blocks_per_col + block")};
            let b_data = ${K.getByIndices(`${K.type.indices}(b_row, block, 0)`)};
            var word_offset = local_id.x * ${t.blockSize / c};
            for (var i: u32 = 0; i < ${p}; i++) {
              let b_value = ${p === 1 ? "b_data" : "b_data[i]"};
              ${(() => {
        let M = Math.floor(g / 8), R = "";
        for (let B = 0; B < M; B++) {
          let ze = B * t.bits * 4, dr = ze + t.bits;
          R += `
              ${A()}
              {${t.bits === 2 ? `
                let half_word = b_value >> ${B * 16}u;
                let byte_lo = half_word & 0xFFu;
                let byte_hi = (half_word >> 8u) & 0xFFu;
                let spread_word = (byte_lo & 0xFu) | ((byte_lo >> 4u) << 8u) | ((byte_hi & 0xFu) << 16u) | ((byte_hi >> 4u) << 24u);
                let b_value_lower = unpack4xU8(spread_word & 0x03030303u);
                let b_value_upper = unpack4xU8((spread_word >> 2u) & 0x03030303u);` : `
                let b_value_lower = unpack4xU8((b_value >> ${ze}u) & 0x0F0F0F0Fu);
                let b_value_upper = unpack4xU8((b_value >> ${dr}u) & 0x0F0F0F0Fu);`}
                let b_quantized_values = mat2x4<${Z}>(${Array.from({ length: 4 }, (et, qe) => `${Z}(b_value_lower[${qe}]), ${Z}(b_value_upper[${qe}])`).join(", ")});
                let b_dequantized_values = (b_quantized_values - mat2x4<${Z}>(${Array(8).fill("zero_point").join(",")})) * scale;
                inter_results[local_id.y][local_id.x] += ${Array.from({ length: 2 }, (et, qe) => `${`dot(a_data${qe}, b_dequantized_values[${qe}])`}`).join(" + ")};
              }
              word_offset += ${8 / c};`;
        }
        return R;
      })()}
            }
            workgroupBarrier();
          }

          if (local_idx < ${y}) {
            var output_value: ${J.type.value} = ${J.type.value}(0);
            for (var b = 0u; b < ${_}; b++) {
              output_value += inter_results[local_idx][b];
            }
            if (col + local_idx < uniforms.output_shape[2])
            {
              ${J.setByIndices(`${J.type.indices}(batch, row, col + local_idx)`, "output_value")}
            }
          }
        }`;
    };
    return { name: "BlockwiseMatMulNBits32", shaderCache: { hint: `${t.blockSize};${c};${p};${_};${y}`, inputDependencies: Array(e.length).fill("rank") }, getRunData: () => ({ outputs: [{ dims: h, dataType: d }], dispatchGroup: { x: b }, programUniforms: v }), getShaderSource: z };
  }, b0 = (e, t) => {
    Sh(e.inputs, t), t.blockSize === 32 && e.adapterInfo.isVendor("intel") && e.adapterInfo.isArchitecture("gen-12lp") ? e.compute(Ah(e.inputs, t)) : e.compute(Ih(e.inputs, t));
  }, v0 = (e) => se(e);
}), Ch, zh, Oh, Rh, Mh, Bh, Dh, Lh, x0, n$ = I(() => {
  "use strict";
  G(), Y(), Q(), Ch = (e) => {
    if (!e || e.length < 1) throw new Error("Too few inputs");
    if (e[0].dataType !== 1 && e[0].dataType !== 10) throw new Error("Input type must be float or float16.");
    if (e.length >= 2) {
      let t = e[0].dims.length * 2 === e[1].dims[0];
      if (e.length === 4 && (t = e[3].dims[0] * 2 === e[1].dims[0]), !t) throw new Error("The pads should be a 1D tensor of shape [2 * input_rank] or [2 * num_axes].");
    }
  }, zh = (e, t, r) => {
    let i = "";
    for (let n = t - 1; n >= 0; --n) i += `
            k = i32(${e.indicesGet("indices", n)}) - ${L("uniforms.pads", n, r)};
            if (k < 0) {
              break;
            }
            if (k >= i32(${L("uniforms.x_shape", n, t)})) {
              break;
            }
            offset += k * i32(${L("uniforms.x_strides", n, t)});
        `;
    return `
          value = ${e.type.value}(uniforms.constant_value);
          for (var i = 0; i < 1; i++) {
            var offset = 0;
            var k = 0;
            ${i}
            value = x[offset];
          }
      `;
  }, Oh = (e, t, r) => {
    let i = "";
    for (let n = t - 1; n >= 0; --n) i += `
                k = i32(${e.indicesGet("indices", n)}) - ${L("uniforms.pads", n, r)};
                if (k < 0) {
                  k = -k;
                }
                {
                  let _2n_1 = 2 * (i32(${L("uniforms.x_shape", n, t)}) - 1);
                  k = k % _2n_1;
                  if(k >= i32(${L("uniforms.x_shape", n, t)})) {
                    k = _2n_1 - k;
                  }
                }
                offset += k * i32(${L("uniforms.x_strides", n, t)});
            `;
    return `
              var offset = 0;
              var k = 0;
              ${i}
              value = x[offset];
          `;
  }, Rh = (e, t, r) => {
    let i = "";
    for (let n = t - 1; n >= 0; --n) i += `
                k = i32(${e.indicesGet("indices", n)}) - ${L("uniforms.pads", n, r)};
                if (k < 0) {
                  k = 0;
                }
                if (k >= i32(${L("uniforms.x_shape", n, t)})) {
                  k = i32(${L("uniforms.x_shape", n, t)}) - 1;
                }
                offset += k * i32(${L("uniforms.x_strides", n, t)});
            `;
    return `
              var offset = 0;
              var k = 0;
              ${i}
              value = x[offset];
          `;
  }, Mh = (e, t, r) => {
    let i = "";
    for (let n = t - 1; n >= 0; --n) i += `
                k = i32(${e.indicesGet("indices", n)}) - ${L("uniforms.pads", n, r)};
                if (k < 0)  {
                  k += i32(${L("uniforms.x_shape", n, t)}]);
                }
                if (k >= i32(${L("uniforms.x_shape", n, t)})) {
                  k -= i32(${L("uniforms.x_shape", n, t)});
                }
                offset += k * i32(${L("uniforms.x_strides", n, t)});
            `;
    return `
              var offset = 0;
              var k = 0;
              ${i}
              value = x[offset];
          `;
  }, Bh = (e, t, r) => {
    switch (r.mode) {
      case 0:
        return zh(e, t, r.pads.length);
      case 1:
        return Oh(e, t, r.pads.length);
      case 2:
        return Rh(e, t, r.pads.length);
      case 3:
        return Mh(e, t, r.pads.length);
      default:
        throw new Error("Invalid mode");
    }
  }, Dh = (e, t) => {
    let r = T.padShape(e[0].dims.slice(), t.pads), i = e[0].dims, n = T.size(r), s = [{ type: 12, data: n }, { type: 6, data: t.pads }], a = e.length >= 3 && e[2].data;
    t.mode === 0 && s.push({ type: a ? e[2].dataType : 1, data: t.value }), s.push(...P(e[0].dims, r));
    let o = ["rank"], u = (l) => {
      let d = O("output", e[0].dataType, r.length), c = E("x", e[0].dataType, i.length), p = c.type.value, h = Bh(d, i.length, t), f = [{ name: "output_size", type: "u32" }, { name: "pads", type: "i32", length: t.pads.length }];
      return t.mode === 0 && f.push({ name: "constant_value", type: a ? p : "f32" }), `
            ${l.registerUniforms(f).declareVariables(c, d)}
            ${l.mainStart()}
            ${l.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

            let indices = ${d.offsetToIndices("global_idx")};

            var value = ${p}(0);
            ${h}
            output[global_idx] = value;
        }`;
    };
    return { name: "Pad", shaderCache: { hint: `${t.mode}${a}`, inputDependencies: o }, getRunData: () => ({ outputs: [{ dims: r, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(T.size(r) / 64) }, programUniforms: s }), getShaderSource: u };
  }, Lh = (e, t) => {
    if (e.length > 1) {
      let r = e[1].getBigInt64Array(), i = e.length >= 3 && e[2].data ? e[2].dataType === 10 ? e[2].getUint16Array()[0] : e[2].getFloat32Array()[0] : 0, n = e[0].dims.length, s = new Int32Array(2 * n).fill(0);
      if (e.length >= 4) {
        let o = e[3].getBigInt64Array();
        for (let u = 0; u < o.length; u++) s[Number(o[u])] = Number(r[u]), s[Number(o[u]) + n] = Number(r[u + o.length]);
      } else r.forEach((o, u) => s[Number(u)] = Number(o));
      let a = [];
      return s.forEach((o) => a.push(o)), { mode: t.mode, value: i, pads: a };
    } else return t;
  }, x0 = (e, t) => {
    Ch(e.inputs);
    let r = Lh(e.inputs, t);
    e.compute(Dh(e.inputs, r), { inputs: [0] });
  };
}), Wi, Ka, Xa, Ya, Za, Ph, Uh, Qa, Ja, T0, k0, eo, E0, S0, to, I0, A0, C0, z0, s$ = I(() => {
  "use strict";
  $t(), G(), Y(), Q(), Wi = (e) => {
    if (he.webgpu.validateInputContent && (!e || e.length !== 1)) throw new Error("Pool ops requires 1 input.");
  }, Ka = (e, t, r) => {
    let i = t.format === "NHWC", n = e.dims.slice();
    i && n.splice(1, 0, n.pop());
    let s = Object.hasOwnProperty.call(t, "dilations"), a = t.kernelShape.slice(), o = t.strides.slice(), u = s ? t.dilations.slice() : [], l = t.pads.slice();
    ds.adjustPoolAttributes(r, n, a, o, u, l);
    let d = ds.computePoolOutputShape(r, n, o, u, a, l, t.autoPad, t.ceilMode), c = Object.assign({}, t);
    s ? Object.assign(c, { kernelShape: a, strides: o, pads: l, dilations: u, cacheKey: t.cacheKey }) : Object.assign(c, { kernelShape: a, strides: o, pads: l, cacheKey: t.cacheKey });
    let p = d.slice();
    return p.push(p.splice(1, 1)[0]), [c, i ? p : d];
  }, Xa = (e, t) => {
    let r = t.format === "NHWC", i = T.size(e), n = T.size(t.kernelShape), s = [{ type: 12, data: i }, { type: 12, data: n }], a = [{ name: "outputSize", type: "u32" }, { name: "kernelSize", type: "u32" }];
    if (t.kernelShape.length <= 2) {
      let o = t.kernelShape[t.kernelShape.length - 1], u = t.strides[t.strides.length - 1], l = t.pads[t.pads.length / 2 - 1], d = t.pads[t.pads.length - 1], c = !!(l + d);
      s.push({ type: 12, data: o }, { type: 12, data: u }, { type: 12, data: l }, { type: 12, data: d }), a.push({ name: "kw", type: "u32" }, { name: "sw", type: "u32" }, { name: "pwStart", type: "u32" }, { name: "pwEnd", type: "u32" });
      let p = !1;
      if (t.kernelShape.length === 2) {
        let h = t.kernelShape[t.kernelShape.length - 2], f = t.strides[t.strides.length - 2], y = t.pads[t.pads.length / 2 - 2], _ = t.pads[t.pads.length - 2];
        p = !!(y + _), s.push({ type: 12, data: h }, { type: 12, data: f }, { type: 12, data: y }, { type: 12, data: _ }), a.push({ name: "kh", type: "u32" }, { name: "sh", type: "u32" }, { name: "phStart", type: "u32" }, { name: "phEnd", type: "u32" });
      }
      return [s, a, !0, c, p];
    } else {
      if (r) throw new Error("Pooling with kernelShape.length > 2 is not supported for NHWC format.");
      let o = T.computeStrides(t.kernelShape);
      s.push({ type: 12, data: o }, { type: 12, data: t.pads }, { type: 12, data: t.strides }), a.push({ name: "kernelStrides", type: "u32", length: o.length }, { name: "pads", type: "u32", length: t.pads.length }, { name: "strides", type: "u32", length: t.strides.length });
      let u = t.pads.reduce((l, d) => l + d);
      return [s, a, !!u, !1, !1];
    }
  }, Ya = (e, t, r, i, n, s, a, o, u, l, d, c) => {
    let p = n.format === "NHWC", h = t.type.value, f = O("output", t.type.tensor, i);
    if (n.kernelShape.length <= 2) {
      let y = "", _ = "", g = "", m = r - (p ? 2 : 1);
      if (d ? y = `
                for (var i: u32 = 0u; i < uniforms.kw; i++) {
                  xIndices[${m}] = indices[${m}] * uniforms.sw - uniforms.pwStart + i;
                  if (xIndices[${m}] < 0 || xIndices[${m}]
                      >= uniforms.x_shape[${m}]) {
                    pad++;
                    continue;
                  }
                  let x_val = x[${t.indicesToOffset("xIndices")}];
                  ${s}
                }` : y = `
                for (var i: u32 = 0u; i < uniforms.kw; i++) {
                  xIndices[${m}] = indices[${m}] * uniforms.sw - uniforms.pwStart + i;
                  let x_val = x[${t.indicesToOffset("xIndices")}];
                  ${s}
                }`, n.kernelShape.length === 2) {
        let $ = r - (p ? 3 : 2);
        c ? _ = `
                for (var j: u32 = 0u; j < uniforms.kh; j++) {
                  xIndices[${$}] = indices[${$}] * uniforms.sh - uniforms.phStart + j;
                  if (xIndices[${$}] < 0 || xIndices[${$}] >= uniforms.x_shape[${$}]) {
                    pad += i32(uniforms.kw);
                    continue;
                  }
              ` : _ = `
                for (var j: u32 = 0u; j < uniforms.kh; j++) {
                  xIndices[${$}] = indices[${$}] * uniforms.sh - uniforms.phStart + j;
                `, g = `
              }
            `;
      }
      return `
            ${e.registerUniforms(u).declareVariables(t, f)}

            ${e.mainStart()}
              ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

              let indices = ${f.offsetToIndices("global_idx")};
              var xIndices = ${f.offsetToIndices("global_idx")};

              var value = ${h}(${o});
              var pad = 0;
              ${_}
              ${y}
              ${g}
              ${a}

              output[global_idx] = value;
            }`;
    } else {
      if (p) throw new Error("Pooling with kernelShape.length > 2 is not supported for NHWC format.");
      let y = n.kernelShape.length, _ = n.pads.length, g = "";
      return l ? g = `
                if (xIndices[j] >= uniforms.x_shape[j]) {
                  pad++;
                  isPad = true;
                  break;
                }
              }
              if (!isPad) {
                let x_val = x[${t.indicesToOffset("xIndices")}];
                ${s}
              }` : g = `
              }
              let x_val = x[${t.indicesToOffset("xIndices")}];
              ${s}
            `, `
            ${e.registerUniforms(u).declareVariables(t, f)}

            ${e.mainStart()}
              ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
              let indices = ${f.offsetToIndices("global_idx")};
              var xIndices = ${f.offsetToIndices("global_idx")};

              var offsets: array<u32, ${y}>;

              var value = ${h}(${o});
              var pad = 0;
              var isPad = false;

              for (var i: u32 = 0u; i < uniforms.kernelSize; i++) {
                var offset = i;
                for (var j = 0u; j < ${y - 1}u; j++) {
                  offsets[j] = offset / ${L("uniforms.kernelStrides", "j", y)};
                  offset -= offsets[j] * ${L("uniforms.kernelStrides", "j", y)};
                }
                offsets[${y - 1}] = offset;

                isPad = false;
                for (var j = ${r - y}u; j < ${r}u; j++) {
                  xIndices[j] = indices[j] * ${L("uniforms.strides", `j - ${r - y}u`, y)}
                    + offsets[j - ${r - y}u] - ${L("uniforms.pads", "j - 2u", _)};
                  ${g}
              }
              ${a}

              output[global_idx] = value;
            }`;
    }
  }, Za = (e) => `${e.format};${e.ceilMode};${e.autoPad};${e.kernelShape.length}`, Ph = (e) => `${Za(e)};${e.countIncludePad}`, Uh = (e) => `${Za(e)};${e.storageOrder};${e.dilations}`, Qa = (e) => ({ format: e.format, autoPad: ["NOTSET", "VALID", "SAME_UPPER", "SAME_LOWER"][e.auto_pad], ceilMode: e.ceil_mode, kernelShape: e.kernel_shape, strides: e.strides, pads: e.pads }), Ja = (e, t, r, i) => {
    let [n, s] = Ka(t, i, r), a = E("x", t.dataType, t.dims.length), o = a.type.value, u = "value += x_val;", l = "";
    n.countIncludePad ? l += `value /= ${o}(uniforms.kernelSize);` : l += `value /= ${o}(i32(uniforms.kernelSize) - pad);`;
    let [d, c, p, h, f] = Xa(s, n);
    d.push(...P(t.dims, s));
    let y = ["rank"];
    return { name: e, shaderCache: { hint: `${i.cacheKey};${p};${h};${f}`, inputDependencies: y }, getRunData: () => ({ outputs: [{ dims: s, dataType: t.dataType }], dispatchGroup: { x: Math.ceil(T.size(s) / 64) }, programUniforms: d }), getShaderSource: (_) => Ya(_, a, t.dims.length, s.length, n, u, l, 0, c, p, h, f) };
  }, T0 = (e) => {
    let t = e.count_include_pad !== 0, r = Qa(e);
    if (r.ceilMode !== 0) throw new Error("ceil_mode output-shape is computed, but ceil_mode kernel execution (padding/divisor) is not yet implemented in the WebGPU AveragePool kernel");
    let i = { countIncludePad: t, ...r, cacheKey: "" };
    return { ...i, cacheKey: Ph(i) };
  }, k0 = (e, t) => {
    Wi(e.inputs), e.compute(Ja("AveragePool", e.inputs[0], !1, t));
  }, eo = { autoPad: "", ceilMode: 0, countIncludePad: !1, kernelShape: [], strides: [], pads: [], storageOrder: 0, dilations: [] }, E0 = (e) => {
    let t = e.format;
    return { format: t, ...eo, cacheKey: t };
  }, S0 = (e, t) => {
    Wi(e.inputs), e.compute(Ja("GlobalAveragePool", e.inputs[0], !0, t));
  }, to = (e, t, r, i) => {
    let [n, s] = Ka(t, i, r), a = `
      value = max(x_val, value);
    `, o = "", u = E("x", t.dataType, t.dims.length), l = ["rank"], [d, c, p, h, f] = Xa(s, n);
    return d.push(...P(t.dims, s)), { name: e, shaderCache: { hint: `${i.cacheKey};${p};${h};${f}`, inputDependencies: l }, getRunData: () => ({ outputs: [{ dims: s, dataType: t.dataType }], dispatchGroup: { x: Math.ceil(T.size(s) / 64) }, programUniforms: d }), getShaderSource: (y) => Ya(y, u, t.dims.length, s.length, n, a, o, t.dataType === 10 ? -65504 : -1e5, c, p, h, f) };
  }, I0 = (e, t) => {
    Wi(e.inputs), e.compute(to("MaxPool", e.inputs[0], !1, t));
  }, A0 = (e) => {
    let t = e.storage_order, r = e.dilations, i = Qa(e);
    if (t !== 0) throw new Error("column major storage order is not yet supported for MaxPool");
    if (i.ceilMode !== 0) throw new Error("ceil_mode output-shape is computed, but ceil_mode kernel execution (padding) is not yet implemented in the WebGPU MaxPool kernel");
    let n = { storageOrder: t, dilations: r, ...i, cacheKey: "" };
    return { ...n, cacheKey: Uh(n) };
  }, C0 = (e) => {
    let t = e.format;
    return { format: t, ...eo, cacheKey: t };
  }, z0 = (e, t) => {
    Wi(e.inputs), e.compute(to("GlobalMaxPool", e.inputs[0], !0, t));
  };
}), Nh, Fh, O0, R0, a$ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), Nh = (e, t) => {
    if (e.length < 2 || e.length > 3) throw new Error("DequantizeLinear requires 2 or 3 inputs.");
    if (e.length === 3 && e[1].dims === e[2].dims) throw new Error("x-scale and x-zero-point must have the same shape.");
    if (e.length === 3 && e[0].dataType !== e[2].dataType) throw new Error("x and x-zero-point must have the same data type.");
    if (e[1].dims.length !== 0 && e[1].dims.length !== 1 && e[1].dims.length !== e[0].dims.length) throw new Error("scale input must be a scalar, a 1D tensor, or have the same rank as the input tensor.");
    if (e.length > 2) {
      if (e[0].dataType !== e[2].dataType) throw new Error("x and x-zero-point must have the same data type.");
      if (e[1].dims.length !== e[2].dims.length) throw new Error("scale and zero-point inputs must have the same rank.");
      if (!e[1].dims.map((r, i) => r === e[2].dims[i]).reduce((r, i) => r && i, !0)) throw new Error("scale and zero-point inputs must have the same shape.");
    }
    if (t.blockSize > 0) {
      if (e[1].dims.length === 0 || e[1].dims.length === 1 && e[1].dims[0] === 1) throw new Error("blockSize must be set only for block quantization.");
      if (!e[1].dims.map((n, s) => s === t.axis || n === e[0].dims[s]).reduce((n, s) => n && s, !0)) throw new Error("For block qunatization, scale input shape to match the input shape except for the axis");
      if (e[1].dims.length !== e[0].dims.length) throw new Error("For block qunatization the scale input rank must be the same as the x rank.");
      let r = e[0].dims[t.axis], i = e[1].dims[t.axis];
      if (t.blockSize < Math.ceil(r / i) || t.blockSize > Math.ceil(r / (i - 1) - 1)) throw new Error("blockSize must be with in the range [ceil(dI / Si), ceil(dI / (Si - 1) - 1)].");
    }
  }, Fh = (e, t) => {
    let r = T.normalizeAxis(t.axis, e[0].dims.length), i = e[0].dataType, n = i === 3, s = e[0].dims, a = e[1].dataType, o = T.size(s), u = i === 3 || i === 2, l = u ? [Math.ceil(T.size(e[0].dims) / 4)] : e[0].dims, d = e[1].dims, c = e.length > 2 ? e[2] : void 0, p = c ? u ? [Math.ceil(T.size(c.dims) / 4)] : c.dims : void 0, h = d.length === 0 || d.length === 1 && d[0] === 1, f = h === !1 && d.length === 1, y = $e(o), _ = h && (!u || y === 4), g = _ ? y : 1, m = _ && !u ? y : 1, $ = E("input", u ? 12 : i, l.length, m), w = E("scale", a, d.length), b = c ? E("zero_point", u ? 12 : i, p.length) : void 0, v = O("output", a, s.length, g), x = [$, w];
    b && x.push(b);
    let k = [l, d];
    c && k.push(p);
    let S = [{ type: 12, data: o / g }, { type: 12, data: r }, { type: 12, data: t.blockSize }, ...P(...k, s)], z = (V) => {
      let q = [{ name: "output_size", type: "u32" }, { name: "axis", type: "u32" }, { name: "block_size", type: "u32" }];
      return `
      ${V.registerUniforms(q).declareVariables(...x, v)}
      ${V.mainStart()}
          ${V.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          let output_indices = ${v.offsetToIndices("global_idx")};

          // Set input x
          ${u ? `
            let input = ${$.getByOffset("global_idx / 4")};
            let x_vec = ${n ? "unpack4xI8(input)" : "unpack4xU8(input)"};
            let x_value = ${g === 1 ? "x_vec[global_idx % 4]" : "x_vec"};` : `let x_value = ${$.getByOffset("global_idx")};`};

          // Set scale input
          ${h ? `let scale_value= ${w.getByOffset("0")}` : f ? `
            let scale_index = ${v.indicesGet("output_indices", "uniforms.axis")};
            let scale_value= ${w.getByOffset("scale_index")};` : `
            var scale_indices: ${w.type.indices} = output_indices;
            let index = ${w.indicesGet("scale_indices", "uniforms.axis")} / uniforms.block_size;
            ${w.indicesSet("scale_indices", "uniforms.axis", "index")};
            let scale_value= ${w.getByIndices("scale_indices")};`};

          // Set zero-point input
          ${b ? h ? u ? `
                let zero_point_input = ${b.getByOffset("0")};
                let zero_point_vec =  ${n ? "unpack4xI8(zero_point_input)" : "unpack4xU8(zero_point_input)"};
                let zero_point_value= zero_point_vec[0]` : `let zero_point_value = ${b.getByOffset("0")}` : f ? u ? `
                let zero_point_index = ${v.indicesGet("output_indices", "uniforms.axis")};
                let zero_point_input = ${b.getByOffset("zero_point_index / 4")};
                let zero_point_vec =  ${n ? "unpack4xI8(zero_point_input)" : "unpack4xU8(zero_point_input)"};
                let zero_point_value = zero_point_vec[zero_point_index % 4]` : `
                let zero_point_index = ${v.indicesGet("output_indices", "uniforms.axis")};
                let zero_point_value = ${b.getByOffset("zero_point_index")};` : u ? `
                let zero_point_offset = ${w.indicesToOffset("scale_indices")};
                let zero_point_input = ${b.getByOffset("zero_point_offset / 4")};
                let zero_point_vec = ${n ? "unpack4xI8(zero_point_input)" : "unpack4xU8(zero_point_input)"};
                let zero_point_value = zero_point_vec[zero_point_offset % 4];` : `let zero_point_value = ${b.getByIndices("scale_indices")};` : `let zero_point_value = ${u ? n ? "i32" : "u32" : $.type.value}(0);`};
      // Compute and write output
      ${v.setByOffset("global_idx", `${v.type.value}(x_value - zero_point_value) * scale_value`)};
      }`;
    };
    return { name: "DequantizeLinear", shaderCache: { hint: t.cacheKey, inputDependencies: b ? ["rank", "rank", "rank"] : ["rank", "rank"] }, getShaderSource: z, getRunData: () => ({ outputs: [{ dims: s, dataType: a }], dispatchGroup: { x: Math.ceil(o / g / 64), y: 1, z: 1 }, programUniforms: S }) };
  }, O0 = (e, t) => {
    Nh(e.inputs, t), e.compute(Fh(e.inputs, t));
  }, R0 = (e) => se({ axis: e.axis, blockSize: e.blockSize });
}), Gh, Vh, M0, o$ = I(() => {
  "use strict";
  $t(), G(), Q(), Gh = (e, t, r) => {
    let i = e === t, n = e < t && r < 0, s = e > t && r > 0;
    if (i || n || s) throw new Error("Range these inputs' contents are invalid.");
  }, Vh = (e, t, r, i) => {
    let n = Math.abs(Math.ceil((t - e) / r)), s = [n], a = n, o = [{ type: 12, data: a }, { type: i, data: e }, { type: i, data: r }, ...P(s)], u = (l) => {
      let d = O("output", i, s.length), c = d.type.value, p = [{ name: "outputSize", type: "u32" }, { name: "start", type: c }, { name: "delta", type: c }];
      return `
        ${l.registerUniforms(p).declareVariables(d)}
        ${l.mainStart()}
        ${l.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
        output[global_idx] = uniforms.start + ${c}(global_idx) * uniforms.delta;
      }`;
    };
    return { name: "Range", shaderCache: { hint: `${i}` }, getShaderSource: u, getRunData: () => ({ outputs: [{ dims: s, dataType: i }], dispatchGroup: { x: Math.ceil(a / 64) }, programUniforms: o }) };
  }, M0 = (e) => {
    let t = 0, r = 0, i = 0;
    e.inputs[0].dataType === 6 ? (t = e.inputs[0].getInt32Array()[0], r = e.inputs[1].getInt32Array()[0], i = e.inputs[2].getInt32Array()[0]) : e.inputs[0].dataType === 1 && (t = e.inputs[0].getFloat32Array()[0], r = e.inputs[1].getFloat32Array()[0], i = e.inputs[2].getFloat32Array()[0]), he.webgpu.validateInputContent && Gh(t, r, i), e.compute(Vh(t, r, i, e.inputs[0].dataType), { inputs: [] });
  };
}), qh, Wh, B0, D0, u$ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), qh = (e, t, r, i) => {
    if (e !== "none" && i !== "i32" && i !== "u32" && i !== "f32") throw new Error(`Input ${i} is not supported with reduction ${e}.`);
    let n = `{
                var oldValue = 0;
                loop {
                  let newValueF32 =`, s = `;
                  let newValue = bitcast<i32>(newValueF32);
                  let res = atomicCompareExchangeWeak(&${t}, oldValue, newValue);
                  if res.exchanged {
                    break;
                  }
                  oldValue = res.old_value;
                }
              }`;
    switch (e) {
      case "none":
        return `${t}=${r};`;
      case "add":
        return i === "i32" || i === "u32" ? `atomicAdd(&${t}, bitcast<${i}>(${r}));` : `
              ${n}bitcast<${i}>(oldValue) + (${r})${s}`;
      case "max":
        return i === "i32" || i === "u32" ? `atomicMax(&${t}, bitcast<${i}>(${r}));` : `
                ${n}max(bitcast<f32>(oldValue), (${r}))${s}`;
      case "min":
        return i === "i32" || i === "u32" ? `atomicMin(&${t}, bitcast<${i}>(${r}));` : `${n}min(bitcast<${i}>(oldValue), (${r}))${s}`;
      case "mul":
        return `${n}(bitcast<${i}>(oldValue) * (${r}))${s}`;
      default:
        throw new Error(`Reduction ${e} is not supported.`);
    }
  }, Wh = (e, t) => {
    let r = e[0].dims, i = e[1].dims, n = r, s = 1, a = Math.ceil(T.sizeToDimension(i, i.length - 1) / s), o = i[i.length - 1], u = T.sizeFromDimension(r, o), l = [{ type: 12, data: a }, { type: 12, data: o }, { type: 12, data: u }, ...P(e[1].dims, e[2].dims, n)], d = (c) => {
      let p = E("indices", e[1].dataType, e[1].dims.length), h = E("updates", e[2].dataType, e[2].dims.length, s), f = t.reduction !== "none" && t.reduction !== "" ? o2("output", e[0].dataType, n.length) : O("output", e[0].dataType, n.length, s);
      return `
      ${c.registerUniform("output_size", "u32").registerUniform("last_index_dimension", "u32").registerUniform("num_updates_elements", "u32").declareVariables(p, h, f)}
      ${c.mainStart()}
        ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
  var data_offset = 0u;
  let indices_start = uniforms.last_index_dimension * global_idx;
  let indices_end = indices_start + uniforms.last_index_dimension;
  for (var i = indices_start; i < indices_end; i++) {
    var index = i32(indices[i].x);
    ${e[0].dims.length === 1 ? `
    let element_count_dim = uniforms.output_strides;
    let dim_value = uniforms.output_shape;` : `
    let element_count_dim = uniforms.output_strides[i - indices_start];
    let dim_value = uniforms.output_shape[i - indices_start];`}
    if (index >= 0) {
      if (index >= i32(dim_value)) {
        index = i32(dim_value - 1);
      }
    } else {
      if (index < -i32(dim_value)) {
        index = 0;
      } else {
        index += i32(dim_value);
      }
    }
    data_offset += u32((u32(index) * element_count_dim));
  }

  for (var i = 0u; i < uniforms.num_updates_elements; i++) {
    let value = updates[uniforms.num_updates_elements * global_idx + i];
    ${qh(t.reduction, "output[data_offset + i]", "value", f.type.value)}
  }

      }`;
    };
    return { name: "ScatterND", shaderCache: { hint: `${t.cacheKey}_${t.reduction}`, inputDependencies: ["rank", "rank"] }, getRunData: () => ({ outputs: [{ dims: n, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(a / 64) }, programUniforms: l }), getShaderSource: d };
  }, B0 = (e) => se({ reduction: e.reduction }), D0 = (e, t) => {
    e.compute(Wh(e.inputs, t), { inputs: [e.inputs[1], e.inputs[2]], outputs: [] });
  };
}), jh, Hh, Kh, ro, Xh, Yh, Zh, Qh, Jh, ef, tf, rf, io, nf, sf, af, of, uf, L0, P0, l$ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), jh = (e, t) => {
    if (e.every((r) => r > 0 || (() => {
      throw new Error("Resize requires scales input values to be positive");
    })), e.length > 0) {
      if (t.mode === "linear") {
        if (!(e.length === 2 || e.length === 3 || e.length === 4 && e[0] === 1 && e[1] === 1 || e.length === 4 && e[0] === 1 && e[3] === 1 || e.length === 5 && e[0] === 1 && e[1] === 1)) throw new Error(`For linear mode, Resize requires scales to be 2D, 3D, 4D with either two outermost or one innermost and
            one outermost scale values equal to 1, or 5D with two outermost scale values equal to 1`);
      } else if (t.mode === "cubic" && !(e.length === 2 || e.length === 4 && e[0] === 1 && e[1] === 1 || e.length === 4 && e[0] === 1 && e[3] === 1)) throw new Error("Resize requires scales input size to be 2 or 4 for cubic mode");
    }
  }, Hh = (e, t, r) => {
    t.every((n) => n >= 0 && n < r || (() => {
      throw new Error("Resize requires axes input values to be positive and less than rank");
    }));
    let i = new Array(r).fill(1);
    return t.forEach((n, s) => i[n] = e[s]), i;
  }, Kh = (e, t, r, i, n, s) => {
    let [a, o, u] = r > 10 ? [1, 2, 3] : [-1, e.length > 1 ? 1 : -1, -1], l = e[0].dims.length;
    if (a > 0 && e.length > a && e[a].dims.length > 0) e[a].getFloat32Array().forEach((d) => s.push(d));
    else if (t.coordinateTransformMode === "tf_crop_and_resize") throw new Error("Resize requires RoI input to be specified when coordinateTransformMode is tfCropAndResize");
    if (o > 0 && e.length > o && e[o].dims.length === 1 && e[o].dims[0] > 0) {
      if (e[o].getFloat32Array().forEach((d) => i.push(d)), i.length !== 0 && i.length !== l && r >= 18 && i.length !== t.axes.length) throw new Error("Resize requires scales input size to be same as input rank or axes size for opset 18 and up");
      jh(i, t), t.axes.length > 0 && Hh(i, t.axes, l).forEach((d, c) => i[c] = d);
    }
    if (u > 0 && e.length > u && e[u].dims.length === 1 && e[u].dims[0] > 0 && (e[u].getBigInt64Array().forEach((d) => n.push(Number(d))), n.length !== 0 && n.length !== l && r >= 18 && n.length !== t.axes.length)) throw new Error("Resize requires sizes input size to be same as input rank or axes size for opset 18 and up");
    if (t.axes.length > 0) {
      if (i.length !== 0 && i.length !== t.axes.length) throw new Error('Resize requires "scales" input size to be of axes rank when axes attributes is specified');
      if (n.length !== 0 && n.length !== t.axes.length) throw new Error('Resize requires "sizes" input size to be of rank axes rank when axes attributes is specified');
    }
    if (typeof i < "u" && typeof n < "u" && i.length > 0 && n.length > l) throw new Error("Resize requires only of scales or sizes to be specified");
  }, ro = (e, t, r, i) => `
  // The whole part and the fractional part are calculated separately due to inaccuracy of floating
  // point division. As an example, f32(21) / f32(7) may evaluate to 2.99... instead of 3, causing an
  // offset-by-one error later in floor().
  let big = (${e}) * (${t});
  let whole = ${i}(big / (${r}));
  let fract = ${i}(big % (${r})) / ${i}(${r});
  return whole + fract;
`, Xh = (e, t) => `fn getOriginalCoordinateFromResizedCoordinate(xResized: u32, xScale: f32, lengthResized: u32,
     lengthOriginal: u32, roiStart: f32, roiEnd: f32) -> ${t} { ` + (() => {
    switch (e) {
      case "asymmetric":
        return `
          if (xScale < 1.0 || floor(xScale) != xScale) {
            return ${t}(xResized) / ${t}(xScale);
          } else {
            ${ro("xResized", "lengthOriginal", "lengthResized", t)}
          }
        `;
      case "pytorch_half_pixel":
        return `if (lengthResized > 1) {
                    return (${t}(xResized) + 0.5) / ${t}(xScale) - 0.5;
                  } else {
                    return 0.0;
                  }`;
      case "tf_half_pixel_for_nn":
        return `return (${t}(xResized) + 0.5) / ${t}(xScale);`;
      case "align_corners":
        return `if (lengthResized == 1) {
                    return 0.0;
                  } else {
                    ${ro("xResized", "lengthOriginal - 1", "lengthResized - 1", t)}
                  }`;
      case "tf_crop_and_resize":
        return `if (lengthResized > 1) {
                    return ${t}(roiStart) * ${t}(lengthOriginal - 1) +
                        (${t}(xResized) * ${t}(roiEnd - roiStart) * ${t}(lengthOriginal - 1)) /
                        ${t}(lengthResized - 1);
                  } else {
                    return 0.5 * ${t}(roiStart + roiEnd) * ${t}(lengthOriginal - 1);
                  }`;
      case "half_pixel_symmetric":
        return `const outputWidth = ${t}xScale * ${t}(lengthResized);
                  const adjustment = ${t}(lengthResized) / outputWidth;
                  const center = ${t}(lengthOriginal) / 2;
                  const offset = center * (1 - adjustment);
                  return offset + ((${t}(xResized) + 0.5) / ${t}(xScale)) - 0.5;`;
      case "half_pixel":
        return `return ((${t}(xResized) + 0.5) / ${t}(xScale)) - 0.5;`;
      default:
        throw new Error(`Coordinate transform mode ${e} is not supported`);
    }
  })() + "}", Yh = (e, t, r) => `fn getNearestPixelFromOriginal(xOriginal: ${r}, isDownSample: bool) -> ${r} {` + (() => {
    switch (e) {
      case "round_prefer_ceil":
        return "if (fract(xOriginal) == 0.5) {             return ceil(xOriginal);           } else {             return round(xOriginal);           }";
      case "floor":
        return "return floor(xOriginal);";
      case "ceil":
        return "return ceil(xOriginal);";
      case "round_prefer_floor":
        return "if (fract(xOriginal) == 0.5) {                     return floor(xOriginal);                   } else {                     return round(xOriginal);                   }";
      default:
        if (t < 11) return "if (isDownSample)                     {                       return ceil(xOriginal);                     } else {                       return xOriginal;                     }";
        throw new Error(`Nearest mode ${e} is not supported`);
    }
  })() + "}", Zh = (e, t, r) => {
    let i = new Array(r).fill(0).concat(new Array(r).fill(1)), n = e.length === 0 ? i : e.slice();
    return t.length > 0 ? (t.forEach((s, a) => {
      i[s] = n[a], i[a + r] = n[t.length + a];
    }), i) : n;
  }, Qh = (e, t, r, i) => {
    let n = [];
    if (r.length > 0) if (i.length > 0) {
      if (e.forEach((s) => n.push(s)), Math.max(...i) > e.length) throw new Error("axes is out of bound");
      i.forEach((s, a) => n[s] = r[a]);
    } else r.forEach((s) => n.push(s));
    else {
      if (t.length === 0) throw new Error("Resize requires either scales or sizes.");
      n = e.map((s, a) => Math.round(s * t[a]));
    }
    return n;
  }, Jh = (e, t, r) => {
    let i = (() => {
      switch (r.keepAspectRatioPolicy) {
        case "not_larger":
          return r.axes.length > 0 ? Math.min(...r.axes.map((s) => t[s]), Number.MAX_VALUE) : Math.min(...t, Number.MAX_VALUE);
        case "not_smaller":
          return r.axes.length > 0 ? Math.max(...r.axes.map((s) => t[s]), Number.MIN_VALUE) : Math.max(...t, Number.MIN_VALUE);
        default:
          throw new Error(`Keep aspect ratio policy ${r.keepAspectRatioPolicy} is not supported`);
      }
    })();
    t.fill(1, 0, t.length);
    let n = e.slice();
    return r.axes.length > 0 ? (r.axes.forEach((s) => t[s] = i), r.axes.forEach((s) => n[s] = Math.round(e[s] * t[s]))) : (t.fill(i, 0, t.length), n.forEach((s, a) => n[a] = Math.round(s * t[a]))), n;
  }, ef = (e, t, r, i, n) => `
    fn calculateOriginalIndicesFromOutputIndices(output_indices: ${e.type.indices}) -> array<${e.type.value}, ${r.length}> {
      var original_indices: array<${e.type.value}, ${r.length}>;
      for (var i:u32 = 0; i < ${r.length}; i++) {
        var output_index = ${e.indicesGet("output_indices", "i")};
        var scale = ${L("uniforms.scales", "i", i)};
        var roi_low = ${L("uniforms.roi", "i", n)};
        var roi_hi = ${L("uniforms.roi", `i + ${t.length}`, n)};
        if (scale == 1.0) {
          original_indices[i] = ${e.type.value}(output_index);
        } else {
          var input_shape_i = ${L("uniforms.input_shape", "i", t.length)};
          var output_shape_i = ${L("uniforms.output_shape", "i", r.length)};
          original_indices[i] = getOriginalCoordinateFromResizedCoordinate(output_index, scale, output_shape_i,
                                                                           input_shape_i, roi_low, roi_hi);
        }
      }
      return original_indices;
    }`, tf = (e, t, r, i, n, s, a) => `
    fn calculateInputIndicesFromOutputIndices(output_indices: ${t.type.indices}) -> ${e.type.indices} {
      var input_indices: ${e.type.indices};
      for (var i:u32 = 0; i < ${i.length}; i++) {
        var output_index = ${t.indicesGet("output_indices", "i")};
        var input_index: u32;
        var scale = ${L("uniforms.scales", "i", n)};
        if (scale == 1.0) {
          input_index = output_index;
        } else {
          var roi_low = ${L("uniforms.roi", "i", s)};
          var roi_hi = ${L("uniforms.roi", `i + ${r.length}`, s)};
          var input_shape_i = ${L("uniforms.input_shape", "i", r.length)};
          var output_shape_i = ${L("uniforms.output_shape", "i", i.length)};
          var original_idx = getOriginalCoordinateFromResizedCoordinate(output_index, scale, output_shape_i,
                                                                        input_shape_i, roi_low, roi_hi);
          if (!${a} || (original_idx >= 0 && original_idx < ${t.type.value}(input_shape_i))) {
            if (original_idx < 0) {
              input_index = 0;
            } else if (original_idx > ${t.type.value}(input_shape_i - 1)) {
              input_index = input_shape_i - 1;
            } else {
              input_index = u32(getNearestPixelFromOriginal(original_idx, scale < 1));
            }
          } else {
            input_index = u32(original_idx);
          }
        }
        ${e.indicesSet("input_indices", "i", "input_index")}
      }
      return input_indices;
    }`, rf = (e, t) => `
    fn checkInputIndices(input_indices: ${e.type.indices}) -> bool {
      for (var i:u32 = 0; i < ${t.length}; i++) {
        var input_index = ${e.indicesGet("input_indices", "i")};
        if (input_index < 0 || input_index >= ${L("uniforms.input_shape", "i", t.length)}) {
          return false;
        }
      }
      return true;
    }`, io = (e, t, r, i) => e.rank > i ? `
    ${e.indicesSet("input_indices", t, "channel")};
    ${e.indicesSet("input_indices", r, "batch")};
` : "", nf = (e, t, r, i, n) => {
    let [s, a, o, u] = r.length === 2 ? [-1, 0, 1, -1] : [0, 2, 3, 1], l = e.type.value;
    return `
    fn getInputValue(batch: u32, channel: u32, row: u32, col: u32) -> ${l} {
      var input_indices: ${e.type.indices};
      ${e.indicesSet("input_indices", a, `max(0, min(row, ${r[a]} - 1))`)};
      ${e.indicesSet("input_indices", o, `max(0, min(col, ${r[o]} - 1))`)};
      ${io(e, u, s, 2)}
      return ${e.getByIndices("input_indices")};
    }

    fn bilinearInterpolation(output_indices: ${t.type.indices}) -> ${l} {
      var originalIndices = calculateOriginalIndicesFromOutputIndices(output_indices);
      var row:${l} = originalIndices[${a}];
      var col:${l} = originalIndices[${o}];
      ${i ? `if (row < 0 || row > (${r[a]} - 1) || col < 0 || col > (${r[o]} - 1)) {
        return ${n};
      }` : ""};
      row = max(0, min(row, ${r[a]} - 1));
      col = max(0, min(col, ${r[o]} - 1));
      var row1: u32 = u32(row);
      var col1: u32 = u32(col);
      var row2: u32 = u32(row + 1);
      var col2: u32 = u32(col + 1);
      var channel: u32 = ${r.length > 2 ? `u32(originalIndices[${u}])` : "0"};
      var batch: u32 =  ${r.length > 2 ? `u32(originalIndices[${s}])` : "0"};
      var x11: ${l} = getInputValue(batch, channel, row1, col1);
      var x12: ${l} = getInputValue(batch, channel, row1, col2);
      var x21: ${l} = getInputValue(batch, channel, row2, col1);
      var x22: ${l} = getInputValue(batch, channel, row2, col2);
      var dx1: ${l} = abs(row - ${l}(row1));
      var dx2: ${l} = abs(${l}(row2) - row);
      var dy1: ${l} = abs(col - ${l}(col1));
      var dy2: ${l} = abs(${l}(col2) - col);
      if (row1 == row2) {
        dx1 = 0.5;
        dx2 = 0.5;
      }
      if (col1 == col2) {
        dy1 = 0.5;
        dy2 = 0.5;
      }
      return (x11 * dx2 * dy2 + x12 * dx2 * dy1 + x21 * dx1 * dy2 + x22 * dx1 * dy1);
    }`;
  }, sf = (e, t, r, i, n, s, a, o, u, l) => {
    let d = r.length === 2, c = !0, [p, h] = d ? [0, 1] : c ? [2, 3] : [1, 2], f = e.type.value, y = (_) => {
      let g = _ === p ? "row" : "col";
      return `
      fn ${g}CubicInterpolation(input_indices: ${e.type.indices}, output_indices: ${t.type.indices}) -> ${f} {
        var output_index = ${t.indicesGet("output_indices", _)};
        var originalIdx: ${f} = getOriginalCoordinateFromResizedCoordinate(output_index, ${n[_]},
        ${i[_]}, ${r[_]}, ${s[_]}, ${s[_]} + ${r.length});
        var fractOriginalIdx: ${f} = originalIdx - floor(originalIdx);
        var coefs = getCubicInterpolationCoefs(fractOriginalIdx);

        if (${o} && (originalIdx < 0 || originalIdx > (${r[_]} - 1))) {
          return ${u};
        }
        var data: array<${f}, 4> = array<${f}, 4>(0.0, 0.0, 0.0, 0.0);
        for (var i: i32 = -1; i < 3; i++) {
          var ${g}: ${f} = originalIdx + ${f}(i);
          if (${g} < 0 || ${g} >= ${r[_]}) {
            ${l ? `coefs[i + 1] = 0.0;
                        continue;` : o ? `return ${u};` : `${g} = max(0, min(${g}, ${r[_]} - 1));`};
          }
        var input_indices_copy: ${e.type.indices} = input_indices;
          ${e.indicesSet("input_indices_copy", _, `u32(${g})`)};
          data[i + 1] = ${_ === p ? e.getByIndices("input_indices_copy") : "rowCubicInterpolation(input_indices_copy, output_indices)"};
        }
        return cubicInterpolation1D(data, coefs);
      }`;
    };
    return `
    ${y(p)};
    ${y(h)};
  fn getCubicInterpolationCoefs(s: ${f}) -> array<${f}, 4> {
    var absS = abs(s);
    var coeffs: array<${f}, 4> = array<${f}, 4>(0.0, 0.0, 0.0, 0.0);
    var oneMinusAbsS: ${f} = 1.0 - absS;
    var twoMinusAbsS: ${f} = 2.0 - absS;
    var onePlusAbsS: ${f} = 1.0 + absS;
    coeffs[0] = ((${a} * onePlusAbsS - 5 * ${a}) * onePlusAbsS + 8 * ${a}) * onePlusAbsS - 4 * ${a};
    coeffs[1] = ((${a} + 2) * absS - (${a} + 3)) * absS * absS + 1;
    coeffs[2] = ((${a} + 2) * oneMinusAbsS - (${a} + 3)) * oneMinusAbsS * oneMinusAbsS + 1;
    coeffs[3] = ((${a} * twoMinusAbsS - 5 * ${a}) * twoMinusAbsS + 8 * ${a}) * twoMinusAbsS - 4 * ${a};
    return coeffs;
  }

  fn cubicInterpolation1D(x: array<${f}, 4>, coefs: array<${f}, 4>) -> ${f} {
    var coefsSum: ${f} = coefs[0] + coefs[1] + coefs[2] + coefs[3];
    return (x[0] * coefs[0] + x[1] * coefs[1]+ x[2] * coefs[2]+ x[3] * coefs[3]) / coefsSum;
  }

  fn bicubicInterpolation(output_indices: ${t.type.indices}) -> ${f} {
    var input_indices: ${e.type.indices} = output_indices;
    return colCubicInterpolation(input_indices, output_indices);
  }
    `;
  }, af = (e, t, r, i, n) => {
    let [s, a, o, u, l] = r.length === 3 ? [-1, 0, 1, 2, -1] : [0, 2, 3, 4, 1], d = e.type.value;
    return `
    fn getInputValue(batch: u32, channel: u32, depth:u32, height: u32, width: u32) -> ${d} {
      var input_indices: ${e.type.indices};
      ${e.indicesSet("input_indices", a, `max(0, min(depth, ${r[a]} - 1))`)};
      ${e.indicesSet("input_indices", o, `max(0, min(height, ${r[o]} - 1))`)};
      ${e.indicesSet("input_indices", u, `max(0, min(width, ${r[u]} - 1))`)};
      ${io(e, l, s, 3)}
      return ${e.getByIndices("input_indices")};
    }

    fn trilinearInterpolation(output_indices: ${t.type.indices}) -> ${d} {
      var originalIndices = calculateOriginalIndicesFromOutputIndices(output_indices);
      var depth:${d} = originalIndices[${a}];
      var height:${d} = originalIndices[${o}];
      var width:${d} = originalIndices[${u}];
      ${i ? `if (depth < 0 || depth > (${r[a]} - 1) || height < 0 || height > (${r[o]} - 1) || width < 0 || (width > ${r[u]} - 1)) {
      return ${n};
        }` : ""};

    depth = max(0, min(depth, ${r[a]} - 1));
      height = max(0, min(height, ${r[o]} - 1));
      width = max(0, min(width, ${r[u]} - 1));
      var depth1: u32 = u32(depth);
      var height1: u32 = u32(height);
      var width1: u32 = u32(width);
      var depth2: u32 = u32(depth + 1);
      var height2: u32 = u32(height + 1);
      var width2: u32 = u32(width + 1);
      var channel: u32 = ${r.length > 3 ? `u32(originalIndices[${l}])` : "0"};
      var batch: u32 =  ${r.length > 3 ? `u32(originalIndices[${s}])` : "0"};

      var x111: ${d} = getInputValue(batch, channel, depth1, height1, width1);
      var x112: ${d} = getInputValue(batch, channel, depth1, height1, width2);
      var x121: ${d} = getInputValue(batch, channel, depth1, height2, width1);
      var x122: ${d} = getInputValue(batch, channel, depth1, height2, width2);
      var x211: ${d} = getInputValue(batch, channel, depth2, height1, width1);
      var x212: ${d} = getInputValue(batch, channel, depth2, height1, width2);
      var x221: ${d} = getInputValue(batch, channel, depth2, height2, width1);
      var x222: ${d} = getInputValue(batch, channel, depth2, height2, width2);
      var dx1: ${d} = abs(depth - ${d}(depth1));
      var dx2: ${d} = abs(${d}(depth2) - depth);
      var dy1: ${d} = abs(height - ${d}(height1));
      var dy2: ${d} = abs(${d}(height2) - height);
      var dz1: ${d} = abs(width - ${d}(width1));
      var dz2: ${d} = abs(${d}(width2) - width);
      if (depth1 == depth2) {
        dx1 = 0.5;
        dx2 = 0.5;
      }
      if (height1 == height2) {
        dy1 = 0.5;
        dy2 = 0.5;
      }
      if (width1 == width2) {
        dz1 = 0.5;
        dz2 = 0.5;
      }
      return (x111 * dx2 * dy2 * dz2 + x112 * dx2 * dy2 * dz1 + x121 * dx2 * dy1 *dz2 + x122 * dx2 * dy1 * dz1 +
              x211 * dx1 * dy2 * dz2 + x212 * dx1 * dy2 * dz1 + x221 * dx1 * dy1 *dz2 + x222 * dx1 * dy1 * dz1);
    }`;
  }, of = (e, t, r, i, n, s) => {
    let a = e.dims, o = Zh(s, t.axes, a.length), u = Qh(a, i, n, t.axes), l = i.slice();
    i.length === 0 && (l = a.map((m, $) => m === 0 ? 1 : u[$] / m), t.keepAspectRatioPolicy !== "stretch" && (u = Jh(a, l, t)));
    let d = O("output", e.dataType, u.length), c = E("input", e.dataType, a.length), p = T.size(u), h = a.length === u.length && a.every((m, $) => m === u[$]), f = t.coordinateTransformMode === "tf_crop_and_resize", y = t.extrapolationValue, _ = c.type.value, g = (m) => `
      ${h ? "" : `
      ${Xh(t.coordinateTransformMode, _)};
      ${(() => {
      switch (t.mode) {
        case "nearest":
          return `
              ${rf(c, a)};
              ${Yh(t.nearestMode, r, _)};
              ${tf(c, d, a, u, l.length, o.length, f)};
              `;
        case "linear":
          return `
              ${ef(d, a, u, l.length, o.length)};
              ${(() => {
            if (a.length === 2 || a.length === 4) return `${nf(c, d, a, f, y)}`;
            if (a.length === 3 || a.length === 5) return `${af(c, d, a, f, y)}`;
            throw Error("Linear mode only supports input dims 2, 3, 4 and 5 are supported in linear mode.");
          })()};
            `;
        case "cubic":
          return `
            ${(() => {
            if (a.length === 2 || a.length === 4) return `${sf(c, d, a, u, l, o, t.cubicCoeffA, f, t.extrapolationValue, t.excludeOutside)}`;
            throw Error("Cubic mode only supports input dims 2 and 4 are supported in linear mode.");
          })()};
            `;
        default:
          throw Error("Invalid resize mode");
      }
    })()};
      `}
      ${m.registerUniform("output_size", "u32").registerUniform("scales", "f32", l.length).registerUniform("roi", "f32", o.length).declareVariables(c, d)}
      ${m.mainStart()}
        ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
        ${h ? "output[global_idx] = input[global_idx];" : `
        let output_indices = ${d.offsetToIndices("global_idx")};
        var input_indices: ${c.type.indices};
        ${(() => {
      switch (t.mode) {
        case "nearest":
          return `input_indices = calculateInputIndicesFromOutputIndices(output_indices);
                if (checkInputIndices(input_indices)) {
                  output[global_idx] = ${c.getByIndices("input_indices")};
                } else {
                  output[global_idx] = ${t.extrapolationValue};
                }`;
        case "linear":
          return `output[global_idx] = ${a.length === 2 || a.length === 4 ? "bilinearInterpolation" : "trilinearInterpolation"}(output_indices);`;
        case "cubic":
          return "output[global_idx] = bicubicInterpolation(output_indices);";
        default:
          throw Error(`Unsupported resize mode: ${t.mode}`);
      }
    })()};
`}
      }`;
    return { name: "Resize", shaderCache: { hint: `${t.cacheKey}|${r}|${l.length > 0 ? t.mode === "cubic" ? l : l.length : ""}|${n.length > 0 ? n : ""}|${o.length > 0 ? o : ""}|${h}|${t.mode === "nearest" ? a.length : a}`, inputDependencies: ["rank"] }, getShaderSource: g, getRunData: () => ({ outputs: [{ dims: u, dataType: e.dataType }], dispatchGroup: { x: Math.ceil(p / 64) }, programUniforms: [{ type: 12, data: p }, { type: 1, data: l }, { type: 1, data: o }, ...P(a, u)] }) };
  }, uf = (e) => {
    let t = e.customDataBuffer;
    return new Uint32Array(t.buffer, t.byteOffset, 1)[0];
  }, L0 = (e, t) => {
    let r = [], i = [], n = [], s = uf(e);
    if (t.antialias !== 0) throw Error("Only default value (0) for Antialias attribute is supported");
    Kh(e.inputs, t, s, r, i, n), e.compute(of(e.inputs[0], t, s, r, i, n), { inputs: [0] });
  }, P0 = (e) => {
    let t = e.antialias, r = e.axes, i = e.coordinateTransformMode, n = e.cubicCoeffA, s = e.excludeOutside !== 0, a = e.extrapolationValue, o = e.keepAspectRatioPolicy, u = e.mode, l = e.nearestMode === "" ? "simple" : e.nearestMode;
    return se({ antialias: t, axes: r, coordinateTransformMode: i, cubicCoeffA: n, excludeOutside: s, extrapolationValue: a, keepAspectRatioPolicy: o, mode: u, nearestMode: l });
  };
}), lf, df, U0, d$ = I(() => {
  "use strict";
  G(), Y(), Q(), lf = (e) => {
    if (!e || e.length < 3) throw new Error("layerNorm requires at least 3 inputs.");
    let t = e[0], r = e[1], i = e[2];
    if (t.dataType !== r.dataType || t.dataType !== i.dataType) throw new Error("All inputs must have the same data type");
    if (t.dims.length !== 3 && t.dims.length !== 2) throw new Error("Input must be 2D or 3D");
    if (r.dims.length !== 3 && r.dims.length !== 2) throw new Error("Skip must be 2D or 3D");
    let n = t.dims[t.dims.length - 1], s = t.dims[t.dims.length - 2];
    if (r.dims[r.dims.length - 1] !== n) throw new Error("Skip must have the same hidden size as input");
    if (r.dims[r.dims.length - 2] !== s) throw new Error("Skip must have the same sequence length as input");
    if (i.dims.length !== 1) throw new Error("Gamma must be 1D");
    if (i.dims[i.dims.length - 1] !== n) throw new Error("Gamma must have the same hidden size as input");
    if (e.length > 3) {
      let a = e[3];
      if (a.dims.length !== 1) throw new Error("Beta must be 1D");
      if (a.dims[a.dims.length - 1] !== n) throw new Error("Beta must have the same hidden size as input");
    }
    if (e.length > 4) {
      let a = e[4];
      if (a.dims.length !== 1) throw new Error("Bias must be 1D");
      if (a.dims[a.dims.length - 1] !== n) throw new Error("Bias must have the same hidden size as input");
    }
  }, df = (e, t, r, i) => {
    let n = t.simplified, s = e[0].dims, a = T.size(s), o = s, u = a, l = s.slice(-1)[0], d = i ? s.slice(0, -1).concat(1) : [], c = !n && e.length > 3, p = e.length > 4, h = i && r > 1, f = i && r > 2, y = r > 3, _ = 64, g = $e(l), m = [{ type: 12, data: u }, { type: 12, data: g }, { type: 12, data: l }, { type: 1, data: t.epsilon }], $ = (b) => {
      let v = [{ name: "output_size", type: "u32" }, { name: "components", type: "u32" }, { name: "hidden_size", type: "u32" }, { name: "epsilon", type: "f32" }], x = [E("x", e[0].dataType, e[0].dims, g), E("skip", e[1].dataType, e[1].dims, g), E("gamma", e[2].dataType, e[2].dims, g)];
      c && x.push(E("beta", e[3].dataType, e[3].dims, g)), p && x.push(E("bias", e[4].dataType, e[4].dims, g)), x.push(O("output", e[0].dataType, o, g)), h && x.push(O("mean_output", 1, d)), f && x.push(O("inv_std_output", 1, d)), y && x.push(O("input_skip_bias_sum", e[0].dataType, o, g));
      let k = Ue(e[0].dataType), S = Ue(1, g);
      return `

      ${b.registerUniforms(v).declareVariables(...x)}
      var<workgroup> sum_shared : array<${S}, ${_}>;
      var<workgroup> sum_squared_shared : array<${S}, ${_}>;

      ${b.mainStart([_, 1, 1])}
        let ix = local_id.x;
        let iy = global_id.x / ${_};

        let hidden_size_vectorized: u32 = uniforms.hidden_size / uniforms.components;
        var stride = hidden_size_vectorized / ${_};
        let offset = ix * stride + iy * hidden_size_vectorized;
        let offset1d = stride * ix;
        if (ix == ${_ - 1}) {
          stride = hidden_size_vectorized - stride * ix;
        }
        for (var i: u32 = 0; i < stride; i++) {
          let skip_value = skip[offset + i];
          let bias_value = ${p ? "bias[offset1d + i]" : k + "(0.0)"};
          let input_value = x[offset + i];
          let value = input_value + skip_value + bias_value;
          ${y ? "input_skip_bias_sum[offset + i] = value;" : ""}
          output[offset + i] = value;
          let f32_value = ${ai(k, g, "value")};
          sum_shared[ix] += f32_value;
          sum_squared_shared[ix] += f32_value * f32_value;
        }
        workgroupBarrier();

        var reduce_size : u32 = ${_};
        for (var curr_size = reduce_size >> 1;  curr_size > 0; curr_size = reduce_size >> 1) {
          reduce_size = curr_size + (reduce_size & 1);
          if (ix < curr_size) {
            sum_shared[ix] += sum_shared[ix + reduce_size];
            sum_squared_shared[ix] += sum_squared_shared[ix + reduce_size];
          }
          workgroupBarrier();
        }

        let sum = sum_shared[0];
        let square_sum = sum_squared_shared[0];
        let mean = ${Sr("sum", g)} / f32(uniforms.hidden_size);
        let inv_std_dev = inverseSqrt(${Sr("square_sum", g)} / f32(uniforms.hidden_size) ${n ? "" : "- mean * mean"} + uniforms.epsilon);
        ${h ? "mean_output[global_idx] = mean;" : ""}
        ${f ? "inv_std_output[global_idx] = inv_std_dev;" : ""}

        for (var i: u32 = 0; i < stride; i++) {
          output[offset + i] = (output[offset + i] ${n ? "" : `- ${k}(mean)`}) *
            ${k}(inv_std_dev) * gamma[offset1d + i]
            ${c ? "+ beta[offset1d + i]" : ""};
        }
      }`;
    }, w = [{ dims: o, dataType: e[0].dataType }];
    return r > 1 && w.push({ dims: d, dataType: 1 }), r > 2 && w.push({ dims: d, dataType: 1 }), r > 3 && w.push({ dims: s, dataType: e[0].dataType }), { name: "SkipLayerNormalization", shaderCache: { hint: `${g};${h};${f};${y}`, inputDependencies: e.map((b, v) => "type") }, getShaderSource: $, getRunData: () => ({ outputs: w, dispatchGroup: { x: Math.ceil(u / l) }, programUniforms: m }) };
  }, U0 = (e, t) => {
    lf(e.inputs);
    let r = [0];
    e.outputCount > 1 && r.push(-3), e.outputCount > 2 && r.push(-3), e.outputCount > 3 && r.push(3), e.compute(df(e.inputs, t, e.outputCount, !1), { outputs: r });
  };
}), cf, ji, pf, no, hf, ff, N0, F0, c$ = I(() => {
  "use strict";
  G(), Y(), be(), Q(), cf = (e, t) => {
    if (!e || e.length < 1) throw new Error("too few inputs");
    if (t.axes.length !== 0) {
      if (t.axes.length !== t.starts.length || t.axes.length !== t.ends.length) throw new Error("axes, starts and ends must have the same length");
    } else if (t.starts.length !== t.ends.length) throw new Error("starts and ends must have the same length");
    e.slice(1).forEach((r, i) => {
      if (e[i + 1].dataType !== 6 && e[i + 1].dataType !== 7) throw new Error(`Input ${i} must be an array of int32 or int64`);
    });
  }, ji = (e, t) => {
    let r = [];
    if (e.length > t) if (e[t].dataType === 7) e[t].getBigInt64Array().forEach((i) => r.push(Number(i)));
    else if (e[t].dataType === 6) e[t].getInt32Array().forEach((i) => r.push(Number(i)));
    else throw new Error(`Input ${t} must be an array of int32 or int64`);
    return r;
  }, pf = (e, t) => {
    if (e.length > 1) {
      let r = ji(e, 1), i = ji(e, 2), n = ji(e, 3);
      return n.length === 0 && (n = [...Array(e[0].dims.length).keys()]), se({ starts: r, ends: i, axes: n });
    } else return t;
  }, no = (e, t, r, i, n) => {
    let s = e;
    return e < 0 && (s += r[i[t]]), n[t] < 0 ? Math.max(0, Math.min(s, r[i[t]] - 1)) : Math.max(0, Math.min(s, r[i[t]]));
  }, hf = (e, t, r) => `fn calculateInputIndices(output_indices: ${t.type.indices}) -> ${e.type.indices} {
          var input_indices: ${e.type.indices};
          var carry = 0u;
          for (var i = ${r.length - 1}; i >= 0; i--) {
            let input_shape_i = ${L("uniforms.input_shape", "i", r.length)};
            let steps_i = ${L("uniforms.steps", "i", r.length)};
            let signs_i = ${L("uniforms.signs", "i", r.length)};
            let starts_i = ${L("uniforms.starts", "i", r.length)};
            var output_index = ${t.indicesGet("output_indices", "i")};
            var input_index = output_index * steps_i + starts_i + carry;
            carry = input_index / input_shape_i;
            input_index = input_index % input_shape_i;
            if (signs_i < 0) {
              input_index = input_shape_i - input_index - 1u + starts_i;
            }
            ${e.indicesSet("input_indices", "i", "input_index")};
          }
          return input_indices;
      }`, ff = (e, t) => {
    let r = e[0].dims, i = T.size(r), n = t.axes.length > 0 ? T.normalizeAxes(t.axes, r.length) : [...Array(r.length).keys()], s = ji(e, 4);
    s.forEach((g) => g !== 0 || (() => {
      throw new Error("step cannot be 0");
    })), s.length === 0 && (s = Array(n.length).fill(1));
    let a = t.starts.map((g, m) => no(g, m, r, n, s)), o = t.ends.map((g, m) => no(g, m, r, n, s));
    if (n.length !== a.length || n.length !== o.length) throw new Error("start, ends and axes should have the same number of elements");
    if (n.length !== r.length) for (let g = 0; g < r.length; ++g) n.includes(g) || (a.splice(g, 0, 0), o.splice(g, 0, r[g]), s.splice(g, 0, 1));
    let u = s.map((g) => Math.sign(g));
    s.forEach((g, m, $) => {
      if (g < 0) {
        let w = (o[m] - a[m]) / g, b = a[m], v = b + w * s[m];
        a[m] = v, o[m] = b, $[m] = -g;
      }
    });
    let l = r.slice(0);
    n.forEach((g, m) => {
      l[g] = Math.ceil((o[g] - a[g]) / s[g]);
    });
    let d = { dims: l, dataType: e[0].dataType }, c = O("output", e[0].dataType, l.length), p = E("input", e[0].dataType, e[0].dims.length), h = T.size(l), f = [{ name: "outputSize", type: "u32" }, { name: "starts", type: "u32", length: a.length }, { name: "signs", type: "i32", length: u.length }, { name: "steps", type: "u32", length: s.length }], y = [{ type: 12, data: h }, { type: 12, data: a }, { type: 6, data: u }, { type: 12, data: s }, ...P(e[0].dims, l)], _ = (g) => `
      ${g.registerUniforms(f).declareVariables(p, c)}
        ${hf(p, c, r)}
        ${g.mainStart()}
          ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
          let output_indices = ${c.offsetToIndices("global_idx")};
          let input_indices = calculateInputIndices(output_indices);
          ${c.setByOffset("global_idx", p.getByIndices("input_indices"))}
      }`;
    return { name: "Slice", shaderCache: { hint: `${u.length}_${a.length}_${s.length}`, inputDependencies: ["rank"] }, getShaderSource: _, getRunData: () => ({ outputs: [d], dispatchGroup: { x: Math.ceil(i / 64) }, programUniforms: y }) };
  }, N0 = (e, t) => {
    cf(e.inputs, t);
    let r = pf(e.inputs, t);
    e.compute(ff(e.inputs, r), { inputs: [0] });
  }, F0 = (e) => {
    let t = e.starts, r = e.ends, i = e.axes;
    return se({ starts: t, ends: r, axes: i });
  };
}), mf, gf, G0, V0, p$ = I(() => {
  "use strict";
  G(), Y(), be(), zr(), Q(), mf = (e) => {
    if (!e || e.length !== 1) throw new Error("Softmax op requires 1 input.");
  }, gf = (e, t) => {
    let r = e.inputs[0], i = r.dims, n = T.size(i), s = i.length, a = T.normalizeAxis(t.axis, s), o = a < i.length - 1, u, l = [];
    o ? (l = Array.from({ length: s }, (x, k) => k), l[a] = s - 1, l[s - 1] = a, u = e.compute(ht(r, l), { inputs: [r], outputs: [-1] })[0]) : u = r;
    let d = u.dims, c = d[s - 1], p = n / c, h = $e(c), f = c / h, y = 64;
    p === 1 && (y = 256);
    let _ = (x, k) => k === 4 ? `max(max(${x}.x, ${x}.y), max(${x}.z, ${x}.w))` : k === 2 ? `max(${x}.x, ${x}.y)` : k === 3 ? `max(max(${x}.x, ${x}.y), ${x}.z)` : x, g = E("x", u.dataType, u.dims, h), m = O("result", u.dataType, u.dims, h), $ = g.type.value, w = Ue(u.dataType) === "f32" ? `var threadMax = ${$}(-3.4028234663852886e+38f);` : `var threadMax = ${$}(-65504.0h);`, b = (x) => `
      var<workgroup> rowMaxShared : ${$};
      var<workgroup> rowSumShared : ${$};
      var<workgroup> threadShared : array<${$}, ${y}>;

      fn getValue(row: i32, col: i32, row_stride: i32) -> ${$} {
        let index = row * row_stride + col;
        return x[index];
      }

      fn setValue(row: i32, col: i32, row_stride: i32, value: ${$}) {
        let index = row * row_stride + col;
        result[index] = value;
      }
      ${x.registerUniform("packedCols", "i32").declareVariables(g, m)}
      ${x.mainStart(y)}
        let gindex = i32(global_idx);
        let lindex = i32(local_idx);
        const wg = ${y};
        let row = gindex / wg;
        let cols = uniforms.packedCols;
        let row_stride : i32 = uniforms.packedCols;

        // find the rows max
        ${w}
        for (var col = lindex; col < cols; col += wg) {
          let value = getValue(row, col, row_stride);
          threadMax = max(threadMax, value);
        }
        if (lindex < cols) {
          threadShared[lindex] = threadMax;
        }
        workgroupBarrier();

        var reduceSize = min(cols, wg);
        for (var currSize = reduceSize >> 1;  currSize > 0; currSize = reduceSize >> 1) {
          reduceSize = currSize + (reduceSize & 1);
          if (lindex < currSize) {
            threadShared[lindex] = max(threadShared[lindex], threadShared[lindex + reduceSize]);
          }
          workgroupBarrier();
        }
        if (lindex == 0) {
          rowMaxShared = ${$}(${_("threadShared[0]", h)});
        }
        workgroupBarrier();

        // find the rows sum
        var threadSum = ${$}(0.0);
        for (var col = lindex; col < cols; col += wg) {
          let subExp = exp(getValue(row, col, row_stride) - rowMaxShared);
          threadSum += subExp;
        }
        threadShared[lindex] = threadSum;
        workgroupBarrier();

        for (var currSize = wg >> 1;  currSize > 0; currSize = currSize >> 1) {
          if (lindex < currSize) {
            threadShared[lindex] = threadShared[lindex] + threadShared[lindex + currSize];
          }
          workgroupBarrier();
        }
        if (lindex == 0) {
          rowSumShared = ${$}(${Sr("threadShared[0]", h)});
        }
        workgroupBarrier();

        // calculate final value for each element in the row
        for (var col = lindex; col < cols; col += wg) {
          var value = exp(getValue(row, col, row_stride) - rowMaxShared) / rowSumShared;
          // max operation protects against NaN since all values should be >=0
          value = max(value, ${$}(0.0));
          setValue(row, col, row_stride, value);
        }
      }`, v = e.compute({ name: "Softmax", shaderCache: { hint: `${h};${y}`, inputDependencies: ["type"] }, getRunData: () => ({ outputs: [{ dims: d, dataType: u.dataType }], dispatchGroup: { x: p }, programUniforms: [{ type: 6, data: f }] }), getShaderSource: b }, { inputs: [u], outputs: [o ? -1 : 0] })[0];
    o && e.compute(ht(v, l), { inputs: [v] });
  }, G0 = (e, t) => {
    mf(e.inputs), gf(e, t);
  }, V0 = (e) => se({ axis: e.axis });
}), so, yf, _f, $f, q0, h$ = I(() => {
  "use strict";
  G(), Y(), Q(), so = (e) => Array.from(e.getBigInt64Array(), Number), yf = (e) => {
    if (!e || e.length !== 2) throw new Error("Tile requires 2 inputs.");
    if (e[0].dataType !== 1 && e[0].dataType !== 10 && e[0].dataType !== 6 && e[0].dataType !== 12) throw new Error("Tile only support float, float16, int32, and uint32 data types");
    if (e[1].dataType !== 7) throw new Error("Tile `repeats` input should be of int64 data type");
    if (e[1].dims.length !== 1) throw new Error("Tile `repeats` input should be 1-D");
    if (so(e[1]).length !== e[0].dims.length) throw new Error("Tile `repeats` input should have same number of elements as rank of input data tensor");
  }, _f = (e, t) => {
    let r = [];
    for (let i = 0; i < e.length; ++i) r.push(e[i] * t[i]);
    return r;
  }, $f = (e, t) => {
    let r = e[0].dims, i = t ?? so(e[1]), n = _f(r, i), s = T.size(n), a = e[0].dataType, o = E("input", a, r.length), u = O("output", a, n.length), l = (d) => `
      const inputShape = ${o.indices(...r)};
      ${d.registerUniform("output_size", "u32").declareVariables(o, u)}
      ${d.mainStart()}
      ${d.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let output_indices = ${u.offsetToIndices("global_idx")};
      var input_indices: ${o.type.indices};
      for (var i = 0; i < ${r.length}; i++) {
        let input_dim_i = ${o.indicesGet("uniforms.input_shape", "i")};
        let input_dim_value = ${u.indicesGet("output_indices", "i")}  % input_dim_i;

        ${o.indicesSet("input_indices", "i", "input_dim_value")}
      }
      ${u.setByOffset("global_idx", o.getByIndices("input_indices"))}
    }`;
    return { name: "Tile", shaderCache: { hint: `${i}`, inputDependencies: ["rank"] }, getRunData: () => ({ outputs: [{ dims: n, dataType: e[0].dataType }], dispatchGroup: { x: Math.ceil(s / 64) }, programUniforms: [{ type: 12, data: s }, ...P(e[0].dims, n)] }), getShaderSource: l };
  }, q0 = (e) => {
    yf(e.inputs), e.compute($f(e.inputs), { inputs: [0] });
  };
}), wf, bf, W0, f$ = I(() => {
  "use strict";
  G(), Y(), Q(), wf = (e, t, r, i, n) => {
    let s = O("output_data", n, r.length, 4), a = E("a_data", t[1].dataType, t[1].dims.length, 4), o = E("b_data", t[2].dataType, t[2].dims.length, 4), u = E("c_data", t[0].dataType, t[0].dims.length, 4), l, d = (c, p, h) => `select(${p}, ${c}, ${h})`;
    if (!i) l = s.setByOffset("global_idx", d(a.getByOffset("global_idx"), o.getByOffset("global_idx"), u.getByOffset("global_idx")));
    else {
      let c = (p, h, f = "") => {
        let y = `a_data[index_a${h}][component_a${h}]`, _ = `b_data[index_b${h}][component_b${h}]`, g = `bool(c_data[index_c${h}] & (0xffu << (component_c${h} * 8)))`;
        return `
            let output_indices${h} = ${s.offsetToIndices(`global_idx * 4u + ${h}u`)};
            let offset_a${h} = ${a.broadcastedIndicesToOffset(`output_indices${h}`, s)};
            let offset_b${h} = ${o.broadcastedIndicesToOffset(`output_indices${h}`, s)};
            let offset_c${h} = ${u.broadcastedIndicesToOffset(`output_indices${h}`, s)};
            let index_a${h} = offset_a${h} / 4u;
            let index_b${h} = offset_b${h} / 4u;
            let index_c${h} = offset_c${h} / 4u;
            let component_a${h} = offset_a${h} % 4u;
            let component_b${h} = offset_b${h} % 4u;
            let component_c${h} = offset_c${h} % 4u;
            ${p}[${h}] = ${f}(${d(y, _, g)});
          `;
      };
      n === 9 ? l = `
            var data = vec4<u32>(0);
            ${c("data", 0, "u32")}
            ${c("data", 1, "u32")}
            ${c("data", 2, "u32")}
            ${c("data", 3, "u32")}
            output_data[global_idx] = dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(data));` : l = `
            ${c("output_data[global_idx]", 0)}
            ${c("output_data[global_idx]", 1)}
            ${c("output_data[global_idx]", 2)}
            ${c("output_data[global_idx]", 3)}
          `;
    }
    return `
        ${e.registerUniform("vec_size", "u32").declareVariables(u, a, o, s)}
        ${e.mainStart()}
        ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
        ${l}
      }`;
  }, bf = (e) => {
    let t = e[1].dims, r = e[2].dims, i = e[0].dims, n = e[1].dataType, s = !(T.areEqual(t, r) && T.areEqual(r, i)), a = t, o = T.size(t);
    if (s) {
      let l = $i.calcShape($i.calcShape(t, r, !1), i, !1);
      if (!l) throw new Error("Can't perform where op on the given tensors");
      a = l, o = T.size(a);
    }
    let u = Math.ceil(o / 4);
    return { name: "Where", shaderCache: { inputDependencies: ["rank", "rank", "rank"] }, getShaderSource: (l) => wf(l, e, a, s, n), getRunData: () => ({ outputs: [{ dims: a, dataType: n }], dispatchGroup: { x: Math.ceil(o / 64 / 4) }, programUniforms: [{ type: 12, data: u }, ...P(i, t, r, a)] }) };
  }, W0 = (e) => {
    e.compute(bf(e.inputs));
  };
}), j0, m$ = I(() => {
  "use strict";
  I_(), pl(), A_(), C_(), z_(), O_(), R_(), P_(), N_(), F_(), G_(), V_(), q_(), W_(), j_(), H_(), K_(), X_(), Y_(), Z_(), Q_(), J_(), e$(), t$(), r$(), i$(), c0(), n$(), s$(), a$(), o$(), u$(), cl(), l$(), g0(), d$(), c$(), p$(), f0(), h$(), zr(), hl(), f$(), j0 = /* @__PURE__ */ new Map([["Abs", [D2]], ["Acos", [L2]], ["Acosh", [P2]], ["Add", [$g]], ["ArgMax", [O2, Oo]], ["ArgMin", [z2, Oo]], ["Asin", [U2]], ["Asinh", [N2]], ["Atan", [F2]], ["Atanh", [G2]], ["Attention", [R2]], ["AveragePool", [k0, T0]], ["BatchNormalization", [M2]], ["BiasAdd", [B2]], ["BiasSplitGelu", [_g]], ["Cast", [q2, V2]], ["Ceil", [j2]], ["Clip", [W2]], ["Concat", [Ag, Cg]], ["Conv", [Po, Lo]], ["ConvTranspose", [Ng, Ug]], ["Cos", [H2]], ["Cosh", [K2]], ["CumSum", [Fg, Gg]], ["DepthToSpace", [Vg, qg]], ["DequantizeLinear", [O0, R0]], ["DFT", [Wg, jg]], ["Div", [wg]], ["Einsum", [Hg, Kg]], ["Elu", [X2, Ji]], ["Equal", [bg]], ["Erf", [Y2]], ["Exp", [Z2]], ["Expand", [Xg]], ["FastGelu", [Yg]], ["Floor", [Q2]], ["FusedConv", [Po, Lo]], ["Gather", [Qg, Zg]], ["GatherElements", [n0, i0]], ["GatherBlockQuantized", [t0, r0]], ["GatherND", [Jg, e0]], ["Gelu", [J2]], ["Gemm", [a0, s0]], ["GlobalAveragePool", [S0, E0]], ["GlobalMaxPool", [z0, C0]], ["Greater", [kg]], ["GreaterOrEqual", [Sg]], ["GridSample", [o0, u0]], ["GroupQueryAttention", [y0]], ["HardSigmoid", [og, ag]], ["HardSwish", [ug]], ["InstanceNormalization", [_0]], ["LayerNormalization", [$0]], ["LeakyRelu", [eg, Ji]], ["Less", [Eg]], ["LessOrEqual", [Ig]], ["Log", [gg]], ["MatMul", [w0]], ["MatMulNBits", [b0, v0]], ["MaxPool", [I0, A0]], ["Mul", [vg]], ["MultiHeadAttention", [d0, l0]], ["Neg", [rg]], ["Not", [tg]], ["Pad", [x0]], ["Pow", [xg]], ["QuickGelu", [yg, Ji]], ["Range", [M0]], ["Reciprocal", [ig]], ["ReduceMin", [E2]], ["ReduceMean", [b2]], ["ReduceMax", [k2]], ["ReduceSum", [I2]], ["ReduceProd", [S2]], ["ReduceL1", [v2]], ["ReduceL2", [x2]], ["ReduceLogSum", [C2]], ["ReduceLogSumExp", [T2]], ["ReduceSumSquare", [A2]], ["Relu", [ng]], ["Resize", [L0, P0]], ["RotaryEmbedding", [m0]], ["ScatterND", [D0, B0]], ["Sigmoid", [sg]], ["Sin", [lg]], ["Sinh", [dg]], ["Slice", [N0, F0]], ["SkipLayerNormalization", [U0]], ["Split", [p0, h0]], ["Sqrt", [cg]], ["Softmax", [G0, V0]], ["Sub", [Tg]], ["Tan", [pg]], ["Tanh", [hg]], ["ThresholdedRelu", [mg, Ji]], ["Tile", [q0]], ["Transpose", [l2, d2]], ["Where", [W0]]]);
}), H0, g$ = I(() => {
  "use strict";
  $t(), lr(), Q(), H0 = class {
    constructor(e) {
      this.backend = e, this.repo = /* @__PURE__ */ new Map(), this.attributesBound = !1;
    }
    getArtifact(e) {
      return this.repo.get(e);
    }
    setArtifact(e, t) {
      this.repo.set(e, t);
    }
    run(e, t, r, i, n) {
      mt(e.programInfo.name);
      let s = this.backend.device, a = this.backend.getComputePassEncoder();
      this.backend.writeTimestamp(this.backend.pendingDispatchNumber * 2);
      let o = [];
      for (let l of t) o.push({ binding: o.length, resource: { buffer: l.buffer } });
      for (let l of r) o.push({ binding: o.length, resource: { buffer: l.buffer } });
      n && o.push({ binding: o.length, resource: n });
      let u = s.createBindGroup({ layout: e.computePipeline.getBindGroupLayout(0), entries: o, label: e.programInfo.name });
      if (this.backend.sessionStatus === "capturing") {
        let l = { kernelId: this.backend.currentKernelId, computePipeline: e.computePipeline, bindGroup: u, dispatchGroup: i };
        this.backend.capturedCommandList.get(this.backend.currentSessionId).push(l);
      }
      a.setPipeline(e.computePipeline), a.setBindGroup(0, u), a.dispatchWorkgroups(...i), this.backend.writeTimestamp(this.backend.pendingDispatchNumber * 2 + 1), this.backend.pendingDispatchNumber++, (this.backend.pendingDispatchNumber >= this.backend.maxDispatchNumber || this.backend.queryType === "at-passes") && this.backend.endComputePass(), this.backend.pendingDispatchNumber >= this.backend.maxDispatchNumber && this.backend.flush(), st(e.programInfo.name);
    }
    dispose() {
    }
    build(e, t) {
      mt(e.name);
      let r = this.backend.device, i = [];
      [{ feature: "shader-f16", extension: "f16" }, { feature: "subgroups", extension: "subgroups" }].forEach((l) => {
        r.features.has(l.feature) && i.push(`enable ${l.extension};`);
      });
      let n = u2(t, this.backend.device.limits), s = e.getShaderSource(n), a = `${i.join(`
`)}
${n.additionalImplementations}
${s}`, o = r.createShaderModule({ code: a, label: e.name });
      ee("verbose", () => `[WebGPU] ${e.name} shader code: ${a}`);
      let u = r.createComputePipeline({ compute: { module: o, entryPoint: "main" }, layout: "auto", label: e.name });
      return st(e.name), { programInfo: e, computePipeline: u, uniformVariablesInfo: n.variablesInfo };
    }
    normalizeDispatchGroupSize(e) {
      let t = typeof e == "number" ? e : e.x, r = typeof e == "number" ? 1 : e.y || 1, i = typeof e == "number" ? 1 : e.z || 1, n = this.backend.device.limits.maxComputeWorkgroupsPerDimension;
      if (t <= n && r <= n && i <= n) return [t, r, i];
      let s = t * r * i, a = Math.ceil(Math.sqrt(s));
      if (a > n) {
        if (a = Math.ceil(Math.cbrt(s)), a > n) throw new Error("Total dispatch size exceeds WebGPU maximum.");
        return [a, a, a];
      } else return [a, a, 1];
    }
  };
}), K0 = {};
$n(K0, { WebGpuBackend: () => X0 });
var vf, xf, Tf, X0, y$ = I(() => {
  "use strict";
  $t(), G(), lr(), i2(), E_(), m$(), g$(), vf = (e, t) => {
    if (t.length !== e.length) throw new Error(`inputDependencies length ${t.length} is not equal to inputTensors length ${e.length}.`);
    let r = [];
    for (let i = 0; i < e.length; ++i) {
      let n = e[i].dataType;
      switch (t[i]) {
        case "none": {
          r.push("");
          break;
        }
        case "type": {
          r.push(`${n}`);
          break;
        }
        case "rank": {
          let s = e[i].dims.length;
          r.push(`${n};${s}`);
          break;
        }
        case "dims": {
          let s = e[i].dims.join(",");
          r.push(`${n};${s}`);
          break;
        }
        default:
          throw new Error(`unsupported input dependency: ${t[i]}`);
      }
    }
    return r.join("|");
  }, xf = (e, t, r) => {
    let i = e.name;
    return e.shaderCache?.hint && (i += "[" + e.shaderCache.hint + "]"), i += ":" + r + `:${vf(t, e.shaderCache?.inputDependencies ?? new Array(t.length).fill("dims"))}`, i;
  }, Tf = class {
    constructor(e) {
      e && (this.architecture = e.architecture, this.vendor = e.vendor);
    }
    isArchitecture(e) {
      return this.architecture === e;
    }
    isVendor(e) {
      return this.vendor === e;
    }
  }, X0 = class {
    constructor() {
      this.currentSessionId = null, this.currentKernelId = null, this.commandEncoder = null, this.computePassEncoder = null, this.maxDispatchNumber = 16, this.pendingDispatchNumber = 0, this.pendingKernels = [], this.pendingQueries = /* @__PURE__ */ new Map(), this.sessionStatus = "default", this.capturedCommandList = /* @__PURE__ */ new Map(), this.capturedPendingKernels = /* @__PURE__ */ new Map(), this.sessionExternalDataMapping = /* @__PURE__ */ new Map();
    }
    get currentKernelCustomData() {
      if (this.currentKernelId === null) throw new Error("currentKernelCustomData(): currentKernelId is null. (should not happen)");
      let e = this.kernelCustomData.get(this.currentKernelId);
      return e || (e = {}, this.kernelCustomData.set(this.currentKernelId, e)), e;
    }
    async initialize(e, t) {
      this.env = e;
      let r = [], i = { requiredLimits: { maxComputeWorkgroupStorageSize: t.limits.maxComputeWorkgroupStorageSize, maxComputeWorkgroupsPerDimension: t.limits.maxComputeWorkgroupsPerDimension, maxStorageBufferBindingSize: t.limits.maxStorageBufferBindingSize, maxBufferSize: t.limits.maxBufferSize, maxComputeInvocationsPerWorkgroup: t.limits.maxComputeInvocationsPerWorkgroup, maxComputeWorkgroupSizeX: t.limits.maxComputeWorkgroupSizeX, maxComputeWorkgroupSizeY: t.limits.maxComputeWorkgroupSizeY, maxComputeWorkgroupSizeZ: t.limits.maxComputeWorkgroupSizeZ }, requiredFeatures: r }, n = (o) => t.features.has(o) && r.push(o) && !0;
      n("chromium-experimental-timestamp-query-inside-passes") || n("timestamp-query"), n("shader-f16"), n("subgroups"), this.device = await t.requestDevice(i);
      let s = t, a = t.info ?? (typeof s.requestAdapterInfo == "function" ? await s.requestAdapterInfo() : void 0);
      this.adapterInfo = new Tf(a), this.gpuDataManager = a2(this), this.programManager = new H0(this), this.kernels = /* @__PURE__ */ new Map(), this.kernelPersistentData = /* @__PURE__ */ new Map(), this.kernelCustomData = /* @__PURE__ */ new Map(), ol(e.logLevel, !!e.debug), this.device.onuncapturederror = (o) => {
        o.error instanceof GPUValidationError && console.error(`An uncaught WebGPU validation error was raised: ${o.error.message}`);
      }, Object.defineProperty(this.env.webgpu, "device", { value: this.device, writable: !1, enumerable: !0, configurable: !0 }), Object.defineProperty(this.env.webgpu, "adapter", { value: t, writable: !1, enumerable: !0, configurable: !1 }), this.setQueryType();
    }
    dispose() {
      typeof this.querySet < "u" && this.querySet.destroy(), this.gpuDataManager.dispose(), this.device && this.env?.webgpu && this.device.lost.then(() => {
        delete this.env.webgpu.device;
      });
    }
    getCommandEncoder() {
      return this.commandEncoder || (this.commandEncoder = this.device.createCommandEncoder()), this.commandEncoder;
    }
    getComputePassEncoder() {
      if (!this.computePassEncoder) {
        let e = this.getCommandEncoder(), t = {};
        this.queryType === "at-passes" && (t.timestampWrites = { querySet: this.querySet, beginningOfPassWriteIndex: this.pendingDispatchNumber * 2, endOfPassWriteIndex: this.pendingDispatchNumber * 2 + 1 }), this.computePassEncoder = e.beginComputePass(t);
      }
      return this.computePassEncoder;
    }
    endComputePass() {
      this.computePassEncoder && (this.computePassEncoder.end(), this.computePassEncoder = null);
    }
    flush() {
      if (!this.commandEncoder) return;
      mt(), this.endComputePass();
      let e;
      this.queryType !== "none" && (this.commandEncoder.resolveQuerySet(this.querySet, 0, this.pendingDispatchNumber * 2, this.queryResolveBuffer, 0), e = this.device.createBuffer({ size: this.pendingDispatchNumber * 2 * 8, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }), this.pendingQueries.set(e, this.pendingKernels), this.pendingKernels = [], this.commandEncoder.copyBufferToBuffer(this.queryResolveBuffer, 0, e, 0, this.pendingDispatchNumber * 2 * 8)), this.device.queue.submit([this.commandEncoder.finish()]), this.gpuDataManager.refreshPendingBuffers(), this.commandEncoder = null, this.pendingDispatchNumber = 0, this.queryType !== "none" && e.mapAsync(GPUMapMode.READ).then(() => {
        let t = new BigUint64Array(e.getMappedRange()), r = this.pendingQueries.get(e);
        for (let i = 0; i < t.length / 2; i++) {
          let n = r[i], s = n.kernelId, a = this.kernels.get(s), o = a.kernelType, u = a.kernelName, l = n.programName, d = n.inputTensorViews, c = n.outputTensorViews, p = t[i * 2], h = t[i * 2 + 1];
          typeof this.queryTimeBase > "u" && (this.queryTimeBase = p);
          let f = Number(p - this.queryTimeBase), y = Number(h - this.queryTimeBase);
          if (!Number.isSafeInteger(f) || !Number.isSafeInteger(y)) throw new RangeError("incorrect timestamp range");
          if (this.env.webgpu.profiling?.ondata) this.env.webgpu.profiling.ondata({ version: 1, inputsMetadata: d.map((_) => ({ dims: _.dims, dataType: ir(_.dataType) })), outputsMetadata: c.map((_) => ({ dims: _.dims, dataType: ir(_.dataType) })), kernelId: s, kernelType: o, kernelName: u, programName: l, startTime: f, endTime: y });
          else {
            let _ = "";
            d.forEach((m, $) => {
              _ += `input[${$}]: [${m.dims}] | ${ir(m.dataType)}, `;
            });
            let g = "";
            c.forEach((m, $) => {
              g += `output[${$}]: [${m.dims}] | ${ir(m.dataType)}, `;
            }), console.log(`[profiling] kernel "${s}|${o}|${u}|${l}" ${_}${g}start time: ${f} ns, execution time: ${y - f} ns`);
          }
          cn("GPU", `${l}::${p}::${h}`);
        }
        e.unmap(), this.pendingQueries.delete(e);
      }), st();
    }
    run(e, t, r, i, n, s) {
      mt(e.name);
      let a = [];
      for (let m = 0; m < t.length; ++m) {
        let $ = t[m].data;
        if ($ === 0) continue;
        let w = this.gpuDataManager.get($);
        if (!w) throw new Error(`no GPU data for input: ${$}`);
        a.push(w);
      }
      let { outputs: o, dispatchGroup: u, programUniforms: l } = e.getRunData(t), d = r.length === 0 ? o.map((m, $) => $) : r;
      if (d.length !== o.length) throw new Error(`Output size ${d.length} must be equal to ${o.length}.`);
      let c = [], p = [];
      for (let m = 0; m < o.length; ++m) {
        if (!Number.isInteger(d[m]) || d[m] < -3 || d[m] >= s) throw new Error(`Invalid output index: ${d[m]}`);
        if (d[m] === -3) continue;
        let $ = d[m] === -1, w = d[m] === -2, b = $ || w ? n(o[m].dataType, o[m].dims) : i(d[m], o[m].dataType, o[m].dims);
        if (c.push(b), b.data === 0) continue;
        let v = this.gpuDataManager.get(b.data);
        if (!v) throw new Error(`no GPU data for output: ${b.data}`);
        if ($ && this.temporaryData.push(v), w) {
          let x = this.kernelPersistentData.get(this.currentKernelId);
          x || (x = [], this.kernelPersistentData.set(this.currentKernelId, x)), x.push(v);
        }
        p.push(v);
      }
      if (a.length !== t.length || p.length !== c.length) {
        if (p.length === 0) return st(e.name), c;
        throw new Error(`Program ${e.name} has zero-sized tensor(s) in inputs or outputs. This is not supported now.`);
      }
      let h;
      if (l) {
        let m = 0, $ = [];
        l.forEach((x) => {
          let k = typeof x.data == "number" ? [x.data] : x.data;
          if (k.length === 0) return;
          let S = x.type === 10 ? 2 : 4, z, V;
          x.type === 10 ? (V = k.length > 4 ? 16 : k.length > 2 ? 8 : k.length * S, z = k.length > 4 ? 16 : S * k.length) : (V = k.length <= 2 ? k.length * S : 16, z = 16), m = Math.ceil(m / V) * V, $.push(m);
          let q = x.type === 10 ? 8 : 4;
          m += k.length > 4 ? Math.ceil(k.length / q) * z : k.length * S;
        });
        let w = 16;
        m = Math.ceil(m / w) * w;
        let b = new ArrayBuffer(m);
        l.forEach((x, k) => {
          let S = $[k], z = typeof x.data == "number" ? [x.data] : x.data;
          if (x.type === 6) new Int32Array(b, S, z.length).set(z);
          else if (x.type === 12) new Uint32Array(b, S, z.length).set(z);
          else if (x.type === 10) new Uint16Array(b, S, z.length).set(z);
          else if (x.type === 1) new Float32Array(b, S, z.length).set(z);
          else throw new Error(`Unsupported uniform type: ${ir(x.type)}`);
        });
        let v = this.gpuDataManager.create(m, GPUBufferUsage.COPY_DST | GPUBufferUsage.UNIFORM);
        this.device.queue.writeBuffer(v.buffer, 0, b, 0, m), this.gpuDataManager.release(v.id), h = { offset: 0, size: m, buffer: v.buffer };
      }
      let f = this.programManager.normalizeDispatchGroupSize(u), y = f[1] === 1 && f[2] === 1, _ = xf(e, t, y), g = this.programManager.getArtifact(_);
      if (g || (g = this.programManager.build(e, f), this.programManager.setArtifact(_, g), ee("info", () => `[artifact] key: ${_}, programName: ${e.name}`)), l && g.uniformVariablesInfo) {
        if (l.length !== g.uniformVariablesInfo.length) throw new Error(`Uniform variables count mismatch: expect ${g.uniformVariablesInfo.length}, got ${l.length} in program "${g.programInfo.name}".`);
        for (let m = 0; m < l.length; m++) {
          let $ = l[m], w = $.type, b = typeof $.data == "number" ? 1 : $.data.length, [v, x] = g.uniformVariablesInfo[m];
          if (w !== v || b !== x) throw new Error(`Uniform variable ${m} mismatch: expect type ${v} with size ${x}, got type ${w} with size ${b} in program "${g.programInfo.name}".`);
        }
      }
      if (ee("info", () => `[ProgramManager] run "${e.name}" (key=${_}) with ${f[0]}x${f[1]}x${f[2]}`), this.queryType !== "none" || this.sessionStatus === "capturing") {
        let m = { kernelId: this.currentKernelId, programName: g.programInfo.name, inputTensorViews: t, outputTensorViews: c };
        this.pendingKernels.push(m), this.sessionStatus === "capturing" && this.capturedPendingKernels.get(this.currentSessionId).push(m);
      }
      return this.programManager.run(g, a, p, f, h), st(e.name), c;
    }
    upload(e, t) {
      this.gpuDataManager.upload(e, t);
    }
    memcpy(e, t) {
      this.gpuDataManager.memcpy(e, t);
    }
    async download(e, t) {
      await this.gpuDataManager.download(e, t);
    }
    alloc(e) {
      return this.gpuDataManager.create(e).id;
    }
    free(e) {
      return this.gpuDataManager.release(e);
    }
    createKernel(e, t, r, i) {
      let n = j0.get(e);
      if (!n) throw new Error(`kernel not implemented: ${e}`);
      let s = { kernelType: e, kernelName: i, kernelEntry: n[0], attributes: [n[1], r] };
      this.kernels.set(t, s);
    }
    releaseKernel(e) {
      let t = this.kernelPersistentData.get(e);
      if (t) {
        for (let r of t) this.gpuDataManager.release(r.id);
        this.kernelPersistentData.delete(e);
      }
      this.kernelCustomData.delete(e), this.kernels.delete(e);
    }
    computeKernel(e, t, r) {
      let i = this.kernels.get(e);
      if (!i) throw new Error(`kernel not created: ${e}`);
      let n = i.kernelType, s = i.kernelName, a = i.kernelEntry, o = i.attributes;
      if (this.currentKernelId !== null) throw new Error(`kernel "[${n}] ${s}" is not allowed to be called recursively`);
      this.currentKernelId = e, o[0] && (o[1] = o[0](o[1]), o[0] = void 0), ee("info", () => `[WebGPU] Start to run kernel "[${n}] ${s}"...`);
      let u = this.env.debug;
      this.temporaryData = [];
      try {
        return u && this.device.pushErrorScope("validation"), a(t, o[1]), 0;
      } catch (l) {
        return r.push(Promise.resolve(`[WebGPU] Kernel "[${n}] ${s}" failed. ${l}`)), 1;
      } finally {
        u && r.push(this.device.popErrorScope().then((l) => l ? `GPU validation error for kernel "[${n}] ${s}": ${l.message}` : null));
        for (let l of this.temporaryData) this.gpuDataManager.release(l.id);
        this.temporaryData = [], this.currentKernelId = null;
      }
    }
    registerBuffer(e, t, r, i) {
      let n = this.sessionExternalDataMapping.get(e);
      n || (n = /* @__PURE__ */ new Map(), this.sessionExternalDataMapping.set(e, n));
      let s = n.get(t), a = this.gpuDataManager.registerExternalBuffer(r, i, s);
      return n.set(t, [a, r]), a;
    }
    unregisterBuffers(e) {
      let t = this.sessionExternalDataMapping.get(e);
      t && (t.forEach((r) => this.gpuDataManager.unregisterExternalBuffer(r[0])), this.sessionExternalDataMapping.delete(e));
    }
    getBuffer(e) {
      let t = this.gpuDataManager.get(e);
      if (!t) throw new Error(`no GPU data for buffer: ${e}`);
      return t.buffer;
    }
    createDownloader(e, t, r) {
      return async () => {
        let i = await Ao(this, e, t);
        return ul(i.buffer, r);
      };
    }
    writeTimestamp(e) {
      this.queryType === "inside-passes" && this.computePassEncoder.writeTimestamp(this.querySet, e);
    }
    setQueryType() {
      this.queryType = "none", (this.env.webgpu.profiling?.mode === "default" || (typeof this.env.trace > "u" ? this.env.wasm.trace : this.env.trace)) && (this.device.features.has("chromium-experimental-timestamp-query-inside-passes") ? this.queryType = "inside-passes" : this.device.features.has("timestamp-query") && (this.queryType = "at-passes"), this.queryType !== "none" && typeof this.querySet > "u" && (this.querySet = this.device.createQuerySet({ type: "timestamp", count: this.maxDispatchNumber * 2 }), this.queryResolveBuffer = this.device.createBuffer({ size: this.maxDispatchNumber * 2 * 8, usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.QUERY_RESOLVE })));
    }
    captureBegin() {
      ee("info", "captureBegin"), this.capturedCommandList.get(this.currentSessionId) || this.capturedCommandList.set(this.currentSessionId, []), this.capturedPendingKernels.get(this.currentSessionId) || this.capturedPendingKernels.set(this.currentSessionId, []), this.flush(), this.sessionStatus = "capturing";
    }
    captureEnd() {
      ee("info", "captureEnd"), this.flush(), this.sessionStatus = "default";
    }
    replay() {
      ee("info", "replay"), this.sessionStatus = "replaying";
      let e = this.capturedCommandList.get(this.currentSessionId), t = this.capturedPendingKernels.get(this.currentSessionId), r = e.length;
      this.pendingKernels = [];
      for (let i = 0; i < r; i++) {
        let n = this.getComputePassEncoder(), s = e[i];
        this.writeTimestamp(this.pendingDispatchNumber * 2), n.setPipeline(s.computePipeline), n.setBindGroup(0, s.bindGroup), n.dispatchWorkgroups(...s.dispatchGroup), this.writeTimestamp(this.pendingDispatchNumber * 2 + 1), this.pendingDispatchNumber++, this.queryType !== "none" && this.pendingKernels.push(t[i]), (this.pendingDispatchNumber >= this.maxDispatchNumber || this.queryType === "at-passes") && this.endComputePass(), this.pendingDispatchNumber >= this.maxDispatchNumber && this.flush();
      }
      this.flush(), this.sessionStatus = "default";
    }
    onCreateSession() {
      this.gpuDataManager.onCreateSession();
    }
    onReleaseSession(e) {
      this.unregisterBuffers(e), this.capturedCommandList.has(e) && this.capturedCommandList.delete(e), this.capturedPendingKernels.has(e) && this.capturedPendingKernels.delete(e), this.gpuDataManager.onReleaseSession(e);
    }
    onRunStart(e) {
      this.currentSessionId = e, this.setQueryType();
    }
  };
}), Y0 = {};
$n(Y0, { init: () => Z0 });
var Dn, kf, Z0, _$ = I(() => {
  "use strict";
  G(), lr(), Y(), k_(), Dn = class Q0 {
    constructor(t, r, i, n) {
      this.module = t, this.dataType = r, this.data = i, this.dims = n;
    }
    getFloat32Array() {
      if (this.dataType !== 1) throw new Error("Invalid data type");
      let t = T.size(this.dims);
      return t === 0 ? new Float32Array() : new Float32Array(this.module.HEAP8.buffer, this.data, t);
    }
    getBigInt64Array() {
      if (this.dataType !== 7) throw new Error("Invalid data type");
      let t = T.size(this.dims);
      return t === 0 ? new BigInt64Array() : new BigInt64Array(this.module.HEAP8.buffer, this.data, t);
    }
    getInt32Array() {
      if (this.dataType !== 6) throw new Error("Invalid data type");
      let t = T.size(this.dims);
      return t === 0 ? new Int32Array() : new Int32Array(this.module.HEAP8.buffer, this.data, t);
    }
    getUint16Array() {
      if (this.dataType !== 10 && this.dataType !== 4) throw new Error("Invalid data type");
      let t = T.size(this.dims);
      return t === 0 ? new Uint16Array() : new Uint16Array(this.module.HEAP8.buffer, this.data, t);
    }
    reshape(t) {
      if (T.size(t) !== T.size(this.dims)) throw new Error("Invalid new shape");
      return new Q0(this.module, this.dataType, this.data, t);
    }
  }, kf = class {
    constructor(e, t, r) {
      this.module = e, this.backend = t, this.customDataOffset = 0, this.customDataSize = 0, this.adapterInfo = t.adapterInfo, this.deviceLimits = t.device.limits;
      let i = e.PTR_SIZE, n = r / e.PTR_SIZE, s = i === 4 ? "i32" : "i64";
      this.opKernelContext = Number(e.getValue(i * n++, s));
      let a = Number(e.getValue(i * n++, s));
      this.outputCount = Number(e.getValue(i * n++, s)), this.customDataOffset = Number(e.getValue(i * n++, "*")), this.customDataSize = Number(e.getValue(i * n++, s));
      let o = [];
      for (let u = 0; u < a; u++) {
        let l = Number(e.getValue(i * n++, s)), d = Number(e.getValue(i * n++, "*")), c = Number(e.getValue(i * n++, s)), p = [];
        for (let h = 0; h < c; h++) p.push(Number(e.getValue(i * n++, s)));
        o.push(new Dn(e, l, d, p));
      }
      this.inputs = o;
    }
    get kernelCustomData() {
      return this.backend.currentKernelCustomData;
    }
    get customDataBuffer() {
      return this.module.HEAPU8.subarray(this.customDataOffset, this.customDataOffset + this.customDataSize);
    }
    compute(e, t) {
      let r = t?.inputs?.map((a) => typeof a == "number" ? this.inputs[a] : a) ?? this.inputs, i = t?.outputs ?? [], n = (a, o, u) => new Dn(this.module, o, this.output(a, u), u), s = (a, o) => {
        let u = Gr(a, o);
        if (!u) throw new Error(`Unsupported data type: ${a}`);
        let l = u > 0 ? this.backend.gpuDataManager.create(u).id : 0;
        return new Dn(this.module, a, l, o);
      };
      return this.backend.run(e, r, i, n, s, this.outputCount);
    }
    output(e, t) {
      let r = this.module.stackSave();
      try {
        let i = this.module.PTR_SIZE, n = i === 4 ? "i32" : "i64", s = this.module.stackAlloc((1 + t.length) * i);
        this.module.setValue(s, t.length, n);
        for (let a = 0; a < t.length; a++) this.module.setValue(s + i * (a + 1), t[a], n);
        return this.module._JsepOutput(this.opKernelContext, e, s);
      } catch (i) {
        throw new Error(`Failed to generate kernel's output[${e}] with dims [${t}]. If you are running with pre-allocated output, please make sure the output type/dims are correct. Error: ${i}`);
      } finally {
        this.module.stackRestore(r);
      }
    }
  }, Z0 = async (e, t, r, i) => {
    let n = t.jsepInit;
    if (!n) throw new Error("Failed to initialize JSEP. The WebAssembly module is not built with JSEP support.");
    if (e === "webgpu") {
      let s = (y$(), Ns(K0)).WebGpuBackend, a = new s();
      await a.initialize(r, i), n("webgpu", [a, (o) => a.alloc(Number(o)), (o) => a.free(o), (o, u, l, d = !1) => {
        if (d) ee("verbose", () => `[WebGPU] jsepCopyGpuToGpu: src=${Number(o)}, dst=${Number(u)}, size=${Number(l)}`), a.memcpy(Number(o), Number(u));
        else {
          ee("verbose", () => `[WebGPU] jsepCopyCpuToGpu: dataOffset=${Number(o)}, gpuDataId=${Number(u)}, size=${Number(l)}`);
          let c = t.HEAPU8.subarray(Number(o >>> 0), Number(o >>> 0) + Number(l));
          a.upload(Number(u), c);
        }
      }, async (o, u, l) => {
        ee("verbose", () => `[WebGPU] jsepCopyGpuToCpu: gpuDataId=${o}, dataOffset=${u}, size=${l}`), await a.download(Number(o), () => t.HEAPU8.subarray(Number(u) >>> 0, Number(u + l) >>> 0));
      }, (o, u, l) => a.createKernel(o, Number(u), l, t.UTF8ToString(t._JsepGetNodeName(Number(u)))), (o) => a.releaseKernel(o), (o, u, l, d) => {
        ee("verbose", () => `[WebGPU] jsepRun: sessionHandle=${l}, kernel=${o}, contextDataOffset=${u}`);
        let c = new kf(t, a, Number(u));
        return a.computeKernel(Number(o), c, d);
      }, () => a.captureBegin(), () => a.captureEnd(), () => a.replay()]);
    } else {
      let s = new s2(r);
      n("webnn", [s, () => s.reserveTensorId(), (a) => s.releaseTensorId(a), async (a, o, u, l, d) => s.ensureTensor(a, o, u, l, d), (a, o) => {
        s.uploadTensor(a, o);
      }, async (a, o) => s.downloadTensor(a, o), (a, o) => s.registerMLContext(a, o), !!r.trace]);
    }
  };
}), Ef, $l, wl, hr, Sf, ao, fs, bl, vl, Hi, If, Dr, J0, e3, oo, xl, Tl, kl, t3 = I(() => {
  "use strict";
  $t(), v_(), x_(), G(), Jr(), il(), al(), Ef = (e, t) => {
    le()._OrtInit(e, t) !== 0 && ie("Can't initialize onnxruntime.");
  }, $l = async (e) => {
    Ef(e.wasm.numThreads, ls(e.logLevel));
  }, wl = async (e, t) => {
    le().asyncInit?.();
    let r = e.webgpu.adapter;
    if (t === "webgpu") {
      if (typeof navigator > "u" || !navigator.gpu) throw new Error("WebGPU is not supported in current environment");
      if (r) {
        if (typeof r.limits != "object" || typeof r.features != "object" || typeof r.requestDevice != "function") throw new Error("Invalid GPU adapter set in `env.webgpu.adapter`. It must be a GPUAdapter object.");
      } else {
        let i = e.webgpu.powerPreference;
        if (i !== void 0 && i !== "low-power" && i !== "high-performance") throw new Error(`Invalid powerPreference setting: "${i}"`);
        let n = e.webgpu.forceFallbackAdapter;
        if (n !== void 0 && typeof n != "boolean") throw new Error(`Invalid forceFallbackAdapter setting: "${n}"`);
        if (r = await navigator.gpu.requestAdapter({ powerPreference: i, forceFallbackAdapter: n }), !r) throw new Error('Failed to get GPU adapter. You may need to enable flag "--enable-unsafe-webgpu" if you are using Chrome.');
      }
    }
    if (t === "webnn" && (typeof navigator > "u" || !navigator.ml)) throw new Error("WebNN is not supported in current environment");
    {
      let i = (_$(), Ns(Y0)).init;
      t === "webgpu" && await i("webgpu", le(), e, r), t === "webnn" && await i("webnn", le(), e);
    }
  }, hr = /* @__PURE__ */ new Map(), Sf = (e) => {
    let t = le(), r = t.stackSave();
    try {
      let i = t.PTR_SIZE, n = t.stackAlloc(2 * i);
      t._OrtGetInputOutputCount(e, n, n + i) !== 0 && ie("Can't get session input/output count.");
      let s = i === 4 ? "i32" : "i64";
      return [Number(t.getValue(n, s)), Number(t.getValue(n + i, s))];
    } finally {
      t.stackRestore(r);
    }
  }, ao = (e, t) => {
    let r = le(), i = r.stackSave(), n = 0;
    try {
      let s = r.PTR_SIZE, a = r.stackAlloc(2 * s);
      r._OrtGetInputOutputMetadata(e, t, a, a + s) !== 0 && ie("Can't get session input/output metadata.");
      let o = Number(r.getValue(a, "*"));
      n = Number(r.getValue(a + s, "*"));
      let u = r.HEAP32[n / 4];
      if (u === 0) return [o, 0];
      let l = r.HEAPU32[n / 4 + 1], d = [];
      for (let c = 0; c < l; c++) {
        let p = Number(r.getValue(n + 8 + c * s, "*"));
        d.push(p !== 0 ? r.UTF8ToString(p) : Number(r.getValue(n + 8 + (c + l) * s, "*")));
      }
      return [o, u, d];
    } finally {
      r.stackRestore(i), n !== 0 && r._OrtFree(n);
    }
  }, fs = (e) => {
    let t = le(), r = t._malloc(e.byteLength);
    if (r === 0) throw new Error(`Can't create a session. failed to allocate a buffer of size ${e.byteLength}.`);
    return t.HEAPU8.set(e, r), [r, e.byteLength];
  }, bl = async (e, t) => {
    let r, i, n = le();
    Array.isArray(e) ? [r, i] = e : e.buffer === n.HEAPU8.buffer ? [r, i] = [e.byteOffset, e.byteLength] : [r, i] = fs(e);
    let s = 0, a = 0, o = 0, u = [], l = [], d = [];
    try {
      if ([a, u] = await J1(t), t?.externalData && n.mountExternalData) {
        let w = [];
        for (let b of t.externalData) {
          let v = typeof b == "string" ? b : b.path, x = typeof b == "string" ? b : b.data;
          w.push(Gs(x).then((k) => {
            n.mountExternalData(v, k);
          }));
        }
        await Promise.all(w);
      }
      for (let w of t?.executionProviders ?? []) if ((typeof w == "string" ? w : w.name) === "webnn") {
        if (n.shouldTransferToMLTensor = !1, typeof w != "string") {
          let b = w, v = b?.context, x = b?.gpuDevice, k = b?.deviceType, S = b?.powerPreference;
          v ? n.currentContext = v : x ? n.currentContext = await n.webnnCreateMLContext(x) : n.currentContext = await n.webnnCreateMLContext({ deviceType: k, powerPreference: S });
        } else n.currentContext = await n.webnnCreateMLContext();
        break;
      }
      s = await n._OrtCreateSession(r, i, a), n.webgpuOnCreateSession?.(s), s === 0 && ie("Can't create a session."), n.jsepOnCreateSession?.(), n.currentContext && (n.webnnRegisterMLContext(s, n.currentContext), n.currentContext = void 0, n.shouldTransferToMLTensor = !0);
      let [c, p] = Sf(s), h = !!t?.enableGraphCapture, f = [], y = [], _ = [], g = [], m = [];
      for (let w = 0; w < c; w++) {
        let [b, v, x] = ao(s, w);
        b === 0 && ie("Can't get an input name."), l.push(b);
        let k = n.UTF8ToString(b);
        f.push(k), _.push(v === 0 ? { name: k, isTensor: !1 } : { name: k, isTensor: !0, type: ir(v), shape: x });
      }
      for (let w = 0; w < p; w++) {
        let [b, v, x] = ao(s, w + c);
        b === 0 && ie("Can't get an output name."), d.push(b);
        let k = n.UTF8ToString(b);
        y.push(k), g.push(v === 0 ? { name: k, isTensor: !1 } : { name: k, isTensor: !0, type: ir(v), shape: x });
        {
          if (h && t?.preferredOutputLocation === void 0) {
            m.push("gpu-buffer");
            continue;
          }
          let S = typeof t?.preferredOutputLocation == "string" ? t.preferredOutputLocation : t?.preferredOutputLocation?.[k] ?? "cpu", z = n.webnnIsGraphOutput;
          if (S === "cpu" && z && z(s, k)) {
            m.push("ml-tensor-cpu-output");
            continue;
          }
          if (S !== "cpu" && S !== "cpu-pinned" && S !== "gpu-buffer" && S !== "ml-tensor") throw new Error(`Not supported preferred output location: ${S}.`);
          if (h && S !== "gpu-buffer") throw new Error(`Not supported preferred output location: ${S}. Only 'gpu-buffer' location is supported when enableGraphCapture is true.`);
          m.push(S);
        }
      }
      let $ = null;
      return m.some((w) => w === "gpu-buffer" || w === "ml-tensor" || w === "ml-tensor-cpu-output") && (o = n._OrtCreateBinding(s), o === 0 && ie("Can't create IO binding."), $ = { handle: o, outputPreferredLocations: m, outputPreferredLocationsEncoded: m.map((w) => w === "ml-tensor-cpu-output" ? "ml-tensor" : w).map((w) => Io(w)) }), hr.set(s, [s, l, d, $, h, !1]), [s, f, y, _, g];
    } catch (c) {
      throw l.forEach((p) => n._OrtFree(p)), d.forEach((p) => n._OrtFree(p)), o !== 0 && n._OrtReleaseBinding(o) !== 0 && ie("Can't release IO binding."), s !== 0 && n._OrtReleaseSession(s) !== 0 && ie("Can't release session."), c;
    } finally {
      n._free(r), a !== 0 && n._OrtReleaseSessionOptions(a) !== 0 && ie("Can't release session options."), u.forEach((c) => n._free(c)), n.unmountExternalData?.();
    }
  }, vl = (e) => {
    let t = le(), r = hr.get(e);
    if (!r) throw new Error(`cannot release session. invalid session id: ${e}`);
    let [i, n, s, a, o] = r;
    a && (o && t._OrtClearBoundOutputs(a.handle) !== 0 && ie("Can't clear bound outputs."), t._OrtReleaseBinding(a.handle) !== 0 && ie("Can't release IO binding.")), t.jsepOnReleaseSession?.(e), t.webnnOnReleaseSession?.(e), t.webgpuOnReleaseSession?.(e), n.forEach((u) => t._OrtFree(u)), s.forEach((u) => t._OrtFree(u)), t._OrtReleaseSession(i) !== 0 && ie("Can't release session."), hr.delete(e);
  }, Hi = /* @__PURE__ */ new Map(), If = 1, Dr = /* @__PURE__ */ new Map(), J0 = (e) => {
    let t = le(), r = t._malloc(e.byteLength);
    if (r === 0) throw new Error(`Can't create a LoRA adapter. failed to allocate a buffer of size ${e.byteLength}.`);
    try {
      t.HEAPU8.set(e, r);
      let i = t._OrtCreateLoraAdapter(r, e.byteLength);
      i === 0 && ie("Can't create a LoRA adapter.");
      let n = If++;
      return Hi.set(n, i), n;
    } finally {
      t._free(r);
    }
  }, e3 = (e) => {
    let t = le(), r = Hi.get(e);
    if (r === void 0) throw new Error(`cannot release LoRA adapter. invalid adapter id: ${e}`);
    if (Dr.has(e)) throw new Error(`cannot release LoRA adapter. the adapter is used by a run in progress. adapter id: ${e}`);
    t._OrtReleaseLoraAdapter(r) !== 0 && ie("Can't release LoRA adapter."), Hi.delete(e);
  }, oo = async (e, t, r, i, n, s, a = !1) => {
    if (!e) {
      t.push(0);
      return;
    }
    let o = le(), u = o.PTR_SIZE, l = e[0], d = e[1], c = e[3], p = c, h, f;
    if (l === "string" && (c === "gpu-buffer" || c === "ml-tensor")) throw new Error("String tensor is not supported on GPU.");
    if (a && c !== "gpu-buffer") throw new Error(`External buffer must be provided for input/output index ${s} when enableGraphCapture is true.`);
    if (c === "gpu-buffer") {
      let g = e[2].gpuBuffer;
      f = Gr(Fr(l), d);
      {
        let m = o.jsepRegisterBuffer;
        if (!m) throw new Error('Tensor location "gpu-buffer" is not supported without using WebGPU.');
        h = m(i, s, g, f);
      }
    } else if (c === "ml-tensor") {
      let g = e[2].mlTensor;
      f = Gr(Fr(l), d);
      let m = o.webnnRegisterMLTensor;
      if (!m) throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');
      h = m(i, g, Fr(l), d);
    } else {
      let g = e[2];
      if (Array.isArray(g)) {
        f = u * g.length, h = o._malloc(f), r.push(h);
        for (let m = 0; m < g.length; m++) {
          if (typeof g[m] != "string") throw new TypeError(`tensor data at index ${m} is not a string`);
          o.setValue(h + m * u, Rt(g[m], r), "*");
        }
      } else {
        let m = o.webnnIsGraphInput, $ = o.webnnIsGraphOutput;
        if (l !== "string" && m && $) {
          let w = o.UTF8ToString(n);
          if (m(i, w) || $(i, w)) {
            let b = Fr(l);
            f = Gr(b, d), p = "ml-tensor";
            let v = o.webnnCreateTemporaryTensor, x = o.webnnUploadTensor;
            if (!v || !x) throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');
            let k = await v(i, b, d);
            x(k, new Uint8Array(g.buffer, g.byteOffset, g.byteLength)), h = k;
          } else f = g.byteLength, h = o._malloc(f), r.push(h), o.HEAPU8.set(new Uint8Array(g.buffer, g.byteOffset, f), h);
        } else f = g.byteLength, h = o._malloc(f), r.push(h), o.HEAPU8.set(new Uint8Array(g.buffer, g.byteOffset, f), h);
      }
    }
    let y = o.stackSave(), _ = o.stackAlloc(4 * d.length);
    try {
      d.forEach((m, $) => o.setValue(_ + $ * u, m, u === 4 ? "i32" : "i64"));
      let g = o._OrtCreateTensor(Fr(l), h, f, _, d.length, Io(p));
      g === 0 && ie(`Can't create tensor for input/output. session=${i}, index=${s}.`), t.push(g);
    } finally {
      o.stackRestore(y);
    }
  }, xl = async (e, t, r, i, n, s, a = []) => {
    let o = le(), u = o.PTR_SIZE, l = hr.get(e);
    if (!l) throw new Error(`cannot run inference. invalid session id: ${e}`);
    let d = l[0], c = l[1], p = l[2], h = l[3], f = l[4], y = l[5], _ = [];
    if (a.length > 0) {
      if (h) throw new Error("LoRA adapters are not supported for a session that uses IO binding, e.g. when an output is preferred to be on GPU, or when the WebNN execution provider produces an output.");
      for (let K of a) {
        let X = Hi.get(K);
        if (X === void 0) throw new Error(`cannot run inference. invalid LoRA adapter id: ${K}`);
        _.push(X);
      }
    }
    let g = t.length, m = i.length, $ = 0, w = [], b = [], v = [], x = [], k = [], S = o.stackSave(), z = o.stackAlloc(g * u), V = o.stackAlloc(g * u), q = o.stackAlloc(m * u), H = o.stackAlloc(m * u);
    try {
      for (let C of a) Dr.set(C, (Dr.get(C) ?? 0) + 1);
      [$, w] = Q1(s, _), br("wasm prepareInputOutputTensor");
      for (let C = 0; C < g; C++) await oo(r[C], b, x, e, c[t[C]], t[C], f);
      for (let C = 0; C < m; C++) await oo(n[C], v, x, e, p[i[C]], g + i[C], f);
      vr("wasm prepareInputOutputTensor");
      for (let C = 0; C < g; C++) o.setValue(z + C * u, b[C], "*"), o.setValue(V + C * u, c[t[C]], "*");
      for (let C = 0; C < m; C++) o.setValue(q + C * u, v[C], "*"), o.setValue(H + C * u, p[i[C]], "*");
      if (h && !y) {
        let { handle: C, outputPreferredLocations: ue, outputPreferredLocationsEncoded: J } = h;
        if (c.length !== g) throw new Error(`input count from feeds (${g}) is expected to be always equal to model's input count (${c.length}).`);
        br("wasm bindInputsOutputs");
        for (let Z = 0; Z < g; Z++) {
          let A = t[Z];
          await o._OrtBindInput(C, c[A], b[Z]) !== 0 && ie(`Can't bind input[${Z}] for session=${e}.`);
        }
        for (let Z = 0; Z < m; Z++) {
          let A = i[Z];
          n[Z]?.[3] ? (k.push(v[Z]), o._OrtBindOutput(C, p[A], v[Z], 0) !== 0 && ie(`Can't bind pre-allocated output[${Z}] for session=${e}.`)) : o._OrtBindOutput(C, p[A], 0, J[A]) !== 0 && ie(`Can't bind output[${Z}] to ${ue[Z]} for session=${e}.`);
        }
        vr("wasm bindInputsOutputs"), hr.set(e, [d, c, p, h, f, !0]);
      }
      o.jsepOnRunStart?.(d), o.webnnOnRunStart?.(d);
      let K;
      h ? K = await o._OrtRunWithBinding(d, h.handle, m, q, $) : K = await o._OrtRun(d, V, z, g, H, m, q, $), K !== 0 && ie("failed to call OrtRun().");
      let X = [], j = [];
      br("wasm ProcessOutputTensor");
      for (let C = 0; C < m; C++) {
        let ue = Number(o.getValue(q + C * u, "*"));
        if (ue === v[C] || k.includes(v[C])) {
          X.push(n[C]), ue !== v[C] && o._OrtReleaseTensor(ue) !== 0 && ie("Can't release tensor.");
          continue;
        }
        let J = o.stackSave(), Z = o.stackAlloc(4 * u), A = !1, M, R = 0;
        try {
          o._OrtGetTensorData(ue, Z, Z + u, Z + 2 * u, Z + 3 * u) !== 0 && ie(`Can't access output tensor data on index ${C}.`);
          let B = u === 4 ? "i32" : "i64", ze = Number(o.getValue(Z, B));
          R = o.getValue(Z + u, "*");
          let dr = o.getValue(Z + u * 2, "*"), et = Number(o.getValue(Z + u * 3, B)), qe = [];
          for (let Fe = 0; Fe < et; Fe++) qe.push(Number(o.getValue(dr + Fe * u, B)));
          o._OrtFree(dr) !== 0 && ie("Can't free memory for tensor dims.");
          let Ne = qe.reduce((Fe, Se) => Fe * Se, 1);
          M = ir(ze);
          let zi = h?.outputPreferredLocations[i[C]];
          if (M === "string") {
            if (zi === "gpu-buffer" || zi === "ml-tensor") throw new Error("String tensor is not supported on GPU.");
            let Fe = [];
            for (let Se = 0; Se < Ne; Se++) {
              let Yt = o.getValue(R + Se * u, "*"), g3 = o.getValue(R + (Se + 1) * u, "*"), y3 = Se === Ne - 1 ? void 0 : g3 - Yt;
              Fe.push(o.UTF8ToString(Yt, y3));
            }
            X.push([M, qe, Fe, "cpu"]);
          } else if (zi === "gpu-buffer" && Ne > 0) {
            let Fe = o.jsepGetBuffer;
            if (!Fe) throw new Error('preferredLocation "gpu-buffer" is not supported without using WebGPU.');
            let Se = Fe(R), Yt = Gr(ze, Ne);
            if (Yt === void 0 || !nl(M)) throw new Error(`Unsupported data type: ${M}`);
            A = !0, X.push([M, qe, { gpuBuffer: Se, download: o.jsepCreateDownloader(Se, Yt, M), dispose: () => {
              o._OrtReleaseTensor(ue) !== 0 && ie("Can't release tensor.");
            } }, "gpu-buffer"]);
          } else if (zi === "ml-tensor" && Ne > 0) {
            let Fe = o.webnnEnsureTensor, Se = o.webnnIsGraphInputOutputTypeSupported;
            if (!Fe || !Se) throw new Error('preferredLocation "ml-tensor" is not supported without using WebNN.');
            if (Gr(ze, Ne) === void 0 || !sl(M)) throw new Error(`Unsupported data type: ${M}`);
            if (!Se(e, M, !1)) throw new Error(`preferredLocation "ml-tensor" for ${M} output is not supported by current WebNN Context.`);
            let Yt = await Fe(e, R, ze, qe, !1);
            A = !0, X.push([M, qe, { mlTensor: Yt, download: o.webnnCreateMLTensorDownloader(R, M), dispose: () => {
              o.webnnReleaseTensorId(R), o._OrtReleaseTensor(ue);
            } }, "ml-tensor"]);
          } else if (zi === "ml-tensor-cpu-output" && Ne > 0) {
            let Fe = o.webnnCreateMLTensorDownloader(R, M)(), Se = X.length;
            A = !0, j.push((async () => {
              let Yt = [Se, await Fe];
              return o.webnnReleaseTensorId(R), o._OrtReleaseTensor(ue), Yt;
            })()), X.push([M, qe, [], "cpu"]);
          } else {
            let Fe = Fs(M), Se = new Fe(Ne);
            new Uint8Array(Se.buffer, Se.byteOffset, Se.byteLength).set(o.HEAPU8.subarray(R, R + Se.byteLength)), X.push([M, qe, Se, "cpu"]);
          }
        } finally {
          o.stackRestore(J), M === "string" && R && o._free(R), A || o._OrtReleaseTensor(ue);
        }
      }
      h && !f && (o._OrtClearBoundOutputs(h.handle) !== 0 && ie("Can't clear bound outputs."), hr.set(e, [d, c, p, h, f, !1]));
      for (let [C, ue] of await Promise.all(j)) X[C][2] = ue;
      return vr("wasm ProcessOutputTensor"), X;
    } finally {
      o.webnnOnRunEnd?.(d), o.stackRestore(S), b.forEach((K) => o._OrtReleaseTensor(K)), v.forEach((K) => o._OrtReleaseTensor(K)), x.forEach((K) => o._free(K)), $ !== 0 && o._OrtReleaseRunOptions($), w.forEach((K) => o._free(K));
      for (let K of a) {
        let X = Dr.get(K) - 1;
        X === 0 ? Dr.delete(K) : Dr.set(K, X);
      }
    }
  }, Tl = (e) => {
    let t = le(), r = hr.get(e);
    if (!r) throw new Error("invalid session id");
    let i = r[0], n = t._OrtEndProfiling(i);
    n === 0 && ie("Can't get an profile file name."), t._OrtFree(n);
  }, kl = (e) => {
    let t = [];
    for (let r of e) {
      let i = r[2];
      !Array.isArray(i) && "buffer" in i && t.push(i.buffer);
    }
    return t;
  };
}), qt, wt, ni, Ki, Xi, Ln, uo, Pn, Lr, Pr, Af, r3, i3, n3, s3, a3, o3, u3, l3, d3, El = I(() => {
  "use strict";
  $t(), t3(), Jr(), tl(), al(), qt = () => !!he.wasm.proxy && typeof document < "u", ni = !1, Ki = !1, Xi = !1, Pn = /* @__PURE__ */ new Map(), Lr = (e, t) => {
    let r = Pn.get(e);
    r ? r.push(t) : Pn.set(e, [t]);
  }, Pr = () => {
    if (ni || !Ki || Xi || !wt) throw new Error("worker not ready");
  }, Af = (e) => {
    switch (e.data.type) {
      case "init-wasm":
        ni = !1, e.data.err ? (Xi = !0, uo[1](e.data.err)) : (Ki = !0, uo[0]()), Ln && (URL.revokeObjectURL(Ln), Ln = void 0);
        break;
      case "init-ep":
      case "copy-from":
      case "create":
      case "release":
      case "run":
      case "end-profiling": {
        let t = Pn.get(e.data.type);
        e.data.err ? t.shift()[1](e.data.err) : t.shift()[0](e.data.out);
        break;
      }
      default:
    }
  }, r3 = async () => {
    if (!Ki) {
      if (ni) throw new Error("multiple calls to 'initWasm()' detected.");
      if (Xi) throw new Error("previous call to 'initWasm()' failed.");
      if (ni = !0, qt()) return new Promise((e, t) => {
        wt?.terminate(), Y1().then(([r, i]) => {
          try {
            wt = i, wt.onerror = (s) => t(s), wt.onmessage = Af, uo = [e, t];
            let n = { type: "init-wasm", in: he };
            if (!n.in.wasm.wasmPaths && r) {
              let s = el();
              s && (n.in.wasm.wasmPaths = s);
            }
            wt.postMessage(n), Ln = r;
          } catch (n) {
            t(n);
          }
        }, t);
      });
      try {
        await rl(he.wasm), await $l(he), Ki = !0;
      } catch (e) {
        throw Xi = !0, e;
      } finally {
        ni = !1;
      }
    }
  }, i3 = async (e) => {
    if (qt()) return Pr(), new Promise((t, r) => {
      Lr("init-ep", [t, r]);
      let i = { type: "init-ep", in: { epName: e, env: he } };
      wt.postMessage(i);
    });
    await wl(he, e);
  }, n3 = async (e) => qt() ? (Pr(), new Promise((t, r) => {
    Lr("copy-from", [t, r]);
    let i = { type: "copy-from", in: { buffer: e } };
    wt.postMessage(i, [e.buffer]);
  })) : fs(e), s3 = async (e, t) => {
    if (qt()) {
      if (t?.preferredOutputLocation) throw new Error('session option "preferredOutputLocation" is not supported for proxy.');
      return Pr(), new Promise((r, i) => {
        Lr("create", [r, i]);
        let n = { type: "create", in: { model: e, options: { ...t } } }, s = [];
        e instanceof Uint8Array && s.push(e.buffer), wt.postMessage(n, s);
      });
    } else return bl(e, t);
  }, a3 = async (e) => {
    if (qt()) return Pr(), new Promise((t, r) => {
      Lr("release", [t, r]);
      let i = { type: "release", in: e };
      wt.postMessage(i);
    });
    vl(e);
  }, o3 = async (e) => {
    if (qt()) throw new Error("LoRA adapter is not supported for proxy.");
    let t = typeof e == "string" ? await Gs(e) : e;
    return J0(t);
  }, u3 = async (e) => {
    if (qt()) throw new Error("LoRA adapter is not supported for proxy.");
    e3(e);
  }, l3 = async (e, t, r, i, n, s, a) => {
    if (qt()) {
      if (a.length > 0) throw new Error("LoRA adapter is not supported for proxy.");
      if (r.some((o) => o[3] !== "cpu")) throw new Error("input tensor on GPU is not supported for proxy.");
      if (n.some((o) => o)) throw new Error("pre-allocated output tensor is not supported for proxy.");
      return Pr(), new Promise((o, u) => {
        Lr("run", [o, u]);
        let l = r, d = { type: "run", in: { sessionId: e, inputIndices: t, inputs: l, outputIndices: i, options: s } };
        wt.postMessage(d, kl(l));
      });
    } else return xl(e, t, r, i, n, s, a);
  }, d3 = async (e) => {
    if (qt()) return Pr(), new Promise((t, r) => {
      Lr("end-profiling", [t, r]);
      let i = { type: "end-profiling", in: e };
      wt.postMessage(i);
    });
    Tl(e);
  };
}), Sl, c3 = I(() => {
  "use strict";
  $t(), El(), Sl = class {
    async loadAdapter(e) {
      mt(), this.adapterId = await o3(e), st();
    }
    async dispose() {
      return u3(this.adapterId);
    }
  };
}), lo, Cf, p3, $$ = I(() => {
  "use strict";
  $t(), c3(), El(), G(), Ju(), al(), lo = (e, t) => {
    switch (e.location) {
      case "cpu":
        return [e.type, e.dims, e.data, "cpu"];
      case "gpu-buffer":
        return [e.type, e.dims, { gpuBuffer: e.gpuBuffer }, "gpu-buffer"];
      case "ml-tensor":
        return [e.type, e.dims, { mlTensor: e.mlTensor }, "ml-tensor"];
      default:
        throw new Error(`invalid data location: ${e.location} for ${t()}`);
    }
  }, Cf = (e) => {
    switch (e[3]) {
      case "cpu":
        return new Bt(e[0], e[2], e[1]);
      case "gpu-buffer": {
        let t = e[0];
        if (!nl(t)) throw new Error(`not supported data type: ${t} for deserializing GPU tensor`);
        let { gpuBuffer: r, download: i, dispose: n } = e[2];
        return Bt.fromGpuBuffer(r, { dataType: t, dims: e[1], download: i, dispose: n });
      }
      case "ml-tensor": {
        let t = e[0];
        if (!sl(t)) throw new Error(`not supported data type: ${t} for deserializing MLTensor tensor`);
        let { mlTensor: r, download: i, dispose: n } = e[2];
        return Bt.fromMLTensor(r, { dataType: t, dims: e[1], download: i, dispose: n });
      }
      default:
        throw new Error(`invalid data location: ${e[3]}`);
    }
  }, p3 = class {
    async fetchModelAndCopyToWasmMemory(e) {
      return n3(await Gs(e));
    }
    async loadModel(e, t) {
      mt();
      let r;
      typeof e == "string" ? r = await this.fetchModelAndCopyToWasmMemory(e) : r = e, [this.sessionId, this.inputNames, this.outputNames, this.inputMetadata, this.outputMetadata] = await s3(r, t), st();
    }
    async dispose() {
      return a3(this.sessionId);
    }
    async run(e, t, r, i = []) {
      mt();
      let n = i.map((h) => {
        if (!(h instanceof Sl)) throw new Error("LoRA adapter was not created by the WebAssembly backend.");
        return h.adapterId;
      }), s = [], a = [];
      Object.entries(e).forEach((h) => {
        let f = h[0], y = h[1], _ = this.inputNames.indexOf(f);
        if (_ === -1) throw new Error(`invalid input '${f}'`);
        s.push(y), a.push(_);
      });
      let o = [], u = [];
      Object.entries(t).forEach((h) => {
        let f = h[0], y = h[1], _ = this.outputNames.indexOf(f);
        if (_ === -1) throw new Error(`invalid output '${f}'`);
        o.push(y), u.push(_);
      });
      let l = s.map((h, f) => lo(h, () => `input "${this.inputNames[a[f]]}"`)), d = o.map((h, f) => h ? lo(h, () => `output "${this.outputNames[u[f]]}"`) : null), c = await l3(this.sessionId, a, l, u, d, r, n), p = {};
      for (let h = 0; h < c.length; h++) p[this.outputNames[u[h]]] = o[h] ?? Cf(c[h]);
      return st(), p;
    }
    startProfiling() {
    }
    endProfiling() {
      d3(this.sessionId);
    }
  };
}), h3, w$ = I(() => {
  "use strict";
  h3 = (e) => {
    if (e?.epContextDataRead) throw new Error('session option "epContextDataRead" is not supported by ONNX Runtime Web');
  };
}), f3 = {};
$n(f3, { OnnxruntimeWebAssemblyBackend: () => Fo, initializeFlags: () => No, wasmBackend: () => m3 });
var No, Fo, m3, b$ = I(() => {
  "use strict";
  $t(), c3(), El(), $$(), w$(), No = () => {
    (typeof he.wasm.initTimeout != "number" || he.wasm.initTimeout < 0) && (he.wasm.initTimeout = 0);
    let e = he.wasm.simd;
    if (typeof e != "boolean" && e !== void 0 && e !== "fixed" && e !== "relaxed" && (console.warn(`Property "env.wasm.simd" is set to unknown value "${e}". Reset it to \`false\` and ignore SIMD feature checking.`), he.wasm.simd = !1), typeof he.wasm.proxy != "boolean" && (he.wasm.proxy = !1), typeof he.wasm.trace != "boolean" && (he.wasm.trace = !1), typeof he.wasm.numThreads != "number" || !Number.isInteger(he.wasm.numThreads) || he.wasm.numThreads <= 0) if (typeof self < "u" && !self.crossOriginIsolated) he.wasm.numThreads = 1;
    else {
      let t = typeof navigator > "u" ? s_("node:os").cpus().length : navigator.hardwareConcurrency;
      he.wasm.numThreads = Math.min(4, Math.ceil((t || 1) / 2));
    }
  }, Fo = class {
    async init(e) {
      No(), await r3(), await i3(e);
    }
    async createInferenceSessionHandler(e, t) {
      h3(t);
      let r = new p3();
      return await r.loadModel(e, t), r;
    }
    async createLoraAdapterHandler(e) {
      let t = new Sl();
      return await t.loadAdapter(e), t;
    }
  }, m3 = new Fo();
});
$t();
$t();
$t();
var v$ = "1.31.1", x$ = H1;
{
  let e = (b$(), Ns(f3)).wasmBackend;
  Wr("webgpu", e, 5), Wr("webnn", e, 5), Wr("cpu", e, 10), Wr("wasm", e, 10);
}
Object.defineProperty(he.versions, "web", { value: v$, enumerable: !0 });
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */
/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */
const T$ = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  get InferenceSession() {
    return Zu;
  },
  get LoraAdapter() {
    return Qu;
  },
  get TRACE() {
    return cn;
  },
  get TRACE_EVENT_BEGIN() {
    return br;
  },
  get TRACE_EVENT_END() {
    return vr;
  },
  get TRACE_FUNC_BEGIN() {
    return mt;
  },
  get TRACE_FUNC_END() {
    return st;
  },
  get Tensor() {
    return Bt;
  },
  default: x$,
  get env() {
    return he;
  },
  get registerBackend() {
    return Wr;
  }
}, Symbol.toStringTag, { value: "Module" }));
