import json
import re
from pathlib import Path
from collections import defaultdict

BASE = Path(__file__).resolve().parent

with open(BASE / "dishes.json", encoding="utf-8") as f:
    dishes = json.load(f)

def image_category(name):
    name = name.lower()

    categories = {
        "biryani": ["biryani"],
        "dosa": ["dosa"],
        "idli": ["idli"],
        "rice": ["rice", "pulao"],
        "chicken": ["chicken"],
        "mutton": ["mutton", "lamb"],
        "seafood": ["fish", "prawn", "crab", "seafood"],
        "dessert": ["cake", "ice cream", "gulab jamun", "halwa"],
        "bread": ["naan", "roti", "parotta", "chapati"],
        "snack": ["vada", "samosa", "pakora"],
        "beverage": ["coffee", "tea", "juice", "milkshake"]
    }

    for category, words in categories.items():
        if any(word in name for word in words):
            return category

    return "indian-food"

category_counts = defaultdict(int)

for dish in dishes:
    category = image_category(dish.get("name", ""))
    category_counts[category] += 1

print("TOTAL DISHES:", len(dishes))
print("TOTAL CATEGORY COUNT:", sum(category_counts.values()))

if sum(category_counts.values()) == len(dishes):
    print("STATUS: CORRECT")
else:
    print("STATUS: MISMATCH")