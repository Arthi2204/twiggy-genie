import json
from pathlib import Path

file = Path("dishes.json")

with open(file, "r", encoding="utf-8") as f:
    dishes = json.load(f)

backup = Path("dishes_before_new_items.json")
backup.write_text(json.dumps(dishes, indent=2), encoding="utf-8")

new_dishes = [
    {
        "id": "D9001",
        "restaurant_id": "R003",
        "name": "Crispy Chilli Potato",
        "veg_type": "veg",
        "jain_friendly": False,
        "spice_level": 3,
        "allergens": ["soy"],
        "price": 220,
        "prep_minutes": 15,
        "rating": 4.5
    },
    {
        "id": "D9002",
        "restaurant_id": "R003",
        "name": "Burnt Garlic Noodles",
        "veg_type": "veg",
        "jain_friendly": False,
        "spice_level": 2,
        "allergens": ["gluten", "soy"],
        "price": 240,
        "prep_minutes": 18,
        "rating": 4.6
    },
    {
        "id": "D9003",
        "restaurant_id": "R003",
        "name": "Paneer Chilli",
        "veg_type": "veg",
        "jain_friendly": False,
        "spice_level": 3,
        "allergens": ["dairy", "soy"],
        "price": 230,
        "prep_minutes": 20,
        "rating": 4.5
    }
]

existing_ids = {d["id"] for d in dishes}
existing_names = {
    (d["restaurant_id"], d["name"].strip().lower())
    for d in dishes
}

added = 0

for dish in new_dishes:
    key = (dish["restaurant_id"], dish["name"].strip().lower())

    if dish["id"] not in existing_ids and key not in existing_names:
        dishes.append(dish)
        added += 1

with open(file, "w", encoding="utf-8") as f:
    json.dump(dishes, f, indent=2, ensure_ascii=False)

print("New dishes added:", added)
print("Total dishes:", len(dishes))
print("Backup created:", backup)