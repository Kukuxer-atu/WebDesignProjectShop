/* =========================================
   CACTUSHOP — SHOPPING CART
   Saved in browser localStorage
========================================= */

const CART_KEY = "cactushop-cart-v1";
const MAX_QUANTITY = 99;

/* =========================================
   CART STORAGE
========================================= */

function readCart() {
    try {
        let raw = localStorage.getItem(CART_KEY);

        // Import products from the old cart format once.
        if (raw === null) {
            const old = JSON.parse(localStorage.getItem("cart") || "[]");

            if (Array.isArray(old) && old.length) {
                const combined = new Map();

                for (const item of old) {
                    if (item?.id == null) continue;

                    const id = String(item.id);
                    const qty = Math.floor(Number(item.qty ?? item.quantity));

                    if (!Number.isFinite(qty) || qty < 1) continue;

                    combined.set(
                        id,
                        Math.min(MAX_QUANTITY, (combined.get(id) || 0) + qty)
                    );
                }

                raw = JSON.stringify(
                    [...combined].map(([id, quantity]) => ({ id, quantity }))
                );
                localStorage.setItem(CART_KEY, raw);
            }
        }

        const saved = JSON.parse(raw || "[]");
        if (!Array.isArray(saved)) return [];

        return saved
            .filter(item => item && item.id != null)
            .map(item => ({
                id: String(item.id),
                quantity: Math.min(
                    MAX_QUANTITY,
                    Math.max(1, Math.floor(Number(item.quantity) || 1))
                )
            }));
    } catch {
        return [];
    }
}

function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    updateCartBadge();
}

function setQuantity(id, quantity) {
    const items = readCart();
    const index = items.findIndex(item => item.id === String(id));
    const next = Math.min(
        MAX_QUANTITY,
        Math.max(0, Math.floor(Number(quantity) || 0))
    );

    if (next === 0 && index !== -1) {
        items.splice(index, 1);
    } else if (index !== -1) {
        items[index].quantity = next;
    } else if (next > 0) {
        items.push({ id: String(id), quantity: next });
    }

    saveCart(items);
}

function addToCart(id, quantity = 1) {
    const current = readCart().find(item => item.id === String(id));
    setQuantity(id, (current?.quantity || 0) + quantity);
}

/* =========================================
   HEADER CART COUNTER
========================================= */

function updateCartBadge() {
    const count = readCart().reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    document.querySelectorAll(".cart-count, [data-cart-count]").forEach(badge => {
        badge.textContent = count;

        if (badge.classList.contains("cart-count")) {
            badge.style.display = count ? "flex" : "none";
        }
    });
}

/* =========================================
   HELPERS
========================================= */

const euro = amount => `€${Number(amount).toFixed(2)}`;

function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

/* =========================================
   CART SHELVES — SAME ARTWORK AS HOME PAGE
   Desktop: 4 | Tablet: 3 | Phone: 2
========================================= */

let lastShelfCapacity = 0;
let cachedShelfLines = null;

function getShelfCapacity() {
    if (window.matchMedia("(max-width: 576px)").matches) return 2;
    if (window.matchMedia("(max-width: 991px)").matches) return 3;
    return 4;
}

function renderCartShelves(lines) {
    const shelves = document.getElementById("cart-shelves");
    const template = document.getElementById("cart-shelf-template");
    if (!shelves || !template) return;

    cachedShelfLines = lines;
    const capacity = getShelfCapacity();
    lastShelfCapacity = capacity;
    shelves.replaceChildren();

    // Each individual cactus appears once per unit of quantity.
    const plants = lines.flatMap(({ product, quantity }) =>
        Array.from({ length: quantity }, () => product)
    );

    // Display one empty shelf when no plants have been added yet.
    const shelfCount = Math.max(1, Math.ceil(plants.length / capacity));

    for (let i = 0; i < shelfCount; i++) {
        const shelf = template.content.firstElementChild.cloneNode(true);
        const plantArea = shelf.querySelector(".cart-shelf-plants");
        const shelfPlants = plants.slice(i * capacity, (i + 1) * capacity);

        shelfPlants.forEach(product => {
            const link = document.createElement("a");
            link.className = "cart-shelf-plant";
            link.href = `/product/${encodeURIComponent(product.id)}`;
            link.title = product.name || "View cactus";
            link.setAttribute("aria-label", `View ${product.name || "cactus"}`);

            // Product-name label, styled like the home page category pills.
            const label = document.createElement("span");
            label.className = "cart-shelf-label";
            label.textContent = product.name || "Cactus";
            label.setAttribute("aria-hidden", "true");

            const image = document.createElement("img");
            image.className = "cart-shelf-cactus";
            image.src = product.image;
            image.alt = ""; // Link's aria-label supplies its accessible name.
            image.loading = "lazy";

            link.append(label, image);
            plantArea.appendChild(link);
        });

        shelves.appendChild(shelf);
    }
}

// Only rebuild the shelves when crossing a responsive breakpoint.
// This leaves the order summary untouched during a window resize.
window.addEventListener("resize", () => {
    if (cachedShelfLines && getShelfCapacity() !== lastShelfCapacity) {
        renderCartShelves(cachedShelfLines);
    }
});

/* =========================================
   RENDER CART PAGE
========================================= */

let productRequest = null;
let cartRenderVersion = 0;

function loadProducts() {
    if (!productRequest) {
        productRequest = fetch("/api/products")
            .then(response => {
                if (!response.ok) throw new Error("Products could not be loaded");
                return response.json();
            })
            .then(products => {
                if (!Array.isArray(products)) {
                    throw new Error("Unexpected products response");
                }
                return products;
            })
            .catch(error => {
                productRequest = null; // Allow retry after a failed request.
                throw error;
            });
    }

    return productRequest;
}

async function renderCartPage() {
    if (!document.getElementById("cart-shelves")) return;

    const version = ++cartRenderVersion;
    const error = document.getElementById("cart-error");

    try {
        const products = await loadProducts();
        if (version !== cartRenderVersion) return;

        const byId = new Map(
            products.map(product => [String(product.id), product])
        );

        // Match stored cart IDs with the latest products from Express.
        const lines = readCart()
            .map(item => ({ ...item, product: byId.get(item.id) }))
            .filter(item => item.product);

        const count = lines.reduce(
            (sum, item) => sum + item.quantity,
            0
        );

        const total = lines.reduce(
            (sum, item) => sum + Number(item.product.price) * item.quantity,
            0
        );

        // Responsive shelves: 4 desktop, 3 tablet, 2 phone.
        renderCartShelves(lines);

        // Right-hand order summary.
        document.getElementById("cart-lines").innerHTML = lines.map(
            ({ id, quantity, product }) => `
                <div class="cart-line">
                    <img
                        class="cart-line-image"
                        src="${safe(product.image)}"
                        alt=""
                    >

                    <div class="cart-line-body">
                        <a
                            href="/product/${encodeURIComponent(id)}"
                            class="cart-line-name"
                        >${safe(product.name)}</a>

                        <div class="cart-line-price">
                            ${euro(product.price)} each
                        </div>

                        <div class="cart-line-actions">
                            <div class="cart-stepper">
                                <button
                                    type="button"
                                    data-cart-action="minus"
                                    data-id="${safe(id)}"
                                    aria-label="Remove one ${safe(product.name)}"
                                >−</button>

                                <span>${quantity}</span>

                                <button
                                    type="button"
                                    data-cart-action="plus"
                                    data-id="${safe(id)}"
                                    aria-label="Add one ${safe(product.name)}"
                                    ${quantity >= MAX_QUANTITY ? "disabled" : ""}
                                >+</button>
                            </div>

                            <button
                                type="button"
                                class="cart-remove"
                                data-cart-action="remove"
                                data-id="${safe(id)}"
                            >Remove</button>
                        </div>
                    </div>
                </div>
            `
        ).join("");

        document.getElementById("cart-subtotal").textContent = euro(total);
        document.getElementById("cart-count-label").textContent =
            `${count} ${count === 1 ? "cactus" : "cactuses"}`;
        document.getElementById("cart-clear").disabled = count === 0;
        document.getElementById("cart-empty").hidden = count > 0;

        if (error) error.hidden = true;
    } catch (err) {
        if (version !== cartRenderVersion) return;

        if (error) {
            error.textContent = "Couldn't load your cactuses. Please refresh the page.";
            error.hidden = false;
        }
        console.error("Cart rendering failed:", err);
    }
}

/* =========================================
   PRODUCT PAGE — BUY NOW
========================================= */

document.addEventListener("submit", event => {
    const form = event.target.closest(".product-buy-form");
    if (!form) return;

    event.preventDefault();

    const id = form.elements.namedItem("productId")?.value;
    const quantity = Number(form.elements.namedItem("quantity")?.value);

    if (
        !id ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > MAX_QUANTITY
    ) return;

    try {
        addToCart(id, quantity);
        window.location.assign("/cart");
    } catch {
        alert("Could not save the cart. Check browser storage.");
    }
});

/* =========================================
   ADD TO CART + CART PAGE BUTTONS
========================================= */

document.addEventListener("click", event => {
    // Shop cards and product-page Add to Cart buttons.
    const addButton = event.target.closest("[data-add-to-cart]");

    if (addButton) {
        event.preventDefault();
        const id = addButton.dataset.addToCart;
        if (!id) return;

        // Product-page Add to Cart respects the chosen quantity.
        const form = addButton.closest(".product-buy-form");
        const quantityInput = form?.elements.namedItem("quantity");
        const quantity = quantityInput ? Number(quantityInput.value) : 1;

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > MAX_QUANTITY
        ) return;

        try {
            addToCart(id, quantity);

            const message =
                addButton.parentElement?.querySelector("[data-cart-message]") ||
                addButton.closest("article")?.querySelector("[data-cart-message]");

            if (message) {
                const name = addButton.closest("article")
                    ?.querySelector("h1, h2, h3")
                    ?.textContent?.trim() || "Cactus";

                message.textContent = `${name} added to your cart.`;
            }
        } catch {
            alert("Could not save the cart. Check browser storage.");
        }

        return;
    }

    // Clear all products.
    const clearButton = event.target.closest("#cart-clear");
    if (clearButton) {
        try {
            saveCart([]);
            renderCartPage();
        } catch {
            alert("Could not clear the cart. Check browser storage.");
        }
        return;
    }

    // Increase, decrease or remove one product in the cart.
    const button = event.target.closest("[data-cart-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.cartAction;
    if (!id || !["minus", "plus", "remove"].includes(action)) return;

    const current = readCart().find(item => item.id === id)?.quantity || 0;
    const next = action === "remove"
        ? 0
        : current + (action === "plus" ? 1 : -1);

    try {
        setQuantity(id, next);
        renderCartPage();
    } catch {
        alert("Could not update the cart. Check browser storage.");
    }
});

/* =========================================
   INITIALISE CART
========================================= */

function initialiseCart() {
    updateCartBadge();
    renderCartPage();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialiseCart);
} else {
    initialiseCart();
}

// Update when another browser tab changes the cart.
window.addEventListener("storage", event => {
    if (event.key === CART_KEY) {
        updateCartBadge();
        renderCartPage();
    }
});
