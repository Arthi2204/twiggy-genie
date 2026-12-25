const API_BASE_URL = "https://twiggy-genie-35v6.onrender.com";

const searchBtn = document.getElementById("searchBtn");
const cityInput = document.getElementById("cityInput");
const restaurantList = document.getElementById("restaurantList");

let authToken = "";
let confirmationId = "";

// RESTAURANT IMAGES
const restaurantImages = [
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600",
    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600",
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600",
    "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=600",
    "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600",
    "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600",
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600",
    "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600",
    "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600",
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600",
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600",
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600",
    "https://images.unsplash.com/photo-1498837167922-ddd27525c352?w=600",
    "https://images.unsplash.com/photo-1476224203421-9ac39bcb3321?w=600",
    "https://images.unsplash.com/photo-1547592180-85f173990554?w=600",
    "https://images.unsplash.com/photo-1559847844-5315695dadae?w=600",
    "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600",
    "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600",
    "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600"
];

// DISH IMAGES
// DISH IMAGES
const dishImageMap = {
    "chettinad chicken": "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600",
    "grilled chicken": "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=600",
    "idli sambar": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    "idli": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    "lemon rice": "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600",
    "masala dosa": "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600",
    "medu vada": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    "rava upma": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    "millet khichdi": "https://images.unsplash.com/photo-1547592180-85f173990554?w=600",
    "paneer tikka salad": "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600",
    "quinoa salad": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600",
    "sprouts chaat": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600",
    "crab masala": "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?w=600",
    "fish fry": "https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=600",
    "prawn curry": "https://images.unsplash.com/photo-1625944525533-473f1a3d54e7?w=600",
    "veg thali": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600"
};

// CREATE USER TOKEN
async function createUserToken() {
    const response = await fetch(
        `${API_BASE_URL}/api/eval/token`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                diet: "veg",
                allergens: [],
                city: "Chennai",
                budget: 500
            })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error("Token creation failed");
    }

    authToken = data.token;
}

// LOAD CART
async function loadCart() {
    try {
        const response = await fetch(
            `${API_BASE_URL}/api/cart`,
            {
                headers: {
                    "Authorization": `Bearer ${authToken}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Unable to load cart");
        }

        const cartList = document.getElementById("cartList");
        const cartTotal = document.getElementById("cartTotal");

        cartList.innerHTML = "";

        if (!data.items || data.items.length === 0) {
            cartList.innerHTML = "<p>Your cart is empty.</p>";
        } else {
            data.items.forEach((item) => {
                const itemCard = document.createElement("div");
                itemCard.className = "restaurant-card";

                itemCard.innerHTML = `
                    <h3>${item.name}</h3>
                    <p>Price: ₹${item.price}</p>
                    <p>Quantity: ${item.quantity}</p>
                    <p>Subtotal: ₹${item.subtotal}</p>
                    <button class="remove-cart-btn">
                        Remove ❌
                    </button>
                `;

                itemCard.querySelector(".remove-cart-btn")
                    .addEventListener("click", async () => {
                        if (!confirm("Remove this item from your cart?")) {
                            return;
                        }

                        try {
                            const removeResponse = await fetch(
                                `${API_BASE_URL}/api/cart/remove/${encodeURIComponent(item.dish_id)}`,
                                {
                                    method: "DELETE",
                                    headers: {
                                        "Authorization": `Bearer ${authToken}`
                                    }
                                }
                            );

                            const result = await removeResponse.json();

                            if (!removeResponse.ok) {
                                throw new Error(
                                    result.detail || "Unable to remove item"
                                );
                            }

                            alert("Item removed successfully!");
                            await loadCart();

                        } catch (error) {
                            alert(error.message);
                        }
                    });

                cartList.appendChild(itemCard);
            });
        }

        cartTotal.textContent = `Total: ₹${data.total_price}`;

    } catch (error) {
        console.error(error);
    }
}

// ADD TO CART
async function addToCart(dishId, button) {
    try {
        button.disabled = true;
        button.textContent = "Adding...";

        const response = await fetch(
            `${API_BASE_URL}/api/cart/add`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${authToken}`
                },
                body: JSON.stringify({
                    dish_id: dishId,
                    quantity: 1
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Unable to add item");
        }

        alert("Item added to cart! 🛒");
        await loadCart();

    } catch (error) {
        alert(error.message);
        console.error(error);

    } finally {
        button.disabled = false;
        button.textContent = "Add to Cart 🛒";
    }
}

// PREVIEW ORDER
async function previewOrder() {
    document.getElementById("orderPreview").innerHTML = "";
    document.getElementById("trackResult").innerHTML = "";
    document.getElementById("cancelResult").innerHTML = "";

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/order/preview`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${authToken}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Preview failed");
        }

        confirmationId = data.confirmation_id;

        document.getElementById("orderPreview").innerHTML = `
            <h3>Order Summary 🛍️</h3>
            <p>Total: ₹${data.total_price}</p>
            <p>Status: ${data.status}</p>
            <p>Confirmation ID: ${data.confirmation_id}</p>
        `;

    } catch (error) {
        alert(error.message);
    }
}

document.getElementById("previewOrderBtn")
    .addEventListener("click", previewOrder);

// PLACE ORDER
async function placeOrder() {
    if (!confirmationId) {
        alert("Please preview your order first!");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to place this order?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/order/place`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${authToken}`
                },
                body: JSON.stringify({
                    confirmation_id: confirmationId
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Order placement failed");
        }

        alert("Order placed successfully! ❤️");
        await loadCart();

    } catch (error) {
        alert(error.message);
    }
}

document.getElementById("placeOrderBtn")
    .addEventListener("click", placeOrder);

// TRACK ORDER
async function trackOrder() {
    if (!confirmationId) {
        alert("Please preview your order first!");
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/order/track/${confirmationId}`,
            {
                headers: {
                    "Authorization": `Bearer ${authToken}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Unable to track order");
        }

        document.getElementById("trackResult").innerHTML = `
            <h3>Order Tracking 📦</h3>
            <p>Confirmation ID: ${confirmationId}</p>
            <p>Status: ${data.status}</p>
        `;

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
}

document.getElementById("trackOrderBtn")
    .addEventListener("click", trackOrder);

// CANCEL ORDER
async function cancelOrder() {
    if (!confirmationId) {
        alert("Please preview your order first!");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to cancel this order?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/order/cancel/${confirmationId}`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${authToken}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Order cancellation failed");
        }

        document.getElementById("cancelResult").innerHTML = `
            <h3>Order Cancellation</h3>
            <p>Status: ${data.status}</p>
        `;

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
}

document.getElementById("cancelOrderBtn")
    .addEventListener("click", cancelOrder);

// SEARCH RESTAURANTS
searchBtn.addEventListener("click", async () => {

    if (!authToken) {
        try {
            await createUserToken();
        } catch (error) {
            alert("Unable to create user token!");
            console.error(error);
            return;
        }
    }

    const city = cityInput.value.trim();

    if (!city) {
        alert("Please enter your city!");
        return;
    }

    restaurantList.innerHTML = "<p>Finding restaurants...</p>";

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/restaurants?city=${encodeURIComponent(city)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error("Unable to fetch restaurants");
        }

        restaurantList.innerHTML = "";

        if (!data.restaurants || data.restaurants.length === 0) {
            restaurantList.innerHTML =
                "<p>No restaurants found in this city.</p>";
            return;
        }

        data.restaurants.forEach((restaurant, index) => {

            const card = document.createElement("div");
            card.className = "restaurant-card";

            const restaurantImageMap = {
    "tadka point 84": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600",
    "tiffin junction": "https://images.unsplash.com/photo-1476224203421-9ac39bcb3321?w=600"
};

const restaurantName = String(restaurant.name || "")
    .toLowerCase()
    .trim();

const matchedRestaurant = Object.keys(restaurantImageMap).find(
    name => restaurantName.includes(name)
);

const imageUrl = matchedRestaurant
    ? restaurantImageMap[matchedRestaurant]
    : restaurantImages[index % restaurantImages.length];
            card.innerHTML = `
                <img
                    src="${imageUrl}"
                    alt="${restaurant.name}"
                    class="restaurant-image"
                >
                <h3>🍽️ ${restaurant.name}</h3>
                <p>📍 ${restaurant.city}</p>
                <p>⭐ Rating: ${restaurant.rating ?? "Not available"}</p>
                <p>🍴 Cuisine: ${restaurant.cuisine ?? "Not available"}</p>
                <p>💰 Price: ${restaurant.price_band ?? "Not available"}</p>
            `;

            card.style.cursor = "pointer";

            // LOAD RESTAURANT MENU
            card.onclick = async function () {

                const menuSection =
                    document.getElementById("menuSection");

                const menuList =
                    document.getElementById("menuList");

                menuSection.style.display = "block";
                menuList.innerHTML = "<p>Loading menu...</p>";

                try {
                    const menuResponse = await fetch(
                        `${API_BASE_URL}/api/restaurants/${encodeURIComponent(restaurant.id)}/menu`
                    );

                    const menuData = await menuResponse.json();

                    if (!menuResponse.ok) {
                        throw new Error("Menu loading failed");
                    }

                    menuList.innerHTML = "";

                    if (!menuData.menu || menuData.menu.length === 0) {
                        menuList.innerHTML =
                            "<p>No dishes available.</p>";
                        return;
                    }

                    // DISPLAY MENU DISHES
                    menuData.menu.forEach((dish, index) => {

                        const dishCard = document.createElement("div");
                        dishCard.className = "restaurant-card";
                      const dishName = String(dish.name || "")
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, "")
    .trim();

                        let dishImage = Object.entries(dishImageMap).find(
                            ([key]) => dishName.includes(key)
                        )?.[1];

                        if (!dishImage) {
                            dishImage = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600";
                        }

                        dishCard.innerHTML = `
                            <img
                                src="${dishImage}"
                                alt="${dish.name}"
                                class="dish-image"
                                onerror="this.style.display='none'"
                            >

                            <h3>🍴 ${dish.name}</h3>
                            <p>₹${dish.price}</p>
                            <p>⭐ ${dish.rating}</p>
                            <p>⏱️ ${dish.prep_minutes} minutes</p>
                            <p>${dish.veg_type}</p>

                            <button class="add-cart-btn">
                                Add to Cart 🛒
                            </button>
                        `;

                        const addCartBtn =
                            dishCard.querySelector(".add-cart-btn");

                        addCartBtn.addEventListener("click", async (event) => {
                            event.stopPropagation();
                            await addToCart(dish.id, addCartBtn);
                        });

                        menuList.appendChild(dishCard);

                    });

                } catch (error) {
                    menuList.innerHTML = `<p>${error.message}</p>`;
                    console.error(error);
                }
            };

            restaurantList.appendChild(card);
        });

    } catch (error) {
        restaurantList.innerHTML =
            `<p>${error.message}</p>`;
        console.error(error);
    }
});