

import json
from pathlib import Path
from database import get_connection


def seed_data():
    BASE_DIR = Path(__file__).resolve().parent

    with open(BASE_DIR / "restaurants.json", "r", encoding="utf-8") as file:
        restaurants = json.load(file)

    with open(BASE_DIR / "dishes.json", "r", encoding="utf-8") as file:
        dishes = json.load(file)

    connection = get_connection()

    restaurant_count = connection.execute(
        "SELECT COUNT(*) FROM restaurants"
    ).fetchone()[0]

    if restaurant_count == 0:
        for r in restaurants:
            connection.execute("""
                INSERT OR REPLACE INTO restaurants
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                r["id"], r["name"], r["city"], r["cuisine"],
                r["description"], r["lat"], r["lng"], r["rating"],
                r["open_hours"], int(r["is_open"]), r["price_band"]
            ))

        for d in dishes:
            connection.execute("""
                INSERT OR REPLACE INTO dishes
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                d["id"], d["restaurant_id"], d["name"], d["veg_type"],
                int(d["jain_friendly"]), d["spice_level"],
                json.dumps(d["allergens"]), d["price"],
                d["prep_minutes"], d["rating"]
            ))

        connection.commit()

    connection.close()
