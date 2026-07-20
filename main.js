let products = [];
let selectedProduct = null;
let showPhone2 = false;
let noteCount = 1;

const productsGrid = document.getElementById("products-grid");
const modal = document.getElementById("buy-modal");
const modalOverlay = document.getElementById("modal-overlay");
const buyForm = document.getElementById("buy-form");
const phone2Group = document.getElementById("phone2-group");
const togglePhone2Btn = document.getElementById("toggle-phone2");
const notesContainer = document.getElementById("notes-container");
const addNoteBtn = document.getElementById("add-note-btn");
const modalProductName = document.getElementById("modal-product-name");
const modalProductPrice = document.getElementById("modal-product-price");
const toast = document.getElementById("toast");

function showToast(message, type = "success") {
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  setTimeout(() => {
    toast.className = "toast";
  }, 3500);
}

function renderProducts() {
  if (!products.length) {
    productsGrid.innerHTML = `<p class="empty-state" data-i18n="noProducts">${t("noProducts")}</p>`;
    return;
  }

  productsGrid.innerHTML = products
    .map(
      (p) => `
    <article class="product-card">
      <div class="product-image">
        <img src="${p.image}" alt="${productName(p)}" loading="lazy" />
      </div>
      <div class="product-body">
        <h3>${productName(p)}</h3>
        <p>${productDesc(p)}</p>
        <div class="product-footer">
          <span class="price">${formatPrice(p.price)}</span>
          <button class="btn btn-primary" data-buy="${p.id}">${t("buy")}</button>
        </div>
      </div>
    </article>
  `
    )
    .join("");

  productsGrid.querySelectorAll("[data-buy]").forEach((btn) => {
    btn.addEventListener("click", () => openBuyModal(btn.dataset.buy));
  });
}

async function loadProducts() {
  productsGrid.innerHTML = `<p class="empty-state" data-i18n="loading">${t("loading")}</p>`;
  try {
    products = await api("/api/products");
    renderProducts();
  } catch {
    productsGrid.innerHTML = `<p class="empty-state">${t("orderError")}</p>`;
  }
}

function openBuyModal(productId) {
  selectedProduct = products.find((p) => p.id === productId);
  if (!selectedProduct) return;

  showPhone2 = false;
  noteCount = 1;
  buyForm.reset();
  phone2Group.hidden = true;
  togglePhone2Btn.textContent = t("addPhone");
  notesContainer.innerHTML = `
    <div class="note-row">
      <textarea name="note" rows="2" data-i18n-placeholder="notePlaceholder" placeholder="${t("notePlaceholder")}"></textarea>
    </div>
  `;

  modalProductName.textContent = productName(selectedProduct);
  modalProductPrice.textContent = formatPrice(selectedProduct.price);
  modal.hidden = false;
  modalOverlay.hidden = false;
  document.body.classList.add("modal-open");
}

function closeBuyModal() {
  modal.hidden = true;
  modalOverlay.hidden = true;
  document.body.classList.remove("modal-open");
  selectedProduct = null;
}

togglePhone2Btn.addEventListener("click", () => {
  showPhone2 = !showPhone2;
  phone2Group.hidden = !showPhone2;
  togglePhone2Btn.textContent = showPhone2 ? t("removePhone") : t("addPhone");
  if (!showPhone2) document.getElementById("phone2").value = "";
});

addNoteBtn.addEventListener("click", () => {
  noteCount += 1;
  const row = document.createElement("div");
  row.className = "note-row";
  row.innerHTML = `
    <textarea name="note" rows="2" placeholder="${t("notePlaceholder")}"></textarea>
    <button type="button" class="btn-text remove-note">${t("removeNote")}</button>
  `;
  row.querySelector(".remove-note").addEventListener("click", () => {
    row.remove();
  });
  notesContainer.appendChild(row);
});

buyForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!selectedProduct) return;

  const formData = new FormData(buyForm);
  const notes = [...buyForm.querySelectorAll("textarea[name='note']")]
    .map((el) => el.value.trim())
    .filter(Boolean);

  const payload = {
    productId: selectedProduct.id,
    phone1: formData.get("phone1"),
    phone2: showPhone2 ? formData.get("phone2") : "",
    location: formData.get("location"),
    notes,
  };

  const submitBtn = buyForm.querySelector("[type='submit']");
  submitBtn.disabled = true;

  try {
    const result = await api("/api/orders", { method: "POST", body: JSON.stringify(payload) });
    closeBuyModal();
    showToast(t("orderSuccess").replace("{id}", result.orderId.slice(0, 8).toUpperCase()), "success");
  } catch (err) {
    showToast(err.message || t("orderError"), "error");
  } finally {
    submitBtn.disabled = false;
  }
});

document.getElementById("close-modal").addEventListener("click", closeBuyModal);
modalOverlay.addEventListener("click", closeBuyModal);

window.addEventListener("languageChanged", () => {
  renderProducts();
  if (selectedProduct) {
    modalProductName.textContent = productName(selectedProduct);
    togglePhone2Btn.textContent = showPhone2 ? t("removePhone") : t("addPhone");
  }
});

loadProducts();
