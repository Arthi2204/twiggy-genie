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
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600",
    "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600"
];



// DISH IMAGES
const dishImageMap = {
    // SOUTH INDIAN
    "chettinad chicken": "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600",
    "grilled chicken": "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=600",
    "idli sambar": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    "idli": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600",
    "ven pongal": "https://images.unsplash.com/photo-1547592180-85f173990554?w=600",
    "sakkarai pongal": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600",
    "medu vada": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    "lemon rice": "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600",
    "masala dosa": "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600",

    // BIRYANI
    "hyderabadi chicken biryani": "https://media-assets.swiggy.com/swiggy/image/upload/fl_lossy%2Cf_auto%2Cq_auto%2Cw_300%2Ch_300%2Ce_grayscale%2Cc_fit/FOOD_CATALOG/IMAGES/CMS/2026/1/3/46dee5db-7d81-47c2-a143-5e33f84d7c41_c41d26b3-2c3b-43e9-923f-b81ada62fa9c.jpg",
    "mutton biryani": "https://antera.com.au/assets/images/dishes/mutton_biryani.jpg",
    "veg dum biryani": "https://cdn.uengage.io/uploads/58941/image-4412-1766742961.jpeg",

    // CHINESE & INDO-CHINESE
    "cheesy chicken fries": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600",
    "dragon chicken": "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600",
    "crispy chilli potato": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600",
    "honey chilli potato": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600",
    "schezwan chicken fried rice": "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600",
    "burnt garlic chicken fried rice": "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600",
    "chicken manchurian": "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600",
    "gobi manchurian": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    "paneer chilli": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600",
    "chilli garlic noodles": "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=600",

    // CHEESY SPECIALS
    "peri peri cheese fries": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600",
    "loaded chicken nachos": "https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=600",
    "cheese corn balls": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600",
    "jalapeno cheese poppers": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600",
    "cheese burst chicken burger": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600",
    "bbq cheese chicken sandwich": "https://images.unsplash.com/photo-1553909489-cd47e0ef937f?w=600",

    // SHAWARMA & BURGERS
    "chicken shawarma": "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=600",
    "turkish chicken shawarma": "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=600",
    "peri peri shawarma": "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=600",
    "crispy chicken burger": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600",
    "zinger burger": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600",
    "chicken kathi roll": "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600",
    "paneer tikka wrap": "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600",

    // PIZZA & PASTA
    "bbq chicken pizza": "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=600",
    "cheese burst pizza": "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=600",
    "alfredo chicken pasta": "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=600",
    "pink sauce pasta": "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=600",
    "mac and cheese": "https://images.unsplash.com/photo-1543339494-b4cd4f7ba686?w=600",

    // BAKERY & DESSERTS
    "rose milk cake": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
    "tres leches cake": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
    "lotus biscoff cheesecake": "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600",
    "blueberry cheesecake": "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600",
    "red velvet cake": "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600",
    "chocolate lava cake": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600",
    "belgian chocolate brownie": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600",
    "tiramisu": "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600",
    "donut": "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=600",
    "croissant": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600",
    "cinnamon roll": "https://images.unsplash.com/photo-1509365465985-25d11c17e812?w=600",

    // BEVERAGES
    "oreo shake": "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600",
    "kitkat shake": "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600",
    "blue lagoon": "https://images.unsplash.com/photo-1513558161293-cdaf765edfd4?w=600",
    "mountain dew": "https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=600",
    "red bull": "https://images.unsplash.com/photo-1622543925917-763c34d1a86e?w=600",

    // EXISTING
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

// SEARCH RESTAURANTsearchBtn.addEventListener("click", async () => {

    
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

            const restaurantImage =
                restaurantImages[index % restaurantImages.length];

            card.innerHTML = `
                <img
                    src="${restaurantImage}"
                    alt="${restaurant.name}"
                    class="dish-image"
                    onerror="this.style.display='none'"
                >

                <h3>${restaurant.name}</h3>
                <p>${restaurant.cuisine || ""}</p>
                <p>📍 ${restaurant.city || city}</p>
                <p>⭐ ${restaurant.rating || "N/A"}</p>
                <button class="view-menu-btn">
                    View Menu 🍽️
                </button>
            `;

            card.querySelector(".view-menu-btn")
                .addEventListener("click", async () => {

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
                            throw new Error(
                                menuData.detail || "Unable to load menu"
                            );
                        }

                        menuList.innerHTML = "";

                        const dishes = menuData.menu || [];

                        if (dishes.length === 0) {
                            menuList.innerHTML =
                                "<p>No dishes available.</p>";
                            return;
                        }

                        dishes.forEach((dish) => {

                            const dishCard =
                                document.createElement("div");

                            dishCard.className = "restaurant-card";

                            const dishName = String(dish.name || "")
                                .toLowerCase()
                                .replace(/\([^)]*\)/g, "")
                                .replace(/[^a-z0-9\s]/g, " ")
                                .replace(/\s+/g, " ")
                                .trim();

                            const imageEntries =
                                Object.entries(dishImageMap)
                                    .sort((a, b) =>
                                        b[0].length - a[0].length
                                    );

                            const matchedImage = imageEntries.find(
                                ([key]) => {
                                    const normalizedKey =
                                        key.toLowerCase().trim();

                                    return dishName === normalizedKey ||
                                        dishName.startsWith(
                                            normalizedKey + " "
                                        ) ||
                                        dishName.includes(normalizedKey);
                                }
                            );

                            const dishImage =
                                matchedImage ? matchedImage[1] : "";

                            dishCard.innerHTML = `
                                <img
                                    src="${dishImage}"
                                    alt="${dish.name}"
                                    class="dish-image"
                                    ${dishImage ? "" : "hidden"}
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

                            addCartBtn.addEventListener(
                                "click",
                                async (event) => {
                                    event.stopPropagation();
                                    await addToCart(dish.id, addCartBtn);
                                }
                            );

                            menuList.appendChild(dishCard);
                        });

                        menuSection.scrollIntoView({
                            behavior: "smooth"
                        });

                    } catch (error) {
                        menuList.innerHTML =
                            `<p>${error.message}</p>`;
                        console.error(error);
                    }
                });

            restaurantList.appendChild(card);
        });

    } catch (error) {
        restaurantList.innerHTML =
            `<p>${error.message}</p>`;
        console.error(error);
    }
});