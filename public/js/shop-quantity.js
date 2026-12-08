
/* =========================================
   CACTUSHOP — SHOP QUANTITY
   Choose quantity, then add to cart.
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    document.querySelectorAll("[data-shop-cart]").forEach(card => {

        const input = card.querySelector("[data-shop-qty]");
        const add = card.querySelector("[data-shop-add]");
        const plus = card.querySelector("[data-shop-plus]");
        const minus = card.querySelector("[data-shop-minus]");
        const panel = card.querySelector("[data-shop-qty-panel]");
        const status = card.querySelector("[data-shop-status]");
        const id = card.dataset.productId;

        if (!input || !add || !plus || !minus) return;

        // Allow the quantity panel to be used when revealed
        panel?.removeAttribute("inert");
        panel?.removeAttribute("aria-hidden");

        // Keep the chosen quantity between 1 and 99
        function getQuantity() {
            return Math.max(
                1,
                Math.min(99, parseInt(input.value, 10) || 1)
            );
        }

        function setQuantity(qty) {
            input.value = Math.max(1, Math.min(99, qty));
        }

        // Increase or decrease without saving to cart
        plus.addEventListener("click", () => {
            setQuantity(getQuantity() + 1);
        });

        minus.addEventListener("click", () => {
            setQuantity(getQuantity() - 1);
        });

        // Validate manually entered quantity
        input.addEventListener("change", () => {
            setQuantity(getQuantity());
        });

        // Add selected quantity and show confirmation
        let feedbackTimer;

        add.addEventListener("click", () => {
            const qty = getQuantity();

            try {
                addToCart(id, qty);

                // Reset selection for the next addition
                setQuantity(1);

                // Restart the success animation
                add.classList.remove("is-confirmed");
                void add.offsetWidth;
                add.classList.add("is-confirmed");

                // Restore pink button after one second
                clearTimeout(feedbackTimer);

                feedbackTimer = setTimeout(() => {
                    add.classList.remove("is-confirmed");
                }, 1000);

                // Accessible confirmation message
                if (status) {
                    status.textContent =
                        `${qty} ${card.dataset.productName} added to cart.`;
                }

            } catch (error) {
                if (status) {
                    status.textContent = "Could not update the cart.";
                }

                console.error(error);
            }
        });

    });

});
