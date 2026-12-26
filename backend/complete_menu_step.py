import json
import os
import re
import shutil

RESTAURANT_FILE = "restaurants.json"
DISH_FILE = "dishes.json"
BACKUP_FILE = "dishes_before_cheesy_fries.json"

with open(RESTAURANT_FILE, "r", encoding="utf-8") as f:
    restaurants = json.load(f)

with open(DISH_FILE, "r", encoding="utf-8") as f:
    dishes = json.load(f)

# Check whether dish already exists
existing = [
    d for d in dishes
    if d.get("name", "").strip().lower() == "cheesy chicken fries"
]

if existing:
    print("Cheesy Chicken Fries already exists.")
    for d in existing:
        print(d["id"], d["restaurant_id"])
else:
    # Find restaurants that already serve chicken dishes
    candidates = []

    preferred = [
        "fast food", "grill", "american",
        "continental", "burger", "fried", "snacks"
    ]

    for r in restaurants:
        rid = r["id"]
        cuisine = str(r.get("cuisine", "")).lower()

        chicken_count = sum(
            1 for d in dishes
            if d.get("restaurant_id") == rid
            and "chicken" in d.get("name", "").lower()
        )

        if chicken_count > 0:
            cuisine_score = sum(
                1 for word in preferred if word in cuisine
            )

            candidates.append(
                (cuisine_score, chicken_count, r)
            )

    if not candidates:
        print("No suitable chicken restaurant found.")
    else:
        candidates.sort(
            key=lambda x: (x[0], x[1]),
            reverse=True
        )

        _, _, selected = candidates[0]

        # Generate a unique dish ID
        numbers = []

        for d in dishes:
            match = re.search(r"(\d+)$", str(d.get("id", "")))
            if match:
                numbers.append(int(match.group(1)))

        next_id = max(numbers, default=0) + 1
        new_id = f"D{next_id:04d}"

        # Create backup without overwriting an old backup
        if not os.path.exists(BACKUP_FILE):
            shutil.copy2(DISH_FILE, BACKUP_FILE)

        new_dish = {
            "id": new_id,
            "restaurant_id": selected["id"],
            "name": "Cheesy Chicken Fries",
            "veg_type": "non-veg",
            "jain_friendly": False,
            "spice_level": 3,
            "allergens": ["milk"],
            "price": 249,
            "prep_minutes": 15,
            "rating": 4.5
        }

        dishes.append(new_dish)

        with open(DISH_FILE, "w", encoding="utf-8") as f:
            json.dump(
                dishes, f,
                indent=2,
                ensure_ascii=False
            )

        print("\nNEW DISH ADDED SUCCESSFULLY")
        print("Dish ID:", new_id)
        print("Restaurant:", selected["name"])
        print("Restaurant ID:", selected["id"])
        print("City:", selected.get("city"))
        print("Cuisine:", selected.get("cuisine"))

print("\nTOTAL DISHES:", len(dishes))
print("TOTAL RESTAURANTS:", len(restaurants))