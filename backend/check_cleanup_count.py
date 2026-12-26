import json
import re
from pathlib import Path
from collections import defaultdict

BASE = Path(__file__).resolve().parent

with open(BASE / "dishes.json", encoding="utf-8") as f:
    dishes = json.load(f)

groups = defaultdict(list)

for dish in dishes:
    name = dish["name"].strip()
    match = re.search(r"\(([^()]*)\)\s*$", name)

    variant = match.group(1).lower().strip() if match else ""
    base_name = re.sub(r"\s*\([^()]*\)\s*$", "", name).strip().lower()

    groups[(dish["restaurant_id"], base_name)].append(
        (dish, variant)
    )

kept = defaultdict(list)

for (restaurant_id, base_name), items in groups.items():
    allowed = [
        item for item in items
        if item[1] in ("regular", "large", "half", "full")
    ]

    if allowed:
        selected = allowed
    else:
        plain = [item for item in items if item[1] == ""]
        selected = plain[:1]

    for dish, variant in selected:
        kept[restaurant_id].append(dish)

print("CLEANUP PREVIEW")
print("Original dishes:", len(dishes))
print("Remaining dishes:", sum(len(v) for v in kept.values()))

print("\nREPLACEMENTS NEEDED:")
for rid in sorted(kept):
    count = len(kept[rid])
    print(rid, "Kept:", count, "Need:", max(0, 30-count))

print("\nNO FILES OR DATABASE CHANGED.")