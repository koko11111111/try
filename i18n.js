const translations = {
  en: {
    brand: "Buy",
    tagline: "Shop smart. Order fast.",
    navProducts: "Products",
    navAdmin: "Admin",
    heroTitle: "Discover products you'll love",
    heroSubtitle: "Browse our catalog, tap Buy, and we'll handle the rest.",
    buy: "Buy",
    price: "Price",
    phone: "Phone number",
    phone2: "Second phone (optional)",
    addPhone: "+ Add second phone",
    removePhone: "Remove second phone",
    location: "Delivery location",
    notes: "Notes",
    addNote: "+ Add another note",
    removeNote: "Remove",
    notePlaceholder: "Write a note…",
    submitOrder: "Submit order",
    cancel: "Cancel",
    orderSuccess: "Order placed! Reference: {id}. We'll contact you soon.",
    orderError: "Could not place order. Please try again.",
    required: "Required",
    close: "Close",
    loading: "Loading products…",
    noProducts: "No products available yet.",
    footer: "© 2026 Buy. All rights reserved.",
    langEn: "English",
    langAr: "Arabic",
  },
  ar: {
    brand: "باي",
    tagline: "تسوق بذكاء. اطلب بسرعة.",
    navProducts: "المنتجات",
    navAdmin: "لوحة التحكم",
    heroTitle: "اكتشف منتجات ستحبها",
    heroSubtitle: "تصفح منتجاتنا، اضغط شراء، ونحن نتولى الباقي.",
    buy: "شراء",
    price: "السعر",
    phone: "رقم الهاتف",
    phone2: "رقم هاتف ثاني (اختياري)",
    addPhone: "+ إضافة رقم ثاني",
    removePhone: "إزالة الرقم الثاني",
    location: "موقع التوصيل",
    notes: "ملاحظات",
    addNote: "+ إضافة ملاحظة",
    removeNote: "إزالة",
    notePlaceholder: "اكتب ملاحظة…",
    submitOrder: "إرسال الطلب",
    cancel: "إلغاء",
    orderSuccess: "تم إرسال الطلب! رقم الطلب: {id}. سنتواصل معك قريباً.",
    orderError: "تعذر إرسال الطلب. حاول مرة أخرى.",
    required: "مطلوب",
    close: "إغلاق",
    loading: "جاري تحميل المنتجات…",
    noProducts: "لا توجد منتجات حالياً.",
    footer: "© 2026 باي. جميع الحقوق محفوظة.",
    langEn: "English",
    langAr: "العربية",
  },
};

let currentLang = localStorage.getItem("buy-lang") || "en";

function t(key) {
  return translations[currentLang][key] || translations.en[key] || key;
}

function setLanguage(lang) {
  currentLang = lang;
  localStorage.setItem("buy-lang", lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (key) el.placeholder = t(key);
  });
  document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.langBtn === lang);
  });
  window.dispatchEvent(new CustomEvent("languageChanged", { detail: { lang } }));
}

function productName(product) {
  return currentLang === "ar" ? product.nameAr : product.nameEn;
}

function productDesc(product) {
  return currentLang === "ar" ? product.descAr : product.descEn;
}

function formatPrice(price) {
  return `$${Number(price).toFixed(2)}`;
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
    btn.addEventListener("click", () => setLanguage(btn.dataset.langBtn));
  });
  setLanguage(currentLang);
});
