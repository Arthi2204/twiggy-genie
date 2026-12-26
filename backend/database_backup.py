import sqlite3
from pathlib import Path


def get_connection():
    db_path = Path(__file__).resolve().parent / "twiggy.db"

    connection = sqlite3.connect(db_path)
    connection.row_factory = sqlite3.Row

    return connection


def create_tables():
    connection = get_connection()

    # Users table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            token TEXT UNIQUE NOT NULL,
            diet TEXT NOT NULL,
            allergens TEXT NOT NULL,
            city TEXT NOT NULL,
            budget REAL NOT NULL
        )
    """)

    # Restaurants table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS restaurants (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            city TEXT NOT NULL,
            cuisine TEXT NOT NULL,
            description TEXT,
            lat REAL,
            lng REAL,
            rating REAL,
            open_hours TEXT,
            is_open INTEGER,
            price_band INTEGER
        )
    """)

    # Dishes table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS dishes (
            id TEXT PRIMARY KEY,
            restaurant_id TEXT NOT NULL,
            name TEXT NOT NULL,
            veg_type TEXT NOT NULL,
            jain_friendly INTEGER,
            spice_level INTEGER,
            allergens TEXT,
            price REAL,
            prep_minutes INTEGER,
            rating REAL,
            FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
        )
    """)
    # Customer reviews table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            dish_id TEXT NOT NULL,
            reviewer_name TEXT NOT NULL,
            rating REAL NOT NULL CHECK(rating >= 1 AND rating <= 5),
            review_text TEXT NOT NULL,
            helpful_count INTEGER DEFAULT 0,
            is_demo INTEGER DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (dish_id) REFERENCES dishes(id)
        )
    """)
    # Cart items table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS cart_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            token TEXT NOT NULL,
            dish_id TEXT NOT NULL,
            quantity INTEGER NOT NULL DEFAULT 1,
            UNIQUE(token, dish_id)
        )
    """)

    # Order confirmations table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS order_confirmations (
            confirmation_id TEXT PRIMARY KEY,
            token TEXT NOT NULL,
            total_price REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending'
        )
    """)

    connection.commit()
    connection.close()