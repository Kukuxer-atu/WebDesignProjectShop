require("dotenv").config();

const path = require("path");
const express = require("express");
const exphbs = require("express-handlebars");
const session = require("express-session");

const passport = require("./config/passport");
const authRoutes = require("./routes/auth");
const products = require("./data/products.json");

const app = express();
const PORT = process.env.PORT || 3000;


/* =========================================
   HANDLEBARS CONFIGURATION
========================================= */

app.engine("hbs", exphbs.engine({
    extname: ".hbs",
    defaultLayout: "default",
    layoutsDir: path.join(__dirname, "views/layouts"),
    partialsDir: path.join(__dirname, "views/partials"),

    helpers: {
        euro: (amount) => "€" + Number(amount).toFixed(2)
    }
}));

app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));


/* =========================================
   STATIC FILES
========================================= */

app.use(express.static(path.join(__dirname, "public")));


/* =========================================
   SESSION AND AUTHENTICATION
========================================= */

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 24 * 60 * 60 * 1000
    }
}));

app.use(passport.initialize());
app.use(passport.session());

app.use("/auth", authRoutes);

// Make the logged-in user available in all templates.
app.use((req, res, next) => {
    res.locals.user = req.user || null;
    next();
});


/* =========================================
   HOME PAGE
========================================= */

app.get("/", (req, res) => {
    res.render("pages/index", {
        head: { title: "Home | CactuShop" },
        state: { home: true },
        pageCss: "home.min.css"
    });
});


/* =========================================
   ABOUT US PAGE
========================================= */

app.get("/about", (req, res) => {
    res.render("pages/about", {
        head: { title: "About Us | CactuShop" },
        state: { about: true },
        pageCss: "about.min.css"
    });
});


/* =========================================
   SHOP PAGE
========================================= */

app.get("/shop", (req, res) => {
    const categoryNames = ["Tall", "Round", "Sharp", "Columnar"];
    const requestedCategory = req.query.category;

    // Check whether the selected category exists.
    const selectedCategory = categoryNames.includes(requestedCategory)
        ? requestedCategory
        : "";

    // Show filtered products or all products.
    const filteredProducts = selectedCategory
        ? products.filter(product => product.category === selectedCategory)
        : products;

    // Prepare category links for the template.
    const categories = categoryNames.map(name => ({
        name: name,
        url: "/shop?category=" + encodeURIComponent(name),
        active: name === selectedCategory
    }));

    res.render("pages/shop", {
        head: { title: "Shop | CactuShop" },
        state: { shop: true },
        pageCss: "shop.min.css",

        products: filteredProducts,
        categories: categories,
        selectedCategory: selectedCategory
    });
});


/* =========================================
   PRODUCT DETAILS
========================================= */

app.get("/product/:id", (req, res) => {
    const product = products.find(
        item => String(item.id) === String(req.params.id)
    );

    if (!product) {
        return res.status(404).send("Product not found");
    }

    res.render("pages/product", {
        head: { title: product.name + " | CactuShop" },
        state: { product: true },
        pageCss: "product.min.css",
        product: product
    });
});


/* =========================================
   SHOPPING CART
========================================= */

app.get("/cart", (req, res) => {
    res.render("pages/cart", {
        head: { title: "Cart | CactuShop" },
        state: { cart: true },
        pageCss: "cart.min.css"
    });
});


/* =========================================
   CONTACT PAGE
========================================= */

/* =========================================
   CONTACT PAGE
========================================= */

app.get("/contact", (req, res) => {
    res.render("pages/contact", {
        head: { title: "Contact | CactuShop" },
        state: { contact: true },
        pageCss: "contact.min.css"
    });
});

app.post("/contact", (req, res) => {
    res.render("pages/contact", {
        head: { title: "Contact | CactuShop" },
        state: { contact: true },
        pageCss: "contact.min.css",
        success: "Form submitted successfully."
    });
});


/* =========================================
   PRODUCT API
========================================= */

app.get("/api/products", (req, res) => {
    res.json(products);
});


/* =========================================
   404 PAGE
========================================= */

app.use((req, res) => {
    res.status(404).render("pages/404", {
        head: { title: "Page Not Found | CactuShop" }
    });
});


/* =========================================
   START SERVER
========================================= */

app.listen(PORT, () => {
    console.log(`CactuShop running at http://localhost:${PORT}`);
});