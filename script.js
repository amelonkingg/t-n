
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

        const orderButton = document.createElement("a");
        orderButton.className = "product-order-button";
        orderButton.href = WOLT_LINK;
        orderButton.target = "_blank";
        orderButton.rel = "noopener noreferrer";
        orderButton.textContent = "შეკვეთა Wolt-ზე";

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

        document.querySelector(".products").appendChild(button);

        button.addEventListener("click", function () {
            visibleCount += 6;
            showProducts();
        });
    }

    button.style.display =
        visibleCount < allProducts.length ? "block" : "none";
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
    }
}


if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        loginMessage.textContent = "მიმდინარეობს შესვლა...";

        const email = document.getElementById("adminEmail").value;
        const password = document.getElementById("adminPassword").value;

        const { data, error } = await supabaseClient.auth.signInWithPassword({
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

    showDashboard(!!data.session);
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

        if (file) {
            const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
            const filePath = Date.now() + "-" + safeName;

            const { error: uploadError } = await supabaseClient
                .storage
                .from("bouquet-photos")
                .upload(filePath, file);

            if (uploadError) {
                productMessage.textContent = "ფოტოს ატვირთვა ვერ მოხერხდა.";
                console.log(uploadError);
                saveButton.disabled = false;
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

        saveButton.disabled = false;

        if (result.error) {
            productMessage.textContent = "პროდუქტის შენახვა ვერ მოხერხდა.";
            console.log(result.error);
            return;
        }

        productMessage.textContent = editingProductId
            ? "პროდუქტი განახლდა!"
            : "პროდუქტი დაემატა!";

        editingProductId = null;

        productForm.reset();

        saveButton.textContent = "პროდუქტის დამატება";

        await loadProducts();
        await loadAdminProducts();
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

    data.forEach(function (product) {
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

            document.getElementById("saveProduct").textContent = "ცვლილებების შენახვა";

            productMessage.textContent = "ახლა შეცვალე პროდუქტის მონაცემები.";

            document.getElementById("productForm").scrollIntoView({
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
// START
// =========================

loadProducts();
const header = document.querySelector(".header");
const contact = document.querySelector(".contact");
const adminPanel = document.querySelector(".admin-panel");

function checkHeaderVisibility() {
    const contactVisible = contact.getBoundingClientRect().top < window.innerHeight;

    const adminVisible = !adminPanel.hidden &&
        adminPanel.getBoundingClientRect().top < window.innerHeight;

    header.style.transform =
        contactVisible || adminVisible
            ? "translateY(-100%)"
            : "translateY(0)";
}

window.addEventListener("scroll", checkHeaderVisibility);
window.addEventListener("hashchange", checkHeaderVisibility);