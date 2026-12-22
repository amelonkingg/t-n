
const SUPABASE_URL = "https://zlkbesssewdqewjocykj.supabase.co";
const SUPABASE_KEY = "sb_publishable_R52Nuk2gaxQhO5ZjTqfUtw_AmDjkHU9";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const WOLT_LINK = "https://wolt.com/ka/geo/tbilisi/venue/t-n-flowers";

let allProducts = [];
let visibleCount = 6;
let editingProductId = null;
let cart = [];


// =========================
// PRODUCTS
// =========================

async function loadProducts() {
    const productGrid = document.querySelector(".product-grid");
    if (!productGrid) return;

    productGrid.innerHTML = "<p>პროდუქტები იტვირთება...</p>";

    const { data, error } = await supabaseClient
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.log(error);
        productGrid.innerHTML = "<p>პროდუქტების ჩატვირთვა ვერ მოხერხდა.</p>";
        return;
    }

    allProducts = data || [];
    visibleCount = 6;
    showProducts();
}

function showProducts() {
    const productGrid = document.querySelector(".product-grid");
    if (!productGrid) return;

    productGrid.innerHTML = "";

    const visibleProducts = allProducts.slice(0, visibleCount);

    visibleProducts.forEach(function (product) {
        const card = document.createElement("div");
        card.className = "product-card";

        const img = document.createElement("img");
        img.src = product.image_url;
        img.alt = product.name;
        img.loading = "lazy";

        const info = document.createElement("div");
        info.className = "product-info";

        const name = document.createElement("h3");
        name.textContent = product.name;

        const price = document.createElement("p");
        price.textContent = product.price + " ₾";

        const orderButton = document.createElement("button");
        orderButton.className = "product-order-button";
        orderButton.textContent = "კალათაში დამატება";

        orderButton.addEventListener("click", function () {
            addToCart(product);
        });

        info.append(name, price, orderButton);
        card.append(img, info);
        productGrid.appendChild(card);
    });

    updateLoadMoreButton();
}

function updateLoadMoreButton() {
    let button = document.getElementById("loadMoreBtn");

    if (!button) {
        button = document.createElement("button");
        button.id = "loadMoreBtn";
        button.textContent = "მეტის ნახვა";

        const productsSection = document.querySelector(".products");
        if (!productsSection) return;

        productsSection.appendChild(button);

        button.addEventListener("click", function () {
            visibleCount += 6;
            showProducts();
        });
    }

    button.style.display =
        visibleCount < allProducts.length ? "block" : "none";
}


// =========================
// SHOPPING CART
// =========================

const cartButton = document.getElementById("cartButton");
const cartModal = document.getElementById("cartModal");
const closeCart = document.getElementById("closeCart");
const cartCount = document.getElementById("cartCount");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");

function addToCart(product) {
    const existingItem = cart.find(function (item) {
        return item.id === product.id;
    });

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            quantity: 1
        });
    }

    updateCart();
}

function updateCart() {
    if (!cartItems || !cartCount || !cartTotal) return;

    cartItems.innerHTML = "";

    let total = 0;
    let count = 0;

    cart.forEach(function (item) {
        total += item.price * item.quantity;
        count += item.quantity;

        const itemElement = document.createElement("div");
        itemElement.className = "cart-item";

        const name = document.createElement("p");
        name.textContent = item.name;

        const price = document.createElement("p");
        price.textContent = item.price + " ₾";

        const quantity = document.createElement("p");
        quantity.textContent = "რაოდენობა: " + item.quantity;

        const removeButton = document.createElement("button");
        removeButton.textContent = "წაშლა";

        removeButton.addEventListener("click", function () {
            cart = cart.filter(function (cartItem) {
                return cartItem.id !== item.id;
            });
            updateCart();
        });

        itemElement.append(name, price, quantity, removeButton);
        cartItems.appendChild(itemElement);
    });

    cartCount.textContent = count;
    cartTotal.textContent = total.toFixed(2);

    if (cart.length === 0) {
        cartItems.textContent = "კალათა ცარიელია.";
    }
}

if (cartButton && cartModal) {
    cartButton.addEventListener("click", function () {
        cartModal.hidden = false;
    });
}

if (closeCart && cartModal) {
    closeCart.addEventListener("click", function () {
        cartModal.hidden = true;
    });
}

if (cartModal) {
    cartModal.addEventListener("click", function (event) {
        if (event.target === cartModal) {
            cartModal.hidden = true;
        }
    });
}



// =========================
// ORDER WITHOUT SMS
// =========================

const orderForm = document.getElementById("orderForm");
const orderMessage = document.getElementById("orderMessage");

let sendingOrder = false;

function normalizeGeorgianPhone(phone) {
    const cleanPhone = phone.replace(/\D/g, "");

    if (!/^5[0-9]{8}$/.test(cleanPhone)) {
        return null;
    }

    return "+995" + cleanPhone;
}

if (orderForm) {
    orderForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (sendingOrder) return;

        if (cart.length === 0) {
            orderMessage.textContent = "კალათა ცარიელია!";
            return;
        }

        const customerName =
            document.getElementById("customerName").value.trim();

        const customerPhone =
            document.getElementById("customerPhone").value.trim();

        const customerAddress =
            document.getElementById("customerAddress").value.trim();

        const normalizedPhone =
            normalizeGeorgianPhone(customerPhone);

        if (customerName.length < 3) {
            orderMessage.textContent = "შეიყვანე სწორი სახელი.";
            return;
        }

        if (!normalizedPhone) {
            orderMessage.textContent =
                "შეიყვანე სწორი ქართული მობილურის ნომერი.";
            return;
        }

        if (customerAddress.length < 8) {
            orderMessage.textContent =
                "გთხოვ, სწორად შეიყვანე მისამართი.";
            return;
        }

        const total = cart.reduce(function (sum, item) {
            return sum + item.price * item.quantity;
        }, 0);

        const newOrder = {
            customer_name: customerName,
            phone: normalizedPhone,
            address: customerAddress
                + " | მიწოდება: " + document.getElementById("deliveryDate").value.replace("T", " ")
                + " | ბარათი: " + (document.getElementById("cardMessage").value.trim() || "-"),
            items: cart.map(function (item) {
                return {
                    id: item.id,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity
                };
            }),
            total: total,
            status: "მოლოდინში"
        };

        const submitButton =
            orderForm.querySelector("button[type='submit']");

        sendingOrder = true;
        submitButton.disabled = true;
        orderMessage.textContent = "შეკვეთა იგზავნება...";

        try {
            const { error } = await supabaseClient
                .from("orders")
                .insert([newOrder]);

            if (error) {
                console.error(error);
                orderMessage.textContent =
                    "შეკვეთა ვერ გაიგზავნა. სცადე თავიდან.";
                return;
            }

            cart = [];
            updateCart();
            orderForm.reset();

            orderMessage.textContent =
                "შეკვეთა წარმატებით გაიგზავნა! მალე დაგიკავშირდებით.";

            setTimeout(function () {
                if (cartModal) cartModal.hidden = true;
                orderMessage.textContent = "";
            }, 4000);

        } catch (error) {
            console.error(error);
            orderMessage.textContent =
                "მოხდა შეცდომა. სცადე მოგვიანებით.";
        } finally {
            sendingOrder = false;
            submitButton.disabled = false;
        }
    });
}



// =========================
// ADMIN PAGE
// =========================

function checkAdminPage() {
    const adminPanel = document.getElementById("adminPanel");
    if (!adminPanel) return;

    adminPanel.hidden = window.location.hash !== "#admin";
}

checkAdminPage();

window.addEventListener("hashchange", checkAdminPage);


// =========================
// ADMIN LOGIN
// =========================

const loginForm = document.getElementById("adminLoginForm");
const loginMessage = document.getElementById("loginMessage");
const adminLogin = document.getElementById("adminLogin");
const adminDashboard = document.getElementById("adminDashboard");

function showDashboard(isLoggedIn) {
    if (adminLogin) {
        adminLogin.hidden = isLoggedIn;
    }

    if (adminDashboard) {
        adminDashboard.hidden = !isLoggedIn;
    }

    if (isLoggedIn) {
        loadAdminProducts();
        loadAdminOrders();
    }
}

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        loginMessage.textContent = "მიმდინარეობს შესვლა...";

        const email = document.getElementById("adminEmail").value;
        const password = document.getElementById("adminPassword").value;

        const { error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            loginMessage.textContent = "ელფოსტა ან პაროლი არასწორია.";
            console.log(error);
            return;
        }

        loginMessage.textContent = "";
        showDashboard(true);
    });
}


// Check existing login

async function checkLogin() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        console.log(error);
        return;
    }

    // Session alone does not prove that the user is an admin.
    // Admin access must also be protected by Supabase RLS policies.
    showDashboard(false);
}

checkLogin();


// =========================
// LOGOUT
// =========================

const logoutButton = document.getElementById("adminLogout");

if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            console.log(error);
            return;
        }

        showDashboard(false);
    });
}


// =========================
// ADD / EDIT PRODUCT
// =========================

const productForm = document.getElementById("productForm");
const productMessage = document.getElementById("productMessage");

if (productForm) {
    productForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("productName").value.trim();
        const price = Number(document.getElementById("productPrice").value);

        const imageInput = document.getElementById("productImage");
        const file = imageInput.files[0];

        const saveButton = document.getElementById("saveProduct");

        if (!name || !Number.isFinite(price) || price < 0) {
            productMessage.textContent = "შეამოწმე სახელი და ფასი.";
            return;
        }

        if (!editingProductId && !file) {
            productMessage.textContent = "აირჩიე პროდუქტის ფოტო.";
            return;
        }

        saveButton.disabled = true;
        productMessage.textContent = "მიმდინარეობს შენახვა...";

        let imageUrl = "";

        try {
            if (file) {
                const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
                const filePath = Date.now() + "-" + safeName;

                const { error: uploadError } = await supabaseClient
                    .storage
                    .from("bouquet-photos")
                    .upload(filePath, file);

                if (uploadError) {
                    productMessage.textContent =
                        "ფოტოს ატვირთვა ვერ მოხერხდა.";
                    console.log(uploadError);
                    return;
                }

                const { data: publicData } = supabaseClient
                    .storage
                    .from("bouquet-photos")
                    .getPublicUrl(filePath);

                imageUrl = publicData.publicUrl;
            }

            let result;

            if (editingProductId) {
                const updateData = {
                    name: name,
                    price: price
                };

                if (imageUrl) {
                    updateData.image_url = imageUrl;
                }

                result = await supabaseClient
                    .from("products")
                    .update(updateData)
                    .eq("id", editingProductId);

            } else {
                result = await supabaseClient
                    .from("products")
                    .insert([{
                        name: name,
                        price: price,
                        image_url: imageUrl
                    }]);
            }

            if (result.error) {
                productMessage.textContent =
                    "პროდუქტის შენახვა ვერ მოხერხდა.";
                console.log(result.error);
                return;
            }

            productMessage.textContent = editingProductId
                ? "პროდუქტი განახლდა!"
                : "პროდუქტი დაემატა!";

            editingProductId = null;
            productForm.reset();

            document.getElementById("productImage").required = true;
            saveButton.textContent = "პროდუქტის დამატება";

            await loadProducts();
            await loadAdminProducts();

        } catch (error) {
            console.error(error);
            productMessage.textContent = "მოხდა შეცდომა.";
        } finally {
            saveButton.disabled = false;
        }
    });
}


// =========================
// ADMIN PRODUCT LIST
// =========================

async function loadAdminProducts() {
    const list = document.getElementById("adminProductList");
    if (!list) return;

    list.innerHTML = "<p>იტვირთება...</p>";

    const { data, error } = await supabaseClient
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        list.textContent = "პროდუქტების ჩატვირთვა ვერ მოხერხდა.";
        console.log(error);
        return;
    }

    list.innerHTML = "";

    (data || []).forEach(function (product) {
        const card = document.createElement("div");
        card.className = "admin-product-card";

        const img = document.createElement("img");
        img.src = product.image_url;
        img.alt = product.name;

        const name = document.createElement("h4");
        name.textContent = product.name;

        const price = document.createElement("p");
        price.textContent = product.price + " ₾";

        const editButton = document.createElement("button");
        editButton.textContent = "რედაქტირება";

        editButton.addEventListener("click", function () {
            editingProductId = product.id;

            document.getElementById("productName").value = product.name;
            document.getElementById("productPrice").value = product.price;
            document.getElementById("productImage").required = false;

            document.getElementById("saveProduct").textContent =
                "ცვლილებების შენახვა";

            productMessage.textContent =
                "ახლა შეცვალე პროდუქტის მონაცემები.";

            productForm.scrollIntoView({
                behavior: "smooth"
            });
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "წაშლა";

        deleteButton.addEventListener("click", async function () {
            if (!confirm("ნამდვილად გინდა პროდუქტის წაშლა?")) return;

            const { error } = await supabaseClient
                .from("products")
                .delete()
                .eq("id", product.id);

            if (error) {
                alert("პროდუქტის წაშლა ვერ მოხერხდა.");
                console.log(error);
                return;
            }

            await loadProducts();
            await loadAdminProducts();
        });

        card.append(img, name, price, editButton, deleteButton);
        list.appendChild(card);
    });
}


// =========================
// ADMIN ORDERS
// =========================

async function loadAdminOrders() {
    const list = document.getElementById("adminOrdersList");
    if (!list) return;

    list.innerHTML = "<p>შეკვეთები იტვირთება...</p>";

    const { data, error } = await supabaseClient
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.log(error);
        list.textContent = "შეკვეთების ჩატვირთვა ვერ მოხერხდა.";
        return;
    }

    list.innerHTML = "";

    if (!data || data.length === 0) {
        list.textContent = "შეკვეთები ჯერ არ არის.";
        return;
    }

    data.forEach(function (order) {
        const card = document.createElement("div");
        card.className = "admin-order-card";

        const name = document.createElement("h4");
        name.textContent = order.customer_name;

        const phone = document.createElement("p");
        phone.textContent = "ტელეფონი: " + order.phone;

        const address = document.createElement("p");
        address.textContent = "მისამართი: " + order.address;

        const itemsTitle = document.createElement("h4");
        itemsTitle.textContent = "პროდუქტები:";

        const items = document.createElement("ul");

        (order.items || []).forEach(function (item) {
            const li = document.createElement("li");

            li.textContent =
                item.name + " × " + item.quantity +
                " — " + (item.price * item.quantity) + " ₾";

            items.appendChild(li);
        });

        const total = document.createElement("p");
        total.textContent = "ჯამი: " + order.total + " ₾";

        const status = document.createElement("p");
        status.textContent = "სტატუსი: " + (order.status || "მოლოდინში");

        const date = document.createElement("p");
        date.textContent =
            "თარიღი: " +
            new Date(order.created_at).toLocaleString("ka-GE");

        let whatsappPhone = String(order.phone).replace(/\D/g, "");

        if (whatsappPhone.startsWith("0")) {
            whatsappPhone = "995" + whatsappPhone.substring(1);
        } else if (whatsappPhone.length === 9) {
            whatsappPhone = "995" + whatsappPhone;
        }

        const whatsappButton = document.createElement("a");
        whatsappButton.className = "order-whatsapp-button";
        whatsappButton.textContent = "WhatsApp-ით დაკავშირება";
        whatsappButton.href =
            "https://wa.me/" + whatsappPhone +
            "?text=" + encodeURIComponent(
                "გამარჯობა! გიკავშირდებით T&N Flowers-დან. გვინდა თქვენი შეკვეთის დადასტურება."
            );

        whatsappButton.target = "_blank";
        whatsappButton.rel = "noopener noreferrer";

        const confirmButton = document.createElement("button");
        confirmButton.className = "order-confirm-button";

        const isConfirmed = order.status === "დადასტურებული";

        confirmButton.textContent = isConfirmed
            ? "უკვე დადასტურებულია"
            : "შეკვეთის დადასტურება";

        confirmButton.disabled = isConfirmed;

        confirmButton.addEventListener("click", async function () {
            if (!confirm("დარწმუნებული ხარ, რომ შეკვეთა დადასტურებულია?")) {
                return;
            }

            confirmButton.disabled = true;
            confirmButton.textContent = "მიმდინარეობს...";

            const { error } = await supabaseClient
                .from("orders")
                .update({ status: "დადასტურებული" })
                .eq("id", order.id);

            if (error) {
                console.log(error);
                alert("შეკვეთის განახლება ვერ მოხერხდა.");
                confirmButton.disabled = false;
                confirmButton.textContent = "შეკვეთის დადასტურება";
                return;
            }

            await loadAdminOrders();
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "order-delete-button";
        deleteButton.textContent = "შეკვეთის წაშლა";

        deleteButton.addEventListener("click", async function () {
            if (!confirm("ნამდვილად გინდა ამ შეკვეთის წაშლა?")) {
                return;
            }

            deleteButton.disabled = true;
            deleteButton.textContent = "მიმდინარეობს...";

            const { error } = await supabaseClient
                .from("orders")
                .delete()
                .eq("id", order.id);

            if (error) {
                console.log(error);
                alert("შეკვეთის წაშლა ვერ მოხერხდა.");
                deleteButton.disabled = false;
                deleteButton.textContent = "შეკვეთის წაშლა";
                return;
            }

            await loadAdminOrders();
        });

        card.append(
            name,
            phone,
            address,
            itemsTitle,
            items,
            total,
            status,
            date,
            whatsappButton,
            confirmButton,
            deleteButton
        );

        list.appendChild(card);
    });
}


// =========================
// START
// =========================

loadProducts();
updateCart();
