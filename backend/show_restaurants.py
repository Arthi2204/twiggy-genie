import json

with open("restaurants.json", "r", encoding="utf-8") as f:
    data = json.load(f)

for r in data:
    print(
        r["id"],
        "|",
        r["name"],
        "|",
        r["city"],
        "|",
        r.get("cuisine")
    )