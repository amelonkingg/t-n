function el(tag, cls, text) {
    const e = document.createElement(tag);
    e.className = cls;
    e.textContent = text || "";
    return e;
}

// cart: saved, with + and -
try { cart = JSON.parse(localStorage.getItem("cart")) || []; } catch (e) { cart = []; }

const floatCart = el("button", "float-cart");
floatCart.onclick = function () { cartModal.hidden = false; };
document.body.appendChild(floatCart);

updateCart = function () {
    try { localStorage.setItem("cart", JSON.stringify(cart)); } catch (e) { }
    cartItems.innerHTML = "";
    let total = 0, count = 0;
    cart.forEach(function (item) {
        total += item.price * item.quantity;
        count += item.quantity;
        const row = el("div", "cart-item");
        const change = function (step) {
            item.quantity += step;
            cart = cart.filter(function (i) { return i.quantity > 0; });
            updateCart();
        };
        const minus = el("button", "", "−"), plus = el("button", "", "+");
        minus.onclick = function () { change(-1); };
        plus.onclick = function () { change(1); };
        row.append(el("span", "", item.name), minus, el("span", "", item.quantity), plus,
            el("span", "", (item.price * item.quantity).toFixed(2) + " ₾"));
        cartItems.appendChild(row);
    });
    if (!cart.length) cartItems.textContent = "კალათა ცარიელია.";
    cartCount.textContent = count;
    cartTotal.textContent = total.toFixed(2);
    floatCart.textContent = "🛒 " + count;
};
updateCart();

// popup, button feedback, big photo
const photo = el("div", "photo-view");
photo.hidden = true;
photo.appendChild(el("img"));
photo.onclick = function () { photo.hidden = true; };
document.body.appendChild(photo);

document.addEventListener("click", function (event) {
    const t = event.target;
    if (t.matches(".product-card img")) {
        photo.firstChild.src = t.src;
        photo.firstChild.alt = t.alt;
        photo.hidden = false;
    }
    if (t.matches(".product-order-button")) {
        const toast = el("div", "toast", "დაემატა კალათაში ✓");
        document.body.appendChild(toast);
        t.classList.add("added");
        setTimeout(function () { toast.remove(); t.classList.remove("added"); }, 1500);
    }
});

// price filter and sort
let everything = null;
document.getElementById("priceFilter").onchange = function () {
    everything = everything || allProducts.slice();
    const v = this.value;
    allProducts = everything.filter(function (p) { return v !== "cheap" || Number(p.price) <= 70; });
    if (v === "up" || v === "down") {
        allProducts.sort(function (a, b) { return (v === "up" ? 1 : -1) * (a.price - b.price); });
    }
    visibleCount = 6;
    showProducts();
};
const originalLoad = loadProducts;
loadProducts = function () {
    everything = null;
    document.getElementById("priceFilter").value = "";
    return originalLoad();
};
