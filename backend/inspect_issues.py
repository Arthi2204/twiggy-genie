import sqlite3
from pathlib import Path

DB = Path(__file__).resolve().parent / "twiggy.db"
conn = sqlite3.connect(DB)
cur = conn.cursor()

print("DUPLICATE SAMPLE")

cur.execute("""
SELECT restaurant_id, LOWER(TRIM(name)), COUNT(*)
FROM dishes
GROUP BY restaurant_id, LOWER(TRIM(name))
HAVING COUNT(*) > 1
LIMIT 30
""")

for row in cur.fetchall():
    print(row)

print("\nCLASSIFICATION SAMPLE")

cur.execute("""
SELECT id, restaurant_id, name, veg_type
FROM dishes
WHERE LOWER(veg_type) NOT IN ('veg', 'non-veg', 'egg')
LIMIT 40
""")

for row in cur.fetchall():
    print(row)

conn.close()