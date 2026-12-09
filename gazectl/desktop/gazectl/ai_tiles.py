"""AI action tiles: "what does the user probably want to do on this screen?"

Gaze typing runs at roughly 5-15 words per minute and every click costs a 1 s dwell
plus aiming. If one look at a tile labelled "Reply to Mum" replaces six precise
looks, that is the product. The model gets a screenshot plus the list of clickable
elements with IDs, and must answer with element IDs - never pixel coordinates -
because IDs map to exact element positions while model-guessed pixels drift.

Privacy: this module is only ever called when the user deliberately opens the AI
tiles. Camera frames never come here; only a screenshot of the screen.
"""
from __future__ import annotations

import base64
import io
import json
from dataclasses import dataclass

from .snapping import Target

ACTION_KINDS = ["click", "type", "scroll_down", "scroll_up", "back", "speak"]

TILE_SCHEMA = {
    "type": "object",
    "properties": {
        "tiles": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "label": {"type": "string", "description": "2-5 words, what the user achieves"},
                    "action": {"type": "string", "enum": ACTION_KINDS},
                    "element_id": {"type": "string", "description": "id from the element list, or empty"},
                    "text": {"type": "string", "description": "text to type or speak, else empty"},
                    "risky": {"type": "boolean", "description": "true if it sends, pays, deletes, calls or posts"},
                },
                "required": ["label", "action", "element_id", "text", "risky"],
                "additionalProperties": False,
            },
        }
    },
    "required": ["tiles"],
    "additionalProperties": False,
}

REPLY_SCHEMA = {
    "type": "object",
    "properties": {"replies": {"type": "array", "items": {"type": "string"}}},
    "required": ["replies"],
    "additionalProperties": False,
}

PLAN_SCHEMA = {
    "type": "object",
    "properties": {
        "summary": {"type": "string", "description": "one short sentence the user confirms, e.g. 'Pay Mum $20 by PayNow'"},
        "steps": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "action": {"type": "string", "enum": ["click", "type"]},
                    "element_id": {"type": "string"},
                    "text": {"type": "string", "description": "text to type, else empty"},
                },
                "required": ["action", "element_id", "text"],
                "additionalProperties": False,
            },
        },
        "possible": {"type": "boolean", "description": "false if the request can't be done on this screen"},
    },
    "required": ["summary", "steps", "possible"],
    "additionalProperties": False,
}

SYSTEM = """You help a person who controls their computer ONLY with their eyes \
(for example ALS, stroke or spinal cord injury). Every selection costs them effort, so \
propose the 4 to 6 actions they most likely want next on the current screen, most likely first.

Rules:
- Use only element ids from the provided list for click/type actions. Never invent ids.
- Prefer actions that finish a whole goal in one step (e.g. type a full reply into the \
message box) over tiny steps.
- 'type' puts `text` into the element given by element_id (an editable field).
- 'speak' says `text` aloud for people in the room; use it when captions show someone asked the user something.
- Mark risky=true for anything that sends a message, pays, deletes, calls, books or posts.
- Labels are 2-5 plain words a tired person can read in under a second."""


@dataclass
class Tile:
    label: str
    action: str
    element_id: str
    text: str
    risky: bool


def screenshot_jpeg(max_width: int = 1280) -> bytes:
    import mss
    from PIL import Image
    with mss.mss() as s:
        shot = s.grab(s.monitors[1])
        img = Image.frombytes("RGB", shot.size, shot.rgb)
    if img.width > max_width:
        # Downscale: full-res 4K screenshots cost ~4x the tokens and add seconds of
        # latency without improving which button the model picks.
        img = img.resize((max_width, int(img.height * max_width / img.width)))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=70)
    return buf.getvalue()


def _element_lines(targets: list[Target], limit: int = 250) -> str:
    lines = []
    for t in targets[:limit]:
        role = t.payload.get("role") or t.payload.get("type") or ""
        edit = " editable" if t.payload.get("editable") or "Edit" in role else ""
        lines.append(f'{t.id} | {role}{edit} | "{t.label}" | at {int(t.x)},{int(t.y)} {int(t.w)}x{int(t.h)}')
    return "\n".join(lines) or "(no element list available - only click ids you see listed; prefer scroll/back/speak)"


class AIClient:
    def __init__(self, model: str) -> None:
        import anthropic
        # Zero-arg client: picks up ANTHROPIC_API_KEY or an `ant auth login` profile.
        self.client = anthropic.Anthropic()
        self.model = model

    def _ask(self, content: list, schema: dict, max_tokens: int = 4000) -> dict:
        r = self.client.beta.messages.create(
            model=self.model,
            max_tokens=max_tokens,
            system=SYSTEM,
            messages=[{"role": "user", "content": content}],
            # effort low: the user is staring at a spinner; this is a recognition task,
            # not deep reasoning, and low effort cuts latency substantially.
            output_config={"effort": "low", "format": {"type": "json_schema", "schema": schema}},
            # If a safety classifier declines (e.g. a medical screenshot misread),
            # retry on a fallback model server-side instead of leaving the user stuck.
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
        )
        if r.stop_reason == "refusal":
            raise RuntimeError("The AI declined this screen.")
        text = next(b.text for b in r.content if b.type == "text")
        return json.loads(text)

    def suggest_tiles(self, targets: list[Target], page: dict, captions: list[str], typed: str = "") -> list[Tile]:
        img = base64.standard_b64encode(screenshot_jpeg()).decode()
        ctx = [f"Page: {page.get('title', '')} {page.get('url', '')}".strip()]
        if captions:
            ctx.append("Recent speech in the room (captions): " + " | ".join(captions[-5:]))
        if typed:
            ctx.append(f"Text the user has typed so far: {typed}")
        content = [
            {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": img}},
            {"type": "text", "text": "\n".join(ctx) + "\n\nClickable elements (id | role | label | position):\n"
                                     + _element_lines(targets)},
        ]
        data = self._ask(content, TILE_SCHEMA)
        ids = {t.id for t in targets}
        tiles = []
        for d in data.get("tiles", [])[:6]:
            # Guard: a hallucinated id must never become a click somewhere random.
            if d["action"] in ("click", "type") and d["element_id"] not in ids:
                continue
            tiles.append(Tile(**d))
        return tiles

    def plan_command(self, said: str, targets: list[Target], page: dict) -> dict:
        """Spoken command -> concrete steps on the current screen, for the user to confirm.

        Text only (element list, no screenshot): this runs while the user waits, and the
        element list is what the steps must reference anyway, so the image would add
        latency and tokens without changing the plan. The final payment/send click is
        never auto-run: the controller hands it to the gaze slider / blink confirm.
        """
        prompt = (f"The user said: \"{said}\"\nPage: {page.get('title', '')} {page.get('url', '')}\n"
                  "Plan the clicks and typing on THIS screen that carry it out, in order, using only ids "
                  "from the list. Fill fields with exactly what the user said (names, amounts). "
                  "If it needs another screen first, plan only up to the click that gets there. "
                  "If it can't be done here, set possible=false and say why in summary.\n\n"
                  "Clickable elements (id | role | label | position):\n" + _element_lines(targets))
        data = self._ask([{"type": "text", "text": prompt}], PLAN_SCHEMA, 2000)
        ids = {t.id for t in targets}
        # Same guard as tiles: a hallucinated id must never become a click.
        data["steps"] = [st for st in data.get("steps", []) if st["element_id"] in ids][:8]
        return data

    def suggest_replies(self, conversation: str, typed: str, captions: list[str]) -> list[str]:
        # tools/reply_eval.py (20 labelled messages, Dec 2026): the old "varied (yes / no /
        # question / longer)" wording matched the wanted answer on 17/19, missing the
        # second option of "now or later?" and a concrete request when help is offered;
        # this one matched 19/19 on the same messages.
        prompt = ("Suggest 4 short replies the user might want to send or say, in their voice, "
                  "first person, plain words. Make the 4 cover DIFFERENT answers: if the message "
                  "offers choices (A or B), give one reply for each choice; if it is a yes/no question, "
                  "one clear yes and one clear no; if it offers help, one reply with a concrete request "
                  "(a visit, a call, bringing something); always one warm reply. Keep each under 12 words. ")
        if conversation:
            prompt += f"\nVisible conversation:\n{conversation[-3000:]}"
        if captions:
            prompt += "\nWhat people in the room just said: " + " | ".join(captions[-5:])
        if typed:
            prompt += f"\nThe user has started typing: '{typed}'. Complete it in each suggestion."
        return self._ask([{"type": "text", "text": prompt}], REPLY_SCHEMA, 2000).get("replies", [])[:4]
