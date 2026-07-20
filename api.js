const API_BASE = "";

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = localStorage.getItem("buy-token");
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

function getToken() {
  return localStorage.getItem("buy-token");
}

function setToken(token) {
  if (token) localStorage.setItem("buy-token", token);
  else localStorage.removeItem("buy-token");
}

function getUser() {
  const raw = localStorage.getItem("buy-user");
  return raw ? JSON.parse(raw) : null;
}

function setUser(user) {
  if (user) localStorage.setItem("buy-user", JSON.stringify(user));
  else localStorage.removeItem("buy-user");
}

function logout() {
  setToken(null);
  setUser(null);
}
