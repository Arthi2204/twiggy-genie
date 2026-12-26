


import json
from pathlib import Path
from database import get_connection


def seed_data():
    base_dir = Path(__file__).resolve().parent

    with open(base_dir / "restaurants.json", "r", encoding="utf-8") as file:
        restaurants = json.load(file)

    with open(base_dir / "dishes.json", "r", encoding="utf-8") as file:
        dishes = json.load(file)

    connection = get_connection()

    try:
        # UPDATE existing restaurants and INSERT new restaurants
        for r in restaurants:
            connection.execute("""
                INSERT INTO restaurants (
                    id, name, city, cuisine, description,
                    lat, lng, rating, open_hours, is_open, price_band
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

                ON CONFLICT(id) DO UPDATE SET
                    name = excluded.name,
                    city = excluded.city,
                    cuisine = excluded.cuisine,
                    description = excluded.description,
                    lat = excluded.lat,
                    lng = excluded.lng,
                    rating = excluded.rating,
                    open_hours = excluded.open_hours,
                    is_open = excluded.is_open,
                    price_band = excluded.price_band
            """, (
                r["id"],
                r["name"],
                r["city"],
                r["cuisine"],
                r.get("description", ""),
                r.get("lat"),
                r.get("lng"),
                float(r.get("rating", 4.0)),
                r.get("open_hours", ""),
                int(r.get("is_open", True)),
                r.get("price_band", "medium")
            ))

        # UPDATE existing dishes and INSERT new dishes
        for d in dishes:
            rating = float(d.get("rating", 4.0))
            rating = max(3.5, min(5.0, rating))

            connection.execute("""
                INSERT INTO dishes (
                    id, restaurant_id, name, veg_type,
                    jain_friendly, spice_level, allergens,
                    price, prep_minutes, rating
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

                ON CONFLICT(id) DO UPDATE SET
                    restaurant_id = excluded.restaurant_id,
                    name = excluded.name,
                    veg_type = excluded.veg_type,
                    jain_friendly = excluded.jain_friendly,
                    spice_level = excluded.spice_level,
                    allergens = excluded.allergens,
                    price = excluded.price,
                    prep_minutes = excluded.prep_minutes,
                    rating = excluded.rating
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
                rating
            ))

        connection.commit()

        print("Twiggy Genie data inserted and updated successfully!")
        print(f"Restaurants processed: {len(restaurants)}")
        print(f"Dishes processed: {len(dishes)}")

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    seed_data()
