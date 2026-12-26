
import json
import sqlite3
import re
import os
from pathlib import Path
from collections import defaultdict

BASE = Path(__file__).resolve().parent

# Reuse the cuisine-specific dish pools from your existing file.
from fix_menu_data import DISH_POOLS

RESTAURANTS_FILE = BASE / "restaurants.json"
DISHES_FILE = BASE / "dishes.json"
DATABASE_FILE = BASE / "twiggy.db"

VARIANTS = re.compile(
    r"\s*(?:\((?:regular|large|special)\)|"
    r"[- ](?:regular|large|special))\s*$",
    re.IGNORECASE
)

NONVEG_WORDS = [
    "chicken", "mutton", "fish", "prawn", "crab", "squid",
    "lobster", "seafood", "beef", "pork", "keema", "lamb"
]

EGG_WORDS = ["egg", "omelette", "omlette", "anda"]

def normalize(name):
    return " ".join(str(name).strip().lower().split())

def base_name(name):
    return normalize(VARIANTS.sub("", str(name).strip()))

def classify(name, old_type):
    n = normalize(name)

    # Explicit vegetarian keema is an exception.
    if "veg keema" in n or "soya keema" in n:
        return "veg"

    if any(word in n for word in NONVEG_WORDS):
        return "nonveg"

    if any(word in n for word in EGG_WORDS):
        return "egg"

    # Preserve existing classification for ambiguous dishes.
    old = normalize(old_type)
    if old in ("veg", "nonveg", "egg"):
        return old

    return "veg"

def main():
    with open(RESTAURANTS_FILE, encoding="utf-8") as f:
        restaurants = json.load(f)

    with open(DISHES_FILE, encoding="utf-8") as f:
        dishes = json.load(f)

    if len(restaurants) != 120 or len(dishes) != 3600:
        raise ValueError("Expected 120 restaurants and 3600 dishes.")

    restaurant_map = {str(r["id"]): r for r in restaurants}
    grouped = defaultdict(list)

    for dish in dishes:
        grouped[str(dish["restaurant_id"])].append(dish)

    replacements = []
    category_changes = []
    used_counts = defaultdict(set)

    for rid, restaurant in restaurant_map.items():
        menu = grouped[rid]

        if len(menu) != 30:
            raise ValueError(f"{rid}: expected 30 dishes, got {len(menu)}")

        cuisine = normalize(restaurant.get("cuisine", "south indian"))
        pool = DISH_POOLS.get(cuisine, DISH_POOLS["south indian"])

        used = set()
        duplicate_rows = []

        for dish in menu:
            name = str(dish["name"]).strip()
            key = base_name(name)

            if "rava upma" in key or key in used:
                duplicate_rows.append(dish)
            else:
                used.add(key)

        candidates = [
            name for name in pool
            if base_name(name) not in used
            and "rava upma" not in normalize(name)
            and not VARIANTS.search(name)
        ]

        if len(candidates) < len(duplicate_rows):
            raise ValueError(
                f"{rid}: insufficient replacement dishes for {cuisine}"
            )

        for dish, new_name in zip(duplicate_rows, candidates):
            replacements.append(
                (rid, dish["name"], new_name)
            )
            dish["name"] = new_name
            used.add(base_name(new_name))

        for dish in menu:
            old_type = dish.get("veg_type", "veg")
            new_type = classify(dish["name"], old_type)

            if normalize(old_type) != new_type:
                category_changes.append(
                    (rid, dish["name"], old_type, new_type)
                )

            dish["veg_type"] = new_type

            try:
                rating = float(dish.get("rating", 4.0))
            except (ValueError, TypeError):
                rating = 4.0

            dish["rating"] = round(min(5.0, max(3.5, rating)), 1)

    # Validate before writing anything.
    for rid, menu in grouped.items():
        keys = [base_name(d["name"]) for d in menu]

        if len(menu) != 30 or len(set(keys)) != 30:
            raise ValueError(f"Duplicate or incorrect menu in {rid}")

        if any("rava upma" in normalize(d["name"]) for d in menu):
            raise ValueError(f"Rava Upma found in {rid}")

    print("\n========== CORRECTION PREVIEW ==========")
    print("Restaurants:", len(restaurants))
    print("Total dishes:", len(dishes))
    print("Dish replacements:", len(replacements))
    print("Category corrections:", len(category_changes))

    print("\nREPLACEMENT EXAMPLES:")
    for rid, old, new in replacements[:25]:
        print(f"{rid}: {old} -> {new}")

    print("\nCATEGORY CORRECTION EXAMPLES:")
    for rid, name, old, new in category_changes[:25]:
        print(f"{rid}: {name}: {old} -> {new}")

    print("\nPREVIEW ONLY. No files or database changed.")
    print("========================================")
    print("If the proposed replacements look correct,")
    print("review them before applying changes.")

if __name__ == "__main__":
    main()
