
/* =========================================
   CACTUSHOP — PRODUCT PAGE
========================================= */

/* Prevent the browser restoring the old scroll position */
if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
}

/* Scroll down slightly when opening or reloading a product */
window.addEventListener("pageshow", () => {
    window.scrollTo({
        top: 140,
        behavior: "instant"
    });
});

/* =========================================
   QUANTITY CONTROLS
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    const input = document.querySelector(".quantity-input");
    const minus = document.querySelector(".quantity-minus");
    const plus = document.querySelector(".quantity-plus");

    if (!input || !minus || !plus) return;

    const update = value => {
        const number = parseInt(value, 10);
        input.value = Number.isNaN(number)
            ? 1
            : Math.max(1, Math.min(99, number));
    };

    minus.addEventListener("click", () => {
        update(Number(input.value) - 1);
    });

    plus.addEventListener("click", () => {
        update(Number(input.value) + 1);
    });

    input.addEventListener("change", () => {
        update(input.value);
    });

    document.querySelector(".product-buy-form")
        ?.addEventListener("submit", () => update(input.value));
});


/* =========================================
   PRODUCT — ADD TO CART AND BUY NOW
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const form = document.querySelector(".product-buy-form");
    if (!form) return;

    const addButton = form.querySelector("[data-product-add]");
    const quantityInput = form.querySelector('[name="quantity"]');
    const productId = form.querySelector('[name="productId"]').value;
    const feedback = form.querySelector("[data-product-feedback]");

    let feedbackTimer;

    // Save selected quantity using the shared cart.js
    function saveProduct() {
        const quantity = Number(quantityInput.value);

        // Quantity must be a whole number between 1 and 99
        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 99
        ) {
            quantityInput.focus();
            quantityInput.reportValidity();
            return false;
        }

        try {
            addToCart(productId, quantity);
            return true;

        } catch (error) {
            if (feedback) {
                feedback.textContent = "Could not add to cart.";
            }

            console.error(error);
            return false;
        }
    }

    // Add to Cart — save without redirecting
    addButton.addEventListener("click", () => {
        const quantity = Number(quantityInput.value);

        if (!saveProduct()) return;

        // Reset selected quantity to 1
        quantityInput.value = 1;

        // Show a temporary success message
        addButton.textContent = "✓ Added!";
        addButton.classList.add("is-added");

        if (feedback) {
            feedback.textContent =
                `${quantity} added to your cart.`;
        }

        clearTimeout(feedbackTimer);

        feedbackTimer = setTimeout(() => {
            addButton.textContent = "Add to Cart";
            addButton.classList.remove("is-added");
        }, 1200);
    });

    // Buy Now — save and redirect to cart
    form.addEventListener("submit", event => {
        event.preventDefault();

        // Prevent cart.js from adding the same item twice
        event.stopPropagation();

        if (saveProduct()) {
            window.location.assign("/cart");
        }
    });

});

