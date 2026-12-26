
import sqlite3
from pathlib import Path


def get_connection():
    db_path = Path(__file__).resolve().parent / "twiggy.db"
    connection = sqlite3.connect(db_path)
    connection.row_factory = sqlite3.Row
    return connection


def create_tables():
    connection = get_connection()

    try:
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
                is_open INTEGER DEFAULT 1,
                price_band TEXT
            )
        """)

        # Dishes table
        connection.execute("""
            CREATE TABLE IF NOT EXISTS dishes (
                id TEXT PRIMARY KEY,
                restaurant_id TEXT NOT NULL,
                name TEXT NOT NULL,
                veg_type TEXT,
                jain_friendly INTEGER DEFAULT 0,
                spice_level INTEGER,
                allergens TEXT,
                price REAL NOT NULL,
                prep_minutes INTEGER,
                rating REAL,
                FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
            )
        """)

        # Dish images table
        connection.execute("""
            CREATE TABLE IF NOT EXISTS dish_images (
                dish_id TEXT PRIMARY KEY,
                image_url TEXT NOT NULL UNIQUE,
                FOREIGN KEY (dish_id) REFERENCES dishes(id)
            )
        """)

        # Dish-specific offers
        connection.execute("""
            CREATE TABLE IF NOT EXISTS dish_offers (
                dish_id TEXT PRIMARY KEY,
                original_price REAL NOT NULL,
                offer_price REAL NOT NULL,
                offer_label TEXT NOT NULL,
                starts_at TEXT,
                ends_at TEXT,
                is_active INTEGER DEFAULT 1,
                FOREIGN KEY (dish_id) REFERENCES dishes(id)
            )
        """)

        # General and festival offers
        connection.execute("""
            CREATE TABLE IF NOT EXISTS offers (
                id TEXT PRIMARY KEY,
                restaurant_id TEXT,
                title TEXT NOT NULL,
                description TEXT,
                offer_type TEXT NOT NULL,
                discount_percent REAL DEFAULT 0,
                starts_at TEXT,
                ends_at TEXT,
                is_active INTEGER DEFAULT 1,
                FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
            )
        """)

        # Customer reviews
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

        # Cart items
        connection.execute("""
            CREATE TABLE IF NOT EXISTS cart_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                token TEXT NOT NULL,
                dish_id TEXT NOT NULL,
                quantity INTEGER NOT NULL DEFAULT 1,
                UNIQUE(token, dish_id),
                FOREIGN KEY (token) REFERENCES users(token),
                FOREIGN KEY (dish_id) REFERENCES dishes(id)
            )
        """)

        # Order confirmations
        connection.execute("""
            CREATE TABLE IF NOT EXISTS order_confirmations (
                confirmation_id TEXT PRIMARY KEY,
                token TEXT NOT NULL,
                total_price REAL NOT NULL,
                status TEXT NOT NULL,
                FOREIGN KEY (token) REFERENCES users(token)
            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_dishes_restaurant
            ON dishes(restaurant_id)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_reviews_dish
            ON reviews(dish_id)
        """)

        connection.commit()

    finally:
        connection.close()
