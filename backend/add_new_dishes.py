import json
import shutil
from pathlib import Path
from datetime import datetime
from database import get_connection

BASE = Path(__file__).resolve().parent
DATA_FILE = BASE / "extra_dishes.json"
DB_FILE = BASE / "twiggy.db"


def main():
    if not DATA_FILE.exists():
        print("ERROR: extra_dishes.json not found")
        return

    with open(DATA_FILE, "r", encoding="utf-8") as f:
        dishes = json.load(f)

    if not isinstance(dishes, list):
        print("ERROR: JSON must contain a list")
        return

    connection = get_connection()

    try:
        existing_ids = {
            row["id"] for row in connection.execute(
                "SELECT id FROM dishes"
            ).fetchall()
        }

        restaurant_ids = {
            row["id"] for row in connection.execute(
                "SELECT id FROM restaurants"
            ).fetchall()
        }

        valid = []
        skipped = []

        for dish in dishes:
            required = [
                "id", "restaurant_id", "name",
                "veg_type", "price"
            ]

            if not all(dish.get(k) is not None for k in required):
                skipped.append((dish.get("name"), "Missing field"))
                continue

            if dish["id"] in existing_ids:
                skipped.append((dish["name"], "Duplicate ID"))
                continue

            if dish["restaurant_id"] not in restaurant_ids:
                skipped.append((dish["name"], "Restaurant not found"))
                continue

            if dish["veg_type"] not in ("veg", "nonveg"):
                skipped.append((dish["name"], "Invalid veg_type"))
                continue

            valid.append(dish)
            existing_ids.add(dish["id"])

        print("\n--- DISH PREVIEW ---")
        print("Total:", len(dishes))
        print("Ready to add:", len(valid))
        print("Skipped:", len(skipped))

        for dish in valid:
            print("+", dish["name"], "|", dish["restaurant_id"])

        if not valid:
            print("No new dishes to add.")
            return

        confirm = input("\nType ADD to continue: ").strip()

        if confirm != "ADD":
            print("Cancelled. Database unchanged.")
            return

        backup = BASE / (
            "twiggy_backup_" +
            datetime.now().strftime("%Y%m%d_%H%M%S") +
            ".db"
        )
        shutil.copy2(DB_FILE, backup)
        print("Backup:", backup.name)

        for d in valid:
            connection.execute("""
                INSERT INTO dishes (
                    id, restaurant_id, name, veg_type,
                    jain_friendly, spice_level, allergens,
                    price, prep_minutes, rating
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                d["id"],
                d["restaurant_id"],
                d["name"],
                d["veg_type"],
                int(d.get("jain_friendly", False)),
                d.get("spice_level", 2),
                json.dumps(d.get("allergens", [])),
                d["price"],
                d.get("prep_minutes", 15),
                d.get("rating", 4.0)
            ))

        connection.commit()
        print("\nSUCCESS:", len(valid), "dishes added!")

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    main()