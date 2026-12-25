
import json
from pathlib import Path
from backend.database import get_connection

# Get the seed_data folder path
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR

# Load restaurant data
with open(DATA_DIR / "restaurants.json", "r", encoding="utf-8") as file:
    restaurants = json.load(file)

# Load dish data
with open(DATA_DIR / "dishes.json", "r", encoding="utf-8") as file:
    dishes = json.load(file)

connection = get_connection()

# Insert restaurants
for r in restaurants:
    connection.execute("""
        INSERT OR REPLACE INTO restaurants
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        r["id"], r["name"], r["city"], r["cuisine"],
        r["description"], r["lat"], r["lng"], r["rating"],
        r["open_hours"], int(r["is_open"]), r["price_band"]
    ))

# Insert dishes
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

print("Restaurants and dishes imported successfully!")
print("Restaurants:", len(restaurants))
print("Dishes:", len(dishes))
