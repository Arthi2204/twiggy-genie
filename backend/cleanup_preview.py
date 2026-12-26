import json
import re
from pathlib import Path
from collections import defaultdict

BASE = Path(__file__).resolve().parent

with open(BASE / "dishes.json", encoding="utf-8") as f:
    dishes = json.load(f)

groups = defaultdict(list)

def normalize(name):
    name = name.lower().strip()
    name = re.sub(r"\b(regular|large|special|combo|half|full)\b", "", name)
    name = re.sub(r"\s+", " ", name)
    return name.strip()

for dish in dishes:
    key = (dish["restaurant_id"], normalize(dish["name"]))
    groups[key].append(dish)

print("TOTAL DISHES:", len(dishes))
print("DUPLICATE GROUPS:", sum(1 for v in groups.values() if len(v) > 1))

print("\nDUPLICATE PREVIEW:")
for key, items in groups.items():
    if len(items) > 1:
        print("\nRestaurant:", key[0], "| Base dish:", key[1])
        for item in items:
            print(" ", item["id"], "-", item["name"])
            report = []

for key, items in groups.items():
    if len(items) > 1:
        report.append({
            "restaurant_id": key[0],
            "base_dish": key[1],
            "dishes": [
                {"id": x["id"], "name": x["name"]}
                for x in items
            ]
        })

(BASE / "duplicate_report.json").write_text(
    json.dumps(report, indent=2, ensure_ascii=False),
    encoding="utf-8"
)

print("REPORT CREATED: duplicate_report.json")

print("\nNO DATABASE CHANGES.")