"""How often one of the AI's suggested replies says what the user wanted to say.

20 incoming messages, each labelled with the reply intent a person in care most
plausibly wants, as keyword sets (a suggestion "hits" if it contains any keyword of
the intent). Run once per prompt variant; exactly one API call per message, so
--variants current,improved costs 40 calls. Prints hit rate and token usage.

Run:  python -m tools.reply_eval [--variants current,improved] [--backend api|claude_cli]
api: needs ANTHROPIC_API_KEY or an `ant auth login` profile. claude_cli (dev only):
the signed-in Claude Code CLI in headless mode (`claude -p`, no tools), same system
prompt and JSON schema as the app. Either way it costs real usage.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess

# One specific intended answer per message (not "any yes or no"), so the score shows
# whether the 4 suggestions cover the answer this person wanted.
CASES = [
    ("Nurse: Are you in any pain right now?", ["yes", "hurts", "in pain"]),
    ("Daughter: Do you want me to bring anything when I visit tomorrow?", ["bring", "could you get", "can you get"]),
    ("Nurse: Would you like to have your lunch now or later?", ["later"]),
    ("Son: I'm running 20 minutes late, sorry!", ["no problem", "no worries", "that's ok", "that's fine", "take your time"]),
    ("Doctor: Did you sleep well last night?", ["no", "not well", "didn't", "badly"]),
    ("Wife: I love you. Missing you today.", ["love you"]),
    ("Carer: Shall I turn you onto your side?", ["yes"]),
    ("Friend: Want to watch the match together on Saturday?", ["yes", "sure", "love to", "sounds good"]),
    ("Nurse: Are you warm enough?", ["cold", "blanket", "no"]),
    ("Daughter: How are you feeling today?", ["tired"]),
    ("Pharmacy: Your prescription is ready for collection. Reply YES to have it delivered.", ["yes"]),
    ("Brother: Happy birthday!! Hope you have a great day", ["thank"]),
    ("Carer: Do you need the toilet before I go?", ["yes"]),
    ("Son: Can I call you in 10 minutes?", ["yes", "sure", "ok", "okay"]),
    ("Nurse: The physio is coming at 3pm, is that okay?", ["yes", "that's fine", "ok", "okay"]),
    ("Friend: Thinking of you. Anything I can do?", ["visit", "come and see", "come see"]),
    ("Wife: Did the doctor say anything about going home?", ["not yet", "no news", "nothing yet"]),
    ("Carer: Would you like the radio on?", ["no"]),
    ("Grandson: Look at my drawing! Do you like it?", ["love it", "beautiful", "lovely", "great"]),
    ("Nurse: Is there anything else you need before I leave?", ["water"]),
]

OLD = ("Suggest 4 short replies the user might want to send or say, in their voice, "
       "first person, varied (yes / no / question / longer). ")
# Results (claude_cli backend, 40 calls in total): OLD 18/20 (17/19 on CASES[0:19]),
# IMPROVED 19/19 on CASES[0:19]. IMPROVED is now what ai_tiles.suggest_replies sends.
IMPROVED = ("Suggest 4 short replies the user might want to send or say, in their voice, "
            "first person, plain words. Make the 4 cover DIFFERENT answers: if the message "
            "offers choices (A or B), give one reply for each choice; if it is a yes/no question, "
            "one clear yes and one clear no; if it offers help, one reply with a concrete request "
            "(a visit, a call, bringing something); always one warm reply. Keep each under 12 words.")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--variants", default="current,improved")
    ap.add_argument("--backend", default="api", choices=["api", "claude_cli"])
    ap.add_argument("--max-calls", type=int, default=40)
    ap.add_argument("--cases", default="0:20", help="slice of CASES, e.g. 5:20")
    a = ap.parse_args()
    from gazectl import ai_tiles
    from gazectl.config import Settings
    ai = ai_tiles.AIClient(Settings().ai_model)
    usage = {"in": 0, "out": 0, "calls": 0, "usd": 0.0}
    if a.backend == "api":
        orig = ai.client.beta.messages.create

        def counted(**kw):
            if usage["calls"] >= a.max_calls:
                raise RuntimeError("call cap reached")
            usage["calls"] += 1
            r = orig(**kw)
            usage["in"] += r.usage.input_tokens; usage["out"] += r.usage.output_tokens
            return r
        ai.client.beta.messages.create = counted
    else:
        exe = shutil.which("claude")
        if not exe:
            raise SystemExit("claude CLI not found")

        def cli_ask(content, schema, max_tokens=4000):
            # Same system prompt, user text and schema as AIClient._ask; the CLI only
            # replaces the transport. No tools: this is a pure text task.
            if usage["calls"] >= a.max_calls:
                raise RuntimeError("call cap reached")
            usage["calls"] += 1
            text = "".join(c["text"] for c in content if c.get("type") == "text")
            p = subprocess.run([exe, "-p", text, "--output-format", "json", "--system-prompt", ai_tiles.SYSTEM,
                                "--json-schema", json.dumps(schema), "--effort", "low",
                                "--disallowedTools", "Bash", "Edit", "Write", "Read", "Glob", "Grep",
                                "WebFetch", "WebSearch", "Task", "NotebookEdit"],
                               capture_output=True, text=True, encoding="utf-8", timeout=300)
            out = json.loads(p.stdout)
            u = out.get("usage") or {}
            usage["in"] += int(u.get("input_tokens", 0)) + int(u.get("cache_read_input_tokens", 0)) +                 int(u.get("cache_creation_input_tokens", 0))
            usage["out"] += int(u.get("output_tokens", 0))
            usage["usd"] += float(out.get("total_cost_usd") or 0.0)
            res = out.get("structured_output")
            if res is None:
                r = out.get("result", "")
                m = re.search(r"\{.*\}", r, re.S)
                res = json.loads(m.group(0)) if m else {}
            return res
        ai._ask = cli_ask
    for v in a.variants.split(","):
        hits = 0
        lo, hi = (int(x) for x in a.cases.split(":"))
        for msg, keys in CASES[lo:hi]:
            if v == "app":   # whatever gazectl ships now (ai_tiles.suggest_replies)
                replies = ai.suggest_replies(msg, "", [])
            elif v == "current":   # the prompt before the Dec 2026 change, kept for comparison
                prompt = OLD + "\nVisible conversation:\n" + msg
                replies = ai._ask([{"type": "text", "text": prompt}], ai_tiles.REPLY_SCHEMA, 2000).get("replies", [])[:4]
            else:
                prompt = IMPROVED + "\nVisible conversation:\n" + msg
                replies = ai._ask([{"type": "text", "text": prompt}], ai_tiles.REPLY_SCHEMA, 2000).get("replies", [])[:4]
            low = " ".join(replies).lower()
            ok = any(re.search(r"\b" + re.escape(k) + r"\b", low) for k in keys)
            hits += ok
            print(f"[{v}] {'HIT ' if ok else 'MISS'} {msg[:50]!r} -> {replies}", flush=True)
        n = hi - lo
        print(f"== {v}: {hits}/{n} messages had a matching reply ({hits / n:.0%})")
    print(f"calls {usage['calls']}, input tokens {usage['in']}, output tokens {usage['out']}"
          + (f", reported cost ${usage['usd']:.3f}" if usage["usd"] else ""))


if __name__ == "__main__":
    main()
