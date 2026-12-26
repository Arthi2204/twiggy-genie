
from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Literal
import secrets
import json

from database import get_connection, create_tables
from seed_data import seed_data


app = FastAPI(title="Twiggy Genie")
security = HTTPBearer()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


create_tables()
seed_data()


# -------------------------
# REQUEST MODELS
# -------------------------

class UserProfile(BaseModel):
    diet: Literal["veg", "jain", "eggetarian", "nonveg"]
    allergens: list[str] = []
    city: str
    budget: float = Field(gt=0)


class CartRequest(BaseModel):
    dish_id: str
    quantity: int = Field(default=1, ge=1)


class PlaceOrderRequest(BaseModel):
    confirmation_id: str


class ReviewRequest(BaseModel):
    dish_id: str
    reviewer_name: str = "Guest"
    rating: float = Field(ge=1, le=5)
    review_text: str = Field(min_length=2, max_length=500)


# -------------------------
# HELPER FUNCTIONS
# -------------------------

def get_user(token, connection):
    user = connection.execute(
        "SELECT * FROM users WHERE token = ?",
        (token,)
    ).fetchone()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid user token")

    return user


def validate_dish_for_user(dish, user):
    diet = user["diet"]
    dish_type = (dish["veg_type"] or "").lower()

    if diet == "veg" and dish_type != "veg":
        raise HTTPException(
            status_code=403,
            detail="This dish does not match your vegetarian preference"
        )

    if diet == "jain" and not dish["jain_friendly"]:
        raise HTTPException(
            status_code=403,
            detail="This dish is not marked Jain-friendly"
        )

    if diet == "eggetarian" and dish_type == "nonveg":
        raise HTTPException(
            status_code=403,
            detail="Non-vegetarian dishes are not allowed for this profile"
        )

    user_allergens = {
        item.lower()
        for item in json.loads(user["allergens"] or "[]")
    }

    dish_allergens = {
        item.lower()
        for item in json.loads(dish["allergens"] or "[]")
    }

    matched = user_allergens.intersection(dish_allergens)

    if matched:
        raise HTTPException(
            status_code=403,
            detail="Dish contains your selected allergen: " + ", ".join(sorted(matched))
        )


def active_offer_join():
    return """
        LEFT JOIN dish_offers o
        ON d.id = o.dish_id
        AND o.is_active = 1
        AND (o.starts_at IS NULL OR date(o.starts_at) <= date('now'))
        AND (o.ends_at IS NULL OR date(o.ends_at) >= date('now'))
    """


def cart_query():
    return """
        SELECT
            d.id AS dish_id,
            d.name,
            COALESCE(o.original_price, d.price) AS original_price,
            COALESCE(o.offer_price, d.price) AS price,
            o.offer_label,
            di.image_url,
            ci.quantity,
            (COALESCE(o.offer_price, d.price) * ci.quantity) AS subtotal
        FROM cart_items ci
        JOIN dishes d ON ci.dish_id = d.id
        LEFT JOIN dish_images di ON d.id = di.dish_id
        LEFT JOIN dish_offers o
            ON d.id = o.dish_id
            AND o.is_active = 1
            AND (o.starts_at IS NULL OR date(o.starts_at) <= date('now'))
            AND (o.ends_at IS NULL OR date(o.ends_at) >= date('now'))
        WHERE ci.token = ?
    """


# -------------------------
# HOME AND HEALTH
# -------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to Twiggy Genie!",
        "status": "Backend is running"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


# -------------------------
# USER PROFILE AND TOKEN
# -------------------------

@app.post("/api/profile")
def create_profile(profile: UserProfile):
    return {
        "message": "User profile received",
        "profile": profile
    }


@app.post("/api/eval/token")
def create_token(profile: UserProfile):
    token = secrets.token_urlsafe(32)
    connection = get_connection()

    try:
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

    finally:
        connection.close()

    return {"token": token}


# -------------------------
# RESTAURANT SEARCH
# -------------------------

@app.get("/api/restaurants")
def search_restaurants(city: str):
    connection = get_connection()

    try:
        restaurants = connection.execute(
            """
            SELECT *
            FROM restaurants
            WHERE LOWER(city) = LOWER(?)
            AND is_open = 1
            ORDER BY rating DESC
            """,
            (city,)
        ).fetchall()

        return {
            "city": city,
            "restaurants": [dict(r) for r in restaurants]
        }

    finally:
        connection.close()


# -------------------------
# RESTAURANT MENU
# -------------------------

@app.get("/api/restaurants/{restaurant_id}/menu")
def get_menu(restaurant_id: str):
    connection = get_connection()

    try:
        restaurant = connection.execute(
            "SELECT id FROM restaurants WHERE id = ?",
            (restaurant_id,)
        ).fetchone()

        if not restaurant:
            raise HTTPException(status_code=404, detail="Restaurant not found")

        dishes = connection.execute(
            """
            SELECT
                d.*,
                di.image_url,
                COALESCE(o.original_price, d.price) AS original_price,
                o.offer_price,
                o.offer_label,
                COALESCE(o.offer_price, d.price) AS display_price,
                (
                    SELECT COUNT(*)
                    FROM reviews rv
                    WHERE rv.dish_id = d.id
                ) AS review_count
            FROM dishes d
            LEFT JOIN dish_images di ON d.id = di.dish_id
            LEFT JOIN dish_offers o
                ON d.id = o.dish_id
                AND o.is_active = 1
                AND (o.starts_at IS NULL OR date(o.starts_at) <= date('now'))
                AND (o.ends_at IS NULL OR date(o.ends_at) >= date('now'))
            WHERE d.restaurant_id = ?
            ORDER BY d.name
            """,
            (restaurant_id,)
        ).fetchall()

        return {
            "restaurant_id": restaurant_id,
            "menu": [dict(dish) for dish in dishes]
        }

    finally:
        connection.close()


# -------------------------
# ADD TO CART
# -------------------------

@app.post("/api/cart/add")
def add_to_cart(
    item: CartRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    connection = get_connection()

    try:
        user = get_user(token, connection)

        dish = connection.execute(
            "SELECT * FROM dishes WHERE id = ?",
            (item.dish_id,)
        ).fetchone()

        if not dish:
            raise HTTPException(status_code=404, detail="Dish not found")

        validate_dish_for_user(dish, user)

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

        return {
            "message": "Item added to cart successfully",
            "dish_id": item.dish_id,
            "quantity": item.quantity
        }

    finally:
        connection.close()


# -------------------------
# VIEW CART
# -------------------------

@app.get("/api/cart")
def view_cart(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    connection = get_connection()

    try:
        get_user(token, connection)

        cart = connection.execute(
            cart_query(),
            (token,)
        ).fetchall()

        total = sum(item["subtotal"] for item in cart)

        return {
            "items": [dict(item) for item in cart],
            "total_price": round(total, 2)
        }

    finally:
        connection.close()


# -------------------------
# REMOVE FROM CART
# -------------------------

@app.delete("/api/cart/remove/{dish_id}")
def remove_from_cart(
    dish_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    connection = get_connection()

    try:
        get_user(token, connection)

        item = connection.execute(
            """
            SELECT * FROM cart_items
            WHERE token = ? AND dish_id = ?
            """,
            (token, dish_id)
        ).fetchone()

        if not item:
            raise HTTPException(
                status_code=404,
                detail="Item not found in cart"
            )

        connection.execute(
            """
            DELETE FROM cart_items
            WHERE token = ? AND dish_id = ?
            """,
            (token, dish_id)
        )

        connection.commit()

        return {
            "message": "Item removed from cart successfully",
            "dish_id": dish_id
        }

    finally:
        connection.close()


# -------------------------
# CUSTOMER REVIEWS
# -------------------------

@app.get("/api/dishes/{dish_id}/reviews")
def get_reviews(dish_id: str):
    connection = get_connection()

    try:
        dish = connection.execute(
            "SELECT id FROM dishes WHERE id = ?",
            (dish_id,)
        ).fetchone()

        if not dish:
            raise HTTPException(status_code=404, detail="Dish not found")

        reviews = connection.execute(
            """
            SELECT reviewer_name, rating, review_text,
                   helpful_count, is_demo, created_at
            FROM reviews
            WHERE dish_id = ?
            ORDER BY id DESC
            """,
            (dish_id,)
        ).fetchall()

        return {
            "dish_id": dish_id,
            "reviews": [dict(review) for review in reviews]
        }

    finally:
        connection.close()


@app.post("/api/reviews")
def add_review(
    review: ReviewRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    connection = get_connection()

    try:
        get_user(token, connection)

        dish = connection.execute(
            "SELECT id FROM dishes WHERE id = ?",
            (review.dish_id,)
        ).fetchone()

        if not dish:
            raise HTTPException(status_code=404, detail="Dish not found")

        connection.execute(
            """
            INSERT INTO reviews (
                dish_id, reviewer_name, rating,
                review_text, is_demo
            )
            VALUES (?, ?, ?, ?, 0)
            """,
            (
                review.dish_id,
                review.reviewer_name,
                review.rating,
                review.review_text
            )
        )

        connection.commit()

        return {"message": "Review submitted successfully"}

    finally:
        connection.close()


# -------------------------
# ORDER PREVIEW
# -------------------------

@app.post("/api/order/preview")
def preview_order(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    connection = get_connection()

    try:
        get_user(token, connection)

        cart = connection.execute(
            cart_query(),
            (token,)
        ).fetchall()

        if not cart:
            raise HTTPException(status_code=400, detail="Cart is empty")

        total = round(sum(item["subtotal"] for item in cart), 2)

        confirmation_id = secrets.token_urlsafe(16)

        connection.execute(
            """
            INSERT INTO order_confirmations (
                confirmation_id, token, total_price, status
            )
            VALUES (?, ?, ?, 'pending')
            """,
            (confirmation_id, token, total)
        )

        connection.commit()

        return {
            "message": "Order preview created successfully",
            "items": [dict(item) for item in cart],
            "total_price": total,
            "confirmation_id": confirmation_id,
            "status": "pending",
            "requires_confirmation": True
        }

    finally:
        connection.close()


# -------------------------
# PLACE ORDER
# -------------------------

@app.post("/api/order/place")
def place_order(
    request: PlaceOrderRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    connection = get_connection()

    try:
        get_user(token, connection)

        confirmation = connection.execute(
            """
            SELECT * FROM order_confirmations
            WHERE confirmation_id = ? AND token = ?
            """,
            (request.confirmation_id, token)
        ).fetchone()

        if not confirmation:
            raise HTTPException(
                status_code=404,
                detail="Confirmation not found"
            )

        if confirmation["status"] != "pending":
            raise HTTPException(
                status_code=400,
                detail="Order already processed"
            )

        connection.execute(
            """
            UPDATE order_confirmations
            SET status = 'confirmed'
            WHERE confirmation_id = ? AND token = ?
            """,
            (request.confirmation_id, token)
        )

        connection.execute(
            "DELETE FROM cart_items WHERE token = ?",
            (token,)
        )

        connection.commit()

        return {
            "message": "Order placed successfully",
            "confirmation_id": request.confirmation_id,
            "status": "confirmed"
        }

    finally:
        connection.close()


# -------------------------
# TRACK ORDER
# -------------------------

@app.get("/api/order/track/{confirmation_id}")
def track_order(
    confirmation_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    connection = get_connection()

    try:
        get_user(token, connection)

        order = connection.execute(
            """
            SELECT * FROM order_confirmations
            WHERE confirmation_id = ? AND token = ?
            """,
            (confirmation_id, token)
        ).fetchone()

        if not order:
            raise HTTPException(status_code=404, detail="Order not found")

        return {
            "confirmation_id": order["confirmation_id"],
            "total_price": order["total_price"],
            "status": order["status"]
        }

    finally:
        connection.close()


# -------------------------
# CANCEL ORDER
# -------------------------

@app.post("/api/order/cancel/{confirmation_id}")
def cancel_order(
    confirmation_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    connection = get_connection()

    try:
        get_user(token, connection)

        order = connection.execute(
            """
            SELECT * FROM order_confirmations
            WHERE confirmation_id = ? AND token = ?
            """,
            (confirmation_id, token)
        ).fetchone()

        if not order:
            raise HTTPException(status_code=404, detail="Order not found")

        if order["status"] != "confirmed":
            raise HTTPException(
                status_code=400,
                detail="Order cannot be cancelled"
            )

        connection.execute(
            """
            UPDATE order_confirmations
            SET status = 'cancelled'
            WHERE confirmation_id = ? AND token = ?
            """,
            (confirmation_id, token)
        )

        connection.commit()

        return {
            "message": "Order cancelled successfully",
            "confirmation_id": confirmation_id,
            "status": "cancelled"
        }

    finally:
        connection.close()
