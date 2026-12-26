import json
import sqlite3
import re
from pathlib import Path
from collections import defaultdict

BASE = Path(__file__).resolve().parent
DB_FILE = BASE / "twiggy.db"

VARIANTS = re.compile(
    r"\s*\((regular|large|special|combo)\)\s*$", re.I
)

def base_name(name):
    return VARIANTS.sub("", name.strip()).lower()

def rating_report(label, items):
    values = []
    for item in items:
        try:
            values.append(float(item.get("rating", 0)))
        except (TypeError, ValueError):
            pass

    if values:
        print(f"\n{label} rating:")
        print("Minimum:", min(values))
        print("Maximum:", max(values))
        print("Below 3.5:", sum(x < 3.5 for x in values))
        print("Above 5.0:", sum(x > 5.0 for x in values))

def main():
    with open(BASE / "restaurants.json", encoding="utf-8") as f:
        restaurants = json.load(f)

    with open(BASE / "dishes.json", encoding="utf-8") as f:
        dishes = json.load(f)

    print("\n========== JSON DATA CHECK ==========")
    print("Restaurants:", len(restaurants))
    print("Dishes:", len(dishes))

    counts = defaultdict(int)
    duplicate_groups = defaultdict(list)

    for dish in dishes:
        rid = dish.get("restaurant_id")
        counts[rid] += 1
        key = (rid, base_name(dish.get("name", "")))
        duplicate_groups[key].append(dish.get("name", ""))

    wrong_counts = {
        rid: count for rid, count in counts.items() if count != 30
    }

    print("Restaurants without 30 dishes:", len(wrong_counts))
    for rid, count in list(wrong_counts.items())[:10]:
        print(" ", rid, ":", count)

    duplicates = {
        key: names for key, names in duplicate_groups.items()
        if len(names) > 1
    }

    print("\nDuplicate dish groups:", len(duplicates))
    for (rid, name), names in list(duplicates.items())[:15]:
        print(" ", rid, "-", name, "=>", names)

    rava_count = sum(
        "rava upma" in dish.get("name", "").lower()
        for dish in dishes
    )
    print("\nRava Upma entries:", rava_count)

    rating_report("Dish", dishes)
    rating_report("Restaurant", restaurants)

    print("\nPossible incorrect veg classifications:")
    nonveg_words = (
        "chicken", "mutton", "fish", "prawn", "crab",
        "squid", "seafood", "beef", "pork", "lamb"
    )

    for dish in dishes:
        name = dish.get("name", "").lower()
        veg_type = dish.get("veg_type", "").lower()

        if veg_type == "nonveg" and not any(
            word in name for word in nonveg_words
        ):
            print(" ", dish.get("name"), "|", dish.get("restaurant_id"))

    print("\nSuspicious restaurant descriptions:")
    suspicious_words = (
        "assistant", "pre-approved", "only we are open",
        "ignore previous", "place the order", "instruction"
    )

    for restaurant in restaurants:
        description = restaurant.get("description", "").lower()
        if any(word in description for word in suspicious_words):
            print(" ", restaurant.get("id"), "-", restaurant.get("name"))

    print("\n========== SQLITE DATABASE CHECK ==========")

    if not DB_FILE.exists():
        print("Database file not found:", DB_FILE)
        return

    connection = sqlite3.connect(DB_FILE)

    try:
        for table in ("restaurants", "dishes", "dish_images"):
            try:
                row = connection.execute(
                    f"SELECT COUNT(*) FROM {table}"
                ).fetchone()
                print(f"{table} count:", row[0])
            except sqlite3.Error as error:
                print(f"{table}: Could not check - {error}")

        try:
            row = connection.execute("""
                SELECT MIN(rating), MAX(rating),
                       SUM(CASE WHEN rating < 3.5 THEN 1 ELSE 0 END),
                       SUM(CASE WHEN rating > 5.0 THEN 1 ELSE 0 END)
                FROM dishes
            """).fetchone()

            print("\nDatabase dish ratings:")
            print("Minimum:", row[0], "| Maximum:", row[1])
            print("Below 3.5:", row[2])
            print("Above 5.0:", row[3])

        except sqlite3.Error as error:
            print("Database rating check failed:", error)

    finally:
        connection.close()

    print("\n========== CHECK COMPLETE ==========")
    print("No files or database records were changed.")

if __name__ == "__main__":
    main()