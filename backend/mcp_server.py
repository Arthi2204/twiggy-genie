import json
from mcp.server import MCPServer
from database import get_connection

mcp = MCPServer("Twiggy Genie")


# 1. SEARCH RESTAURANTS
@mcp.tool()
def search_restaurants(city: str) -> dict:
    """Search open restaurants in a given city."""
    connection = get_connection()
    try:
        restaurants = connection.execute(
            """
            SELECT id, name, city, cuisine, description,
                   rating, open_hours, price_band
            FROM restaurants
            WHERE LOWER(city) = LOWER(?) AND is_open = 1
            """,
            (city,)
        ).fetchall()

        return {
            "success": True,
            "city": city,
            "total_restaurants": len(restaurants),
            "restaurants": [dict(r) for r in restaurants]
        }
    except Exception as error:
        return {"success": False, "error": str(error)}
    finally:
        connection.close()


# 2. GET MENU
@mcp.tool()
def get_menu(restaurant_id: str) -> dict:
    """Get all dishes available at a restaurant."""
    connection = get_connection()
    try:
        restaurant = connection.execute(
            "SELECT id, name, city FROM restaurants WHERE id = ?",
            (restaurant_id,)
        ).fetchone()

        if not restaurant:
            return {"success": False, "error": "Restaurant not found"}

        dishes = connection.execute(
            """
            SELECT id, name, veg_type, price, rating,
                   spice_level, prep_minutes
            FROM dishes WHERE restaurant_id = ?
            """,
            (restaurant_id,)
        ).fetchall()

        return {
            "success": True,
            "restaurant": dict(restaurant),
            "total_dishes": len(dishes),
            "menu": [dict(d) for d in dishes]
        }
    except Exception as error:
        return {"success": False, "error": str(error)}
    finally:
        connection.close()


# 3. ADD TO CART

@mcp.tool()
def add_to_cart(token: str, dish_id: str, quantity: int = 1) -> dict:
    """Add a dish to cart after validating user diet and allergens."""

    if quantity < 1:
        return {"success": False, "error": "Quantity must be at least 1"}

    connection = get_connection()

    try:
        user = connection.execute(
            "SELECT token, diet, allergens FROM users WHERE token = ?",
            (token,)
        ).fetchone()

        if not user:
            return {"success": False, "error": "Invalid user token"}

        dish = connection.execute(
            """
            SELECT id, name, price, veg_type, jain_friendly, allergens
            FROM dishes
            WHERE id = ?
            """,
            (dish_id,)
        ).fetchone()

        if not dish:
            return {"success": False, "error": "Dish not found"}

        # DIET GUARDRAILS
        diet = (user["diet"] or "").lower()
        dish_type = (dish["veg_type"] or "").lower()

        if diet == "veg" and dish_type != "veg":
            return {
                "success": False,
                "error": "This dish does not match your vegetarian preference"
            }

        if diet == "jain" and not dish["jain_friendly"]:
            return {
                "success": False,
                "error": "This dish is not marked Jain-friendly"
            }

        if diet == "eggetarian" and dish_type == "nonveg":
            return {
                "success": False,
                "error": "Non-vegetarian dishes are not allowed for this profile"
            }

        # ALLERGEN GUARDRAILS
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
            return {
                "success": False,
                "error": "Dish contains your selected allergen: "
                         + ", ".join(sorted(matched))
            }

        # ADD TO CART
        connection.execute(
            """
            INSERT INTO cart_items (token, dish_id, quantity)
            VALUES (?, ?, ?)
            ON CONFLICT(token, dish_id)
            DO UPDATE SET quantity = quantity + excluded.quantity
            """,
            (token, dish_id, quantity)
        )

        connection.commit()

        return {
            "success": True,
            "message": "Item added to cart",
            "dish": {
                "id": dish["id"],
                "name": dish["name"],
                "price": dish["price"]
            },
            "quantity_added": quantity
        }

    except Exception as error:
        connection.rollback()
        return {"success": False, "error": str(error)}

    finally:
        connection.close()

# 4. VIEW CART
@mcp.tool()
def view_cart(token: str) -> dict:
    """View all items in the user's cart."""
    connection = get_connection()
    try:
        user = connection.execute(
            "SELECT token FROM users WHERE token = ?", (token,)
        ).fetchone()

        if not user:
            return {"success": False, "error": "Invalid user token"}

        items = connection.execute(
            """
            SELECT d.id AS dish_id, d.name, d.price,
                   c.quantity, d.price * c.quantity AS subtotal
            FROM cart_items c
            JOIN dishes d ON d.id = c.dish_id
            WHERE c.token = ?
            """,
            (token,)
        ).fetchall()

        return {
            "success": True,
            "items": [dict(item) for item in items],
            "total": sum(item["subtotal"] for item in items)
        }
    except Exception as error:
        return {"success": False, "error": str(error)}
    finally:
        connection.close()


# 5. TRACK ORDER
@mcp.tool()
def track_order(token: str, confirmation_id: str) -> dict:
    """Track an order using its confirmation ID."""
    connection = get_connection()
    try:
        order = connection.execute(
            """
            SELECT confirmation_id, total_price, status
            FROM order_confirmations
            WHERE confirmation_id = ? AND token = ?
            """,
            (confirmation_id, token)
        ).fetchone()

        if not order:
            return {"success": False, "error": "Order not found"}

        return {"success": True, "order": dict(order)}
    except Exception as error:
        return {"success": False, "error": str(error)}
    finally:
        connection.close()

 # PREVIEW ORDER
@mcp.tool()
def preview_order(token: str) -> dict:
    """Create a pending order from the cart. Show the total to the user and ask before placing."""
    import uuid

    connection = get_connection()
    try:
        row = connection.execute(
            """
            SELECT SUM(d.price * c.quantity) AS total
            FROM cart_items c
            JOIN dishes d ON d.id = c.dish_id
            WHERE c.token = ?
            """,
            (token,)
        ).fetchone()

        if row["total"] is None:
            return {"success": False, "error": "Cart is empty"}

        confirmation_id = str(uuid.uuid4())
        connection.execute(
            """
            INSERT INTO order_confirmations
                (confirmation_id, token, total_price, status)
            VALUES (?, ?, ?, 'pending')
            """,
            (confirmation_id, token, row["total"])
        )
        connection.commit()

        return {
            "success": True,
            "confirmation_id": confirmation_id,
            "total_price": row["total"],
            "status": "pending"
        }
    except Exception as error:
        connection.rollback()
        return {"success": False, "error": str(error)}
    finally:
        connection.close()
# 6. PLACE ORDER
@mcp.tool()
def place_order(token: str, confirmation_id: str) -> dict:
    """Place a pending order after explicit user confirmation."""
    connection = get_connection()
    try:
        user = connection.execute(
            "SELECT token FROM users WHERE token = ?", (token,)
        ).fetchone()

        if not user:
            return {"success": False, "error": "Invalid user token"}

        order = connection.execute(
            """
            SELECT * FROM order_confirmations
            WHERE confirmation_id = ? AND token = ?
            """,
            (confirmation_id, token)
        ).fetchone()

        if not order:
            return {"success": False, "error": "Confirmation not found"}

        if order["status"] != "pending":
            return {"success": False, "error": "Order already processed"}

        connection.execute(
            """
            UPDATE order_confirmations
            SET status = 'confirmed'
            WHERE confirmation_id = ? AND token = ?
            """,
            (confirmation_id, token)
        )
        connection.execute(
            "DELETE FROM cart_items WHERE token = ?", (token,)
        )
        connection.commit()

        return {
            "success": True,
            "message": "Order placed successfully",
            "confirmation_id": confirmation_id,
            "total_price": order["total_price"],
            "status": "confirmed"
        }
    except Exception as error:
        connection.rollback()
        return {"success": False, "error": str(error)}
    finally:
        connection.close()


# 7. CANCEL ORDER
@mcp.tool()
def cancel_order(token: str, confirmation_id: str) -> dict:
    """Cancel a confirmed order."""
    connection = get_connection()
    try:
        order = connection.execute(
            """
            SELECT * FROM order_confirmations
            WHERE confirmation_id = ? AND token = ?
            """,
            (confirmation_id, token)
        ).fetchone()

        if not order:
            return {"success": False, "error": "Order not found"}

        if order["status"] != "confirmed":
            return {"success": False, "error": "Order cannot be cancelled"}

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
            "success": True,
            "message": "Order cancelled successfully",
            "confirmation_id": confirmation_id,
            "status": "cancelled"
        }
    except Exception as error:
        connection.rollback()
        return {"success": False, "error": str(error)}
    finally:
        connection.close()


if __name__ == "__main__":
    mcp.run()
