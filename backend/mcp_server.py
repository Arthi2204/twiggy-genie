from mcp.server.mcpserver import MCPServer

from .database import get_connection

mcp = MCPServer("Twiggy Genie")


@mcp.tool()
def search_restaurants(city: str) -> dict:
    """
    Search open restaurants in a given city.
    """

    connection = get_connection()

    try:
        restaurants = connection.execute(
            """
            SELECT
                id,
                name,
                city,
                cuisine,
                description,
                rating,
                open_hours,
                price_band
            FROM restaurants
            WHERE LOWER(city) = LOWER(?)
            AND is_open = 1
            """,
            (city,)
        ).fetchall()

        return {
            "success": True,
            "city": city,
            "total_restaurants": len(restaurants),
            "restaurants": [
                dict(restaurant)
                for restaurant in restaurants
            ]
        }

    except Exception as error:
        return {
            "success": False,
            "error": str(error)
        }

    finally:
        connection.close()


if __name__ == "__main__":
    mcp.run()