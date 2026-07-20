require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const { v4: uuidv4 } = require("uuid");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "buy-dev-secret-change-me";
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "kokomina946@gmail.com")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const DATA_DIR = path.join(__dirname, "data");
const FILES = {
  products: path.join(DATA_DIR, "products.json"),
  orders: path.join(DATA_DIR, "orders.json"),
  users: path.join(DATA_DIR, "users.json"),
};

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function seedData() {
  if (!fs.existsSync(FILES.products)) {
    writeJson(FILES.products, [
      {
        id: uuidv4(),
        nameEn: "Premium Wireless Headphones",
        nameAr: "سماعات لاسلكية فاخرة",
        descEn: "Crystal-clear sound with all-day comfort.",
        descAr: "صوت واضح مع راحة طوال اليوم.",
        price: 49.99,
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=400&fit=crop",
        active: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        nameEn: "Smart Watch Pro",
        nameAr: "ساعة ذكية برو",
        descEn: "Track fitness, notifications, and more.",
        descAr: "تتبع اللياقة والإشعارات والمزيد.",
        price: 89.99,
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&h=400&fit=crop",
        active: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        nameEn: "Minimal Backpack",
        nameAr: "حقيبة ظهر أنيقة",
        descEn: "Sleek design for work and travel.",
        descAr: "تصميم أنيق للعمل والسفر.",
        price: 34.99,
        image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&h=400&fit=crop",
        active: true,
        createdAt: new Date().toISOString(),
      },
    ]);
  }

  if (!fs.existsSync(FILES.orders)) writeJson(FILES.orders, []);
  if (!fs.existsSync(FILES.users)) writeJson(FILES.users, []);
}

seedData();

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

let mailer = null;
function getMailer() {
  if (mailer) return mailer;
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;

  mailer = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return mailer;
}

async function notifyAdmins(order, product) {
  const transport = getMailer();
  if (!transport) {
    console.log("[email] SMTP not configured — order saved but email skipped.");
    return;
  }

  const users = readJson(FILES.users, []);
  const adminRecipients = [
    ...new Set([
      ...ADMIN_EMAILS,
      ...users.map((u) => u.email.toLowerCase()),
    ]),
  ];

  const notesText = (order.notes || []).filter(Boolean).join("\n• ") || "—";
  const body = `
New order on Buy

Product: ${product.nameEn} / ${product.nameAr}
Price: $${product.price}

Phone 1: ${order.phone1}
Phone 2: ${order.phone2 || "—"}
Location: ${order.location}

Notes:
• ${notesText}

Order ID: ${order.id}
Time: ${order.createdAt}
  `.trim();

  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: adminRecipients.join(", "),
    subject: `New Buy order — ${product.nameEn}`,
    text: body,
  });
}

// --- Public API ---

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "buy", time: new Date().toISOString() });
});

app.get("/api/products", (req, res) => {
  const products = readJson(FILES.products, []).filter((p) => p.active !== false);
  res.json(products);
});

app.post("/api/orders", async (req, res) => {
  const { productId, phone1, phone2, location, notes } = req.body || {};

  if (!productId || !phone1 || !location) {
    return res.status(400).json({ error: "Product, phone, and location are required." });
  }

  const products = readJson(FILES.products, []);
  const product = products.find((p) => p.id === productId);
  if (!product) return res.status(404).json({ error: "Product not found." });

  const order = {
    id: uuidv4(),
    productId,
    productNameEn: product.nameEn,
    productNameAr: product.nameAr,
    productPrice: product.price,
    phone1: String(phone1).trim(),
    phone2: phone2 ? String(phone2).trim() : "",
    location: String(location).trim(),
    notes: Array.isArray(notes) ? notes.map((n) => String(n).trim()).filter(Boolean) : [],
    status: "new",
    createdAt: new Date().toISOString(),
  };

  const orders = readJson(FILES.orders, []);
  orders.unshift(order);
  writeJson(FILES.orders, orders);

  try {
    await notifyAdmins(order, product);
  } catch (err) {
    console.error("[email] Failed to send:", err.message);
  }

  res.status(201).json({ success: true, orderId: order.id });
});

// --- Auth ---

app.post("/api/auth/signup", async (req, res) => {
  const { name, email, password } = req.body || {};
  const normalizedEmail = (email || "").trim().toLowerCase();

  if (!name || !normalizedEmail || !password) {
    return res.status(400).json({ error: "Name, email, and password are required." });
  }

  if (!ADMIN_EMAILS.includes(normalizedEmail)) {
    return res.status(403).json({ error: "This email is not authorized for admin access." });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters." });
  }

  const users = readJson(FILES.users, []);
  if (users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const user = {
    id: uuidv4(),
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(password, 10),
    role: "admin",
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  writeJson(FILES.users, users);

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
    expiresIn: "7d",
  });

  res.status(201).json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = (email || "").trim().toLowerCase();

  const users = readJson(FILES.users, []);
  const user = users.find((u) => u.email === normalizedEmail);
  if (!user) return res.status(401).json({ error: "Invalid email or password." });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: "Invalid email or password." });

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
    expiresIn: "7d",
  });

  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

app.get("/api/auth/me", authMiddleware, (req, res) => {
  const users = readJson(FILES.users, []);
  const user = users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "User not found." });
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

// --- Admin API ---

app.get("/api/admin/orders", authMiddleware, (req, res) => {
  res.json(readJson(FILES.orders, []));
});

app.get("/api/admin/users", authMiddleware, (req, res) => {
  const users = readJson(FILES.users, []).map(({ passwordHash, ...u }) => u);
  res.json(users);
});

app.get("/api/admin/products", authMiddleware, (req, res) => {
  res.json(readJson(FILES.products, []));
});

app.get("/api/admin/stats", authMiddleware, (req, res) => {
  const orders = readJson(FILES.orders, []);
  const products = readJson(FILES.products, []);
  res.json({
    totalOrders: orders.length,
    newOrders: orders.filter((o) => o.status === "new").length,
    totalProducts: products.length,
    activeProducts: products.filter((p) => p.active !== false).length,
  });
});

app.post("/api/admin/products", authMiddleware, (req, res) => {
  const { nameEn, nameAr, descEn, descAr, price, image } = req.body || {};

  if (!nameEn || !nameAr || price == null) {
    return res.status(400).json({ error: "English name, Arabic name, and price are required." });
  }

  const product = {
    id: uuidv4(),
    nameEn: String(nameEn).trim(),
    nameAr: String(nameAr).trim(),
    descEn: String(descEn || "").trim(),
    descAr: String(descAr || "").trim(),
    price: Number(price),
    image: String(image || "").trim() || "https://images.unsplash.com/photo-1560394704-61c26c0a0b0?w=600&h=400&fit=crop",
    active: true,
    createdAt: new Date().toISOString(),
  };

  const products = readJson(FILES.products, []);
  products.unshift(product);
  writeJson(FILES.products, products);
  res.status(201).json(product);
});

app.put("/api/admin/products/:id", authMiddleware, (req, res) => {
  const products = readJson(FILES.products, []);
  const index = products.findIndex((p) => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Product not found." });

  const current = products[index];
  const updated = {
    ...current,
    nameEn: req.body.nameEn != null ? String(req.body.nameEn).trim() : current.nameEn,
    nameAr: req.body.nameAr != null ? String(req.body.nameAr).trim() : current.nameAr,
    descEn: req.body.descEn != null ? String(req.body.descEn).trim() : current.descEn,
    descAr: req.body.descAr != null ? String(req.body.descAr).trim() : current.descAr,
    price: req.body.price != null ? Number(req.body.price) : current.price,
    image: req.body.image != null ? String(req.body.image).trim() : current.image,
    active: req.body.active != null ? Boolean(req.body.active) : current.active,
  };

  products[index] = updated;
  writeJson(FILES.products, products);
  res.json(updated);
});

app.delete("/api/admin/products/:id", authMiddleware, (req, res) => {
  const products = readJson(FILES.products, []);
  const index = products.findIndex((p) => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Product not found." });

  products.splice(index, 1);
  writeJson(FILES.products, products);
  res.json({ success: true });
});

app.patch("/api/admin/orders/:id/status", authMiddleware, (req, res) => {
  const allowed = ["new", "contacted", "completed", "cancelled"];
  const status = req.body.status;
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: "Invalid status." });
  }

  const orders = readJson(FILES.orders, []);
  const index = orders.findIndex((o) => o.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Order not found." });

  orders[index].status = status;
  writeJson(FILES.orders, orders);
  res.json(orders[index]);
});

app.listen(PORT, () => {
  console.log(`Buy is running at http://localhost:${PORT}`);
  console.log(`Admin emails: ${ADMIN_EMAILS.join(", ")}`);
  if (JWT_SECRET === "buy-dev-secret-change-me") {
    console.warn("[warn] Set a strong JWT_SECRET in .env before going live.");
  }
  if (!process.env.SMTP_PASS || process.env.SMTP_PASS === "your-gmail-app-password") {
    console.warn("[warn] SMTP not configured — order emails will not send.");
  }
});
