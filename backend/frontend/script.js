// ---------- CART ----------

const extrasTotal = () => {
    return readStore("extraCart").reduce(
        (sum, item) => sum + Number(item.subtotal || 0),
        0
    );
};


async function loadCart() {
    let backendItems = [];
    let backendTotal = 0;

    // Load backend cart
    try {
        const data = await api(
            "/api/cart",
            {},
            "Unable to load cart"
        );

        backendItems = data.items || [];
        backendTotal = Number(data.total_price || 0);

    } catch (error) {
        console.error("Backend cart error:", error);
    }

    backendCount = backendItems.length;

    // Always read latest local cart
    const localItems = readStore("extraCart");

    // Combine backend and local cart
    const items = [...backendItems, ...localItems];

    const localTotal = localItems.reduce(
        (sum, item) => sum + Number(item.subtotal || 0),
        0
    );

    const total = backendTotal + localTotal;

    const cartList = document.getElementById("cartList");

    cartList.innerHTML = "";

    if (items.length === 0) {
        cartList.innerHTML = "<p>Your cart is empty.</p>";
    }

    items.forEach((item) => {
        const card = document.createElement("div");

        card.className = "restaurant-card";

        const subtotal = Number(
            item.subtotal ??
            (Number(item.price) * Number(item.quantity))
        );

        card.innerHTML = `
            <h3>${item.name}</h3>

            <p>Price: ₹${item.price}</p>

            <p>Quantity: ${item.quantity}</p>

            <p>Subtotal: ₹${subtotal}</p>

            <button class="remove-cart-btn">
                Remove ❌
            </button>
        `;

        const removeButton = card.querySelector(
            ".remove-cart-btn"
        );

        removeButton.addEventListener("click", async () => {

            if (!confirm("Remove this item from your cart?")) {
                return;
            }

            // Remove local item
            if (item.local) {

                const updatedItems = readStore("extraCart").filter(
                    (x) => x.dish_id !== item.dish_id
                );

                writeStore("extraCart", updatedItems);

                await loadCart();

                return;
            }

            // Remove backend item
            try {
                await api(
                    `/api/cart/remove/${encodeURIComponent(item.dish_id)}`,
                    {
                        method: "DELETE"
                    },
                    "Unable to remove item"
                );

                alert("Item removed successfully!");

                await loadCart();

            } catch (error) {
                alert(error.message);
            }
        });

        cartList.appendChild(card);
    });

    // Always update total
    document.getElementById("cartTotal").textContent =
        `Total: ₹${total}`;

    return {
        backendItems,
        backendTotal,
        localItems,
        localTotal,
        items,
        total
    };
}


// ---------- ADD LOCAL CART ----------

function addExtra(v) {

    const items = readStore("extraCart");

    let item = items.find(
        (x) => x.dish_id === v.id
    );

    if (!item) {

        item = {
            dish_id: v.id,
            name: v.name,
            price: Number(v.price),
            quantity: 0,
            subtotal: 0,
            local: true
        };

        items.push(item);
    }

    const step = v.bogo ? 2 : 1;

    item.quantity += step;

    item.subtotal =
        Number(item.price) * item.quantity / step;

    writeStore("extraCart", items);

    alert("Item added to cart! 🛒");

    loadCart();
}


// ---------- ADD BACKEND CART ----------

async function addToCart(dishId, button) {

    try {

        button.disabled = true;
        button.textContent = "Adding...";

        await api(
            "/api/cart/add",
            {
                method: "POST",
                body: JSON.stringify({
                    dish_id: dishId,
                    quantity: 1
                })
            },
            "Unable to add item"
        );

        alert("Item added to cart! 🛒");

        await loadCart();

    } catch (error) {

        alert(error.message);

    } finally {

        button.disabled = false;
        button.textContent = "Add to Cart 🛒";
    }
}


// ---------- ORDER PREVIEW ----------

async function previewOrder() {

    document.getElementById("orderPreview").innerHTML = "";

    document.getElementById("trackResult").innerHTML = "";

    document.getElementById("cancelResult").innerHTML = "";

    try {

        // Reload cart BEFORE calculating total
        const cart = await loadCart();

        const localItems = readStore("extraCart");

        const localTotal = localItems.reduce(
            (sum, item) => sum + Number(item.subtotal || 0),
            0
        );

        if (cart.items.length === 0) {

            confirmationId = "";

            document.getElementById("orderPreview").innerHTML = "";

            alert("Your cart is empty.");

            return;
        }

        let data;

        // Backend order preview
        if (cart.backendItems.length > 0) {

            data = await api(
                "/api/order/preview",
                {
                    method: "POST"
                },
                "Preview failed"
            );

            data.total_price =
                Number(data.total_price || 0) + localTotal;

        } else {

            // Local demo order preview
            data = {
                confirmation_id: `DEMO-${Date.now()}`,
                total_price: localTotal,
                status: "preview"
            };
        }

        confirmationId = data.confirmation_id;

        orderState = "preview";

        document.getElementById("orderPreview").innerHTML = `

            <h3>Order Summary 🛍️</h3>

            <p>Total: ₹${Number(data.total_price)}</p>

            <p>Status: <span class="order-status">${STATUS_TEXT.preview}</span></p>

            <p>
                Confirmation ID: ${data.confirmation_id}
            </p>

        `;

    } catch (error) {

        alert(error.message);
    }
}



// ---------- PLACE ORDER ----------

async function placeOrder() {

    if (!confirmationId) {
        return alert("Please preview your order first!");
    }

    if (orderState !== "preview") {
        return alert("This order has already been processed!");
    }

    if (!confirm("Are you sure you want to place this order?")) {
        return;
    }

    try {

        if (!confirmationId.startsWith("DEMO-")) {

            await api(
                "/api/order/place",
                {
                    method: "POST",
                    body: JSON.stringify({
                        confirmation_id: confirmationId
                    })
                },
                "Order placement failed"
            );
        }

        writeStore("extraCart", []);

        orderState = "confirmed";

        updateOrderSummary();

        showStatus("cancelResult", "");

        showStatus("trackResult", "Order Confirmed ✅");

        alert("Order placed successfully! ❤️");

        await loadCart();

    } catch (error) {
        alert(error.message);
    }
}


// ---------- ORDER STATUS ----------

const STATUS_TEXT = {

    preview: "preview",

    confirmed: "Order Confirmed ✅",

    cancelled: "Order Cancelled ❌"

};


function updateOrderSummary() {

    const summary = document.getElementById("orderPreview");

    if (!confirmationId || !summary.innerHTML.trim()) {
        return;
    }

    const statusElement = summary.querySelector(".order-status");

    if (statusElement) {
        statusElement.textContent = STATUS_TEXT[orderState];
    }
}


function showStatus(id, text) {

    document.getElementById(id).innerHTML =
        text ? `<p>Status: ${text}</p>` : "";
}


// ---------- TRACK ORDER ----------

function trackOrder() {

    if (!confirmationId) {
        alert("Please preview your order first!");
        return;
    }

    const status =
        STATUS_TEXT[orderState] || "Order status unavailable";

    const result = document.getElementById("trackResult");

    result.innerHTML = `

        <h3>📦 Order Tracking</h3>

        <p>Confirmation ID: ${confirmationId}</p>

        <p>Status: ${status}</p>

        <p>Last checked: ${new Date().toLocaleTimeString()}</p>

    `;

    result.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


// ---------- CANCEL ORDER ----------

async function cancelOrder() {

    if (!confirmationId) {
        return alert("Please preview your order first!");
    }

    if (orderState !== "preview") {
        return alert("This order has already been processed!");
    }

    if (!confirm("Are you sure you want to cancel this order?")) {
        return;
    }

    try {

        if (!confirmationId.startsWith("DEMO-")) {

            await api(
                `/api/order/cancel/${encodeURIComponent(confirmationId)}`,
                {
                    method: "POST"
                },
                "Order cancellation failed"
            );
        }

        orderState = "cancelled";

        updateOrderSummary();

        showStatus("trackResult", "");

        showStatus("cancelResult", STATUS_TEXT.cancelled);

    } catch (error) {
        alert(error.message);
    }
}


// ---------- BUTTON EVENTS ----------

document
    .getElementById("previewOrderBtn")
    .addEventListener("click", previewOrder);

document
    .getElementById("placeOrderBtn")
    .addEventListener("click", placeOrder);

document
    .getElementById("trackOrderBtn")
    .addEventListener("click", trackOrder);

document
    .getElementById("cancelOrderBtn")
    .addEventListener("click", cancelOrder);