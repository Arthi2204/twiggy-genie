
from fastapi import FastAPI, Header, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
security = HTTPBearer()
from pydantic import BaseModel
from typing import Literal
import secrets
import json

from database import get_connection, create_tables
from seed_data import seed_data

app = FastAPI(title="Twiggy Genie")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create database tables and load seed data
create_tables()
seed_data()


# User profile structure
class UserProfile(BaseModel):
    diet: Literal["veg", "jain", "eggetarian", "nonveg"]
    allergens: list[str]
    city: str
    budget: float


# Home API
@app.get("/")
def home():
    return {
        "message": "Welcome to Twiggy Genie!",
        "status": "Backend is running"
    }


# Health API
@app.get("/health")
def health():
    return {"status": "healthy"}


# Create user profile
@app.post("/api/profile")
def create_profile(profile: UserProfile):
    return {
        "message": "User profile received",
        "profile": profile
    }


# Generate and save user token
@app.post("/api/eval/token")
def create_token(profile: UserProfile):

    token = secrets.token_urlsafe(32)

    connection = get_connection()

    connection.execute(
        """
        INSERT INTO users (token, diet, allergens, city, budget)
        VALUES (?, ?, ?, ?, ?)
        """,
        (
            token,
            profile.diet,
            json.dumps(profile.allergens),
            profile.city,
            profile.budget
        )
    )

    connection.commit()
    connection.close()

    return {"token": token}
    # Search restaurants by city
@app.get("/api/restaurants")
def search_restaurants(city: str):

    connection = get_connection()

    restaurants = connection.execute(
        """
        SELECT * FROM restaurants
        WHERE city = ? AND is_open = 1
        """,
        (city,)
    ).fetchall()

    connection.close()

    return {
        "city": city,
        "restaurants": [dict(r) for r in restaurants]
    }
    # Get menu for a restaurant


    connection = get_connection()

    dishes = connection.execute(
        """
        SELECT * FROM dishes
        WHERE restaurant_id = ?
        """,
        (restaurant_id,)
    ).fetchall()

    connection.close()

    return {
        "restaurant_id": restaurant_id,
        "menu": [dict(dish) for dish in dishes]
    }
    # Add dish to cart
    # Get menu for a restaurant
@app.get("/api/restaurants/{restaurant_id}/menu")
def get_menu(restaurant_id: str):

    connection = get_connection()

    dishes = connection.execute(
        """
        SELECT d.*
        FROM dishes d
        WHERE d.restaurant_id = ?
        AND d.id = (
            SELECT d2.id
            FROM dishes d2
            WHERE d2.restaurant_id = d.restaurant_id
            AND LOWER(TRIM(d2.name)) = LOWER(TRIM(d.name))
            ORDER BY d2.rating DESC, d2.price ASC, d2.id ASC
            LIMIT 1
        )
        ORDER BY d.name
        """,
        (restaurant_id,)
    ).fetchall()

    connection.close()

    return {
        "restaurant_id": restaurant_id,
        "menu": [dict(dish) for dish in dishes]
    }
class CartRequest(BaseModel):
    dish_id: str
    quantity: int = 1


@app.post("/api/cart/add")
def add_to_cart(
    item: CartRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    authorization = f"Bearer {credentials.credentials}"
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid token format")

    token = authorization.replace("Bearer ", "", 1)

    connection = get_connection()

    user = connection.execute(
        "SELECT * FROM users WHERE token = ?",
        (token,)
    ).fetchone()

    if not user:
        connection.close()
        raise HTTPException(status_code=401, detail="Invalid user token")

    dish = connection.execute(
        "SELECT * FROM dishes WHERE id = ?",
        (item.dish_id,)
    ).fetchone()

    if not dish:
        connection.close()
        raise HTTPException(status_code=404, detail="Dish not found")

    if item.quantity < 1:
        connection.close()
        raise HTTPException(status_code=400, detail="Quantity must be at least 1")

    connection.execute(
        """
        INSERT INTO cart_items (token, dish_id, quantity)
        VALUES (?, ?, ?)
        ON CONFLICT(token, dish_id)
        DO UPDATE SET quantity = quantity + excluded.quantity
        """,
        (token, item.dish_id, item.quantity)
    )

    connection.commit()
    connection.close()

    return {
        "message": "Item added to cart successfully",
        "dish_id": item.dish_id,
        "quantity": item.quantity
    }
    # View cart
@app.get("/api/cart")

def view_cart(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    connection = get_connection()

    user = connection.execute(
        "SELECT * FROM users WHERE token = ?",
        (token,)
    ).fetchone()

    if not user:
        connection.close()
        raise HTTPException(status_code=401, detail="Invalid user token")

    cart = connection.execute(
        """
        SELECT
            dishes.id AS dish_id,
            dishes.name,
            dishes.price,
            cart_items.quantity,
            (dishes.price * cart_items.quantity) AS subtotal
        FROM cart_items
        JOIN dishes ON cart_items.dish_id = dishes.id
        WHERE cart_items.token = ?
        """,
        (token,)
    ).fetchall()

    total = sum(item["subtotal"] for item in cart)

    connection.close()

    return {
        "items": [dict(item) for item in cart],
        "total_price": total
    }
    # Remove dish from cart
@app.delete("/api/cart/remove/{dish_id}")
def remove_from_cart(
    dish_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    connection = get_connection()

    user = connection.execute(
        "SELECT * FROM users WHERE token = ?",
        (token,)
    ).fetchone()

    if not user:
        connection.close()
        raise HTTPException(status_code=401, detail="Invalid user token")

    item = connection.execute(
        "SELECT * FROM cart_items WHERE token = ? AND dish_id = ?",
        (token, dish_id)
    ).fetchone()

    if not item:
        connection.close()
        raise HTTPException(status_code=404, detail="Item not found in cart")

    connection.execute(
        "DELETE FROM cart_items WHERE token = ? AND dish_id = ?",
        (token, dish_id)
    )

    connection.commit()
    connection.close()

    return {
        "message": "Item removed from cart successfully",
        "dish_id": dish_id
    }
# Preview order
@app.post("/api/order/preview")
def preview_order(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    connection = get_connection()

    user = connection.execute(
        "SELECT * FROM users WHERE token = ?",
        (token,)
    ).fetchone()

    if not user:
        connection.close()
        raise HTTPException(status_code=401, detail="Invalid user token")

    cart = connection.execute(
        """
        SELECT
            dishes.id AS dish_id,
            dishes.name,
            dishes.price,
            cart_items.quantity,
            (dishes.price * cart_items.quantity) AS subtotal
        FROM cart_items
        JOIN dishes ON cart_items.dish_id = dishes.id
        WHERE cart_items.token = ?
        """,
        (token,)
    ).fetchall()

    if not cart:
        connection.close()
        raise HTTPException(status_code=400, detail="Cart is empty")

    total = sum(item["subtotal"] for item in cart)

    confirmation_id = secrets.token_urlsafe(16)

    connection.execute(
        """
        INSERT INTO order_confirmations
        (confirmation_id, token, total_price, status)
        VALUES (?, ?, ?, 'pending')
        """,
        (confirmation_id, token, total)
    )

    connection.commit()
    connection.close()

    return {
        "message": "Order preview created successfully",
        "items": [dict(item) for item in cart],
        "total_price": total,
        "confirmation_id": confirmation_id,
        "status": "pending"
    }
    # Place order
class PlaceOrderRequest(BaseModel):
    confirmation_id: str


@app.post("/api/order/place")
def place_order(
    request: PlaceOrderRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    connection = get_connection()

    confirmation = connection.execute(
        """
        SELECT * FROM order_confirmations
        WHERE confirmation_id = ? AND token = ?
        """,
        (request.confirmation_id, token)
    ).fetchone()

    if not confirmation:
        connection.close()
        raise HTTPException(status_code=404, detail="Confirmation not found")

    if confirmation["status"] != "pending":
        connection.close()
        raise HTTPException(status_code=400, detail="Order already processed")

    connection.execute(
        """
        UPDATE order_confirmations
        SET status = 'confirmed'
        WHERE confirmation_id = ?
        """,
        (request.confirmation_id,)
    )

    connection.execute(
        "DELETE FROM cart_items WHERE token = ?",
        (token,)
    )

    connection.commit()
    connection.close()

    return {
        "message": "Order placed successfully",
        "confirmation_id": request.confirmation_id,
        "status": "confirmed"
    }
    # Track order
@app.get("/api/order/track/{confirmation_id}")
def track_order(
    confirmation_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    connection = get_connection()

    order = connection.execute(
        """
        SELECT * FROM order_confirmations
        WHERE confirmation_id = ? AND token = ?
        """,
        (confirmation_id, token)
    ).fetchone()

    connection.close()

    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    return {
        "confirmation_id": order["confirmation_id"],
        "total_price": order["total_price"],
        "status": order["status"]
    }
    # Cancel order
@app.post("/api/order/cancel/{confirmation_id}")
def cancel_order(
    confirmation_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    connection = get_connection()

    order = connection.execute(
        """
        SELECT * FROM order_confirmations
        WHERE confirmation_id = ? AND token = ?
        """,
        (confirmation_id, token)
    ).fetchone()

    if not order:
        connection.close()
        raise HTTPException(status_code=404, detail="Order not found")

    if order["status"] != "confirmed":
        connection.close()
        raise HTTPException(status_code=400, detail="Order cannot be cancelled")

    connection.execute(
        """
        UPDATE order_confirmations
        SET status = 'cancelled'
        WHERE confirmation_id = ?
        """,
        (confirmation_id,)
    )

    connection.commit()
    connection.close()

    return {
        "message": "Order cancelled successfully",
        "confirmation_id": confirmation_id,
        "status": "cancelled"
    }
