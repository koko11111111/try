const ordersTable = document.getElementById("orders-table");
const productsTable = document.getElementById("products-table");
const usersTable = document.getElementById("users-table");
const productForm = document.getElementById("product-form");
const adminName = document.getElementById("admin-name");
const logoutBtn = document.getElementById("logout-btn");
const statsRow = document.getElementById("stats-row");
const tabButtons = document.querySelectorAll("[data-tab]");
const tabPanels = document.querySelectorAll("[data-panel]");

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function requireAuth() {
  if (!getToken()) {
    window.location.href = "login.html";
    return false;
  }
  try {
    const user = await api("/api/auth/me");
    setUser(user);
    adminName.textContent = user.name;
    return true;
  } catch {
    logout();
    window.location.href = "login.html";
    return false;
  }
}

function switchTab(tab) {
  tabButtons.forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === tab));
  tabPanels.forEach((panel) => {
    panel.hidden = panel.dataset.panel !== tab;
  });
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

logoutBtn.addEventListener("click", () => {
  logout();
  window.location.href = "login.html";
});

function formatDate(iso) {
  return new Date(iso).toLocaleString();
}

async function loadStats() {
  const stats = await api("/api/admin/stats");
  statsRow.innerHTML = `
    <div class="stat-card">
      <span class="stat-label">Total orders</span>
      <strong class="stat-value">${stats.totalOrders}</strong>
    </div>
    <div class="stat-card stat-highlight">
      <span class="stat-label">New orders</span>
      <strong class="stat-value">${stats.newOrders}</strong>
    </div>
    <div class="stat-card">
      <span class="stat-label">Products</span>
      <strong class="stat-value">${stats.activeProducts}/${stats.totalProducts}</strong>
    </div>
  `;
}

async function updateOrderStatus(orderId, status) {
  try {
    await api(`/api/admin/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    await Promise.all([loadOrders(), loadStats()]);
  } catch (err) {
    alert(err.message);
    loadOrders();
  }
}

async function loadOrders() {
  const orders = await api("/api/admin/orders");
  if (!orders.length) {
    ordersTable.innerHTML = `<tr><td colspan="7" class="empty-cell">No orders yet.</td></tr>`;
    return;
  }

  ordersTable.innerHTML = orders
    .map(
      (o) => `
    <tr>
      <td><code>${escapeHtml(o.id.slice(0, 8))}</code></td>
      <td>${escapeHtml(o.productNameEn)}<br><small>${escapeHtml(o.productNameAr)}</small></td>
      <td>${escapeHtml(o.phone1)}${o.phone2 ? `<br>${escapeHtml(o.phone2)}` : ""}</td>
      <td>${escapeHtml(o.location)}</td>
      <td>${(o.notes || []).map((n) => `<div class="note-chip">${escapeHtml(n)}</div>`).join("") || "—"}</td>
      <td>
        <select class="status-select" data-order="${o.id}">
          ${["new", "contacted", "completed", "cancelled"]
            .map(
              (s) =>
                `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`
            )
            .join("")}
        </select>
      </td>
      <td>${formatDate(o.createdAt)}</td>
    </tr>
  `
    )
    .join("");

  ordersTable.querySelectorAll(".status-select").forEach((select) => {
    select.addEventListener("change", () => {
      updateOrderStatus(select.dataset.order, select.value);
    });
  });
}

async function toggleProduct(id, active) {
  try {
    await api(`/api/admin/products/${id}`, {
      method: "PUT",
      body: JSON.stringify({ active }),
    });
    loadProducts();
    loadStats();
  } catch (err) {
    alert(err.message);
  }
}

async function loadProducts() {
  const products = await api("/api/admin/products");
  if (!products.length) {
    productsTable.innerHTML = `<tr><td colspan="5" class="empty-cell">No products yet.</td></tr>`;
    return;
  }

  productsTable.innerHTML = products
    .map(
      (p) => `
    <tr>
      <td><img class="thumb" src="${escapeHtml(p.image)}" alt="" /></td>
      <td>${escapeHtml(p.nameEn)}<br><small>${escapeHtml(p.nameAr)}</small></td>
      <td>$${Number(p.price).toFixed(2)}</td>
      <td>${p.active ? "Active" : "Hidden"}</td>
      <td class="table-actions">
        <button class="btn btn-secondary btn-sm" data-toggle="${p.id}" data-active="${p.active}">
          ${p.active ? "Hide" : "Show"}
        </button>
        <button class="btn btn-danger btn-sm" data-delete="${p.id}">Remove</button>
      </td>
    </tr>
  `
    )
    .join("");

  productsTable.querySelectorAll("[data-delete]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("Remove this product permanently?")) return;
      try {
        await api(`/api/admin/products/${btn.dataset.delete}`, { method: "DELETE" });
        loadProducts();
        loadStats();
      } catch (err) {
        alert(err.message);
      }
    });
  });

  productsTable.querySelectorAll("[data-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleProduct(btn.dataset.toggle, btn.dataset.active !== "true");
    });
  });
}

async function loadUsers() {
  const users = await api("/api/admin/users");
  if (!users.length) {
    usersTable.innerHTML = `<tr><td colspan="4" class="empty-cell">No admin accounts yet.</td></tr>`;
    return;
  }

  usersTable.innerHTML = users
    .map(
      (u) => `
    <tr>
      <td>${escapeHtml(u.name)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>${escapeHtml(u.role)}</td>
      <td>${formatDate(u.createdAt)}</td>
    </tr>
  `
    )
    .join("");
}

productForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const formData = new FormData(productForm);
  const payload = Object.fromEntries(formData.entries());
  payload.price = Number(payload.price);

  const submitBtn = productForm.querySelector("[type='submit']");
  submitBtn.disabled = true;

  try {
    await api("/api/admin/products", { method: "POST", body: JSON.stringify(payload) });
    productForm.reset();
    await Promise.all([loadProducts(), loadStats()]);
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
  }
});

(async () => {
  const ok = await requireAuth();
  if (!ok) return;
  switchTab("orders");
  await Promise.all([loadStats(), loadOrders(), loadProducts(), loadUsers()]);
})();
