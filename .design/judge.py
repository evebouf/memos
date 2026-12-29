"""Design judge: scores one screen (desktop + optional phone screenshot) against the repo's DESIGN.md and .design/rules.json.
Adapted from the Bookface v2 judge. Works with any OpenAI-compatible endpoint:
  JUDGE_BASE_URL (default https://api.openai.com/v1), JUDGE_API_KEY (or OPENAI_API_KEY), JUDGE_MODEL.
Usage: python3 .design/judge.py out.json desktop.png [phone.png]
Score = passes / (passes + fails) * 100."""
import base64, json, os, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RULES = json.load(open(os.path.join(HERE, "rules.json")))
SPEC = open(os.path.join(ROOT, "DESIGN.md")).read()
PRODUCT = os.environ.get("JUDGE_PRODUCT", "Memos")
MODEL = os.environ.get("JUDGE_MODEL", "gpt-5")
BASE = os.environ.get("JUDGE_BASE_URL", "https://api.openai.com/v1").rstrip("/")
KEY = os.environ.get("JUDGE_API_KEY") or os.environ.get("OPENAI_API_KEY", "")
SCHEMA = {"type": "object", "additionalProperties": False, "required": ["rules", "overall"], "properties": {
    "rules": {"type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["id", "verdict", "reason", "fix"], "properties": {
        "id": {"type": "string", "enum": [r["id"] for r in RULES]},
        "verdict": {"type": "string", "enum": ["pass", "fail", "not_applicable"]},
        "reason": {"type": "string"}, "fix": {"type": "string"}}}},
    "overall": {"type": "object", "additionalProperties": False, "required": ["accept", "reason"], "properties": {
        "accept": {"type": "boolean"}, "reason": {"type": "string"}}}}}


def img(path):
    return {"type": "image_url", "image_url": {"url": "data:image/png;base64," + base64.b64encode(open(path, "rb").read()).decode()}}


def build(shots):
    rules = "\n".join(f"- {r['id']}: {r['rule']}" for r in RULES)
    content = [{"type": "text", "text": f"You are a senior product designer reviewing a {PRODUCT} screen against its written design spec. The spec describes the product's OWN design language: judge consistency with it and real breakage, not any outside brand or taste.\n\nThe spec, DESIGN.md:\n{SPEC}\n\nThe screen follows: a desktop screenshot (1440 wide), then a phone screenshot (390 wide) when given."}]
    content += [img(s) for s in shots]
    content.append({"type": "text", "text": "Judge each rule from what renders, the way a designer would. Use not_applicable only when the screen has nothing the rule is about. "
                    "For each fail give a one-line concrete fix (empty string when it passes). Then say whether you would accept this screen as on-spec as it is.\n\nRules:\n" + rules})
    return {"model": MODEL, "messages": [{"role": "user", "content": content}],
            "response_format": {"type": "json_schema", "json_schema": {"name": "review", "strict": True, "schema": SCHEMA}}}


def call(body):
    r = subprocess.run(["curl", "-sS", "--max-time", "600", BASE + "/chat/completions", "-H", "Authorization: Bearer " + KEY,
                        "-H", "content-type: application/json", "--data-binary", "@-"], input=json.dumps(body), capture_output=True, text=True)
    return json.loads(r.stdout)


def score(result):
    v = [r["verdict"] for r in result["rules"]]
    p, f = v.count("pass"), v.count("fail")
    return round(100 * p / (p + f)) if p + f else 100


def main():
    out, *shots = sys.argv[1:]
    body = build(shots)
    for attempt in range(4):
        try:
            resp = call(body)
            result = json.loads(resp["choices"][0]["message"]["content"])
            break
        except Exception as e:
            if attempt == 3:
                raise
            print(f"retry: {str(e)[:200]} {str(resp)[:300] if 'resp' in dir() else ''}", file=sys.stderr)
            time.sleep(8 * (attempt + 1))
    result["score"] = score(result)
    result["_model"] = resp.get("model", MODEL)
    result["_shots"] = [os.path.basename(s) for s in shots]
    json.dump(result, open(out, "w"), indent=2)
    print(out, result["score"])


if __name__ == "__main__":
    main()
