const authForm = document.getElementById("auth-form");
const authError = document.getElementById("auth-error");
const authTitle = document.getElementById("auth-title");
const authSubtitle = document.getElementById("auth-subtitle");
const nameGroup = document.getElementById("name-group");
const submitBtn = document.getElementById("auth-submit");
const toggleMode = document.getElementById("toggle-mode");

const mode = document.body.dataset.authMode || "login";
let isSignup = mode === "signup";

function updateModeUI() {
  if (isSignup) {
    authTitle.textContent = "Create admin account";
    authSubtitle.textContent = "Only authorized admin emails can sign up.";
    submitBtn.textContent = "Sign up";
    toggleMode.innerHTML = 'Already have an account? <a href="login.html">Log in</a>';
    nameGroup.hidden = false;
    document.getElementById("name").required = true;
  } else {
    authTitle.textContent = "Admin login";
    authSubtitle.textContent = "Sign in to manage products and orders.";
    submitBtn.textContent = "Log in";
    toggleMode.innerHTML = 'Need an account? <a href="signup.html">Sign up</a>';
    nameGroup.hidden = true;
    document.getElementById("name").required = false;
  }
}

if (getToken()) {
  window.location.href = "dashboard.html";
}

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.hidden = true;
  submitBtn.disabled = true;

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const name = document.getElementById("name").value;

  try {
    const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login";
    const body = isSignup ? { name, email, password } : { email, password };
    const data = await api(endpoint, { method: "POST", body: JSON.stringify(body) });
    setToken(data.token);
    setUser(data.user);
    window.location.href = "dashboard.html";
  } catch (err) {
    authError.textContent = err.message;
    authError.hidden = false;
  } finally {
    submitBtn.disabled = false;
  }
});

updateModeUI();
