/* AeroPerks AI — Auth Page JS */
const API = "http://localhost:4000";

// ─── Tab switching ──────────────────────────────────────────────────
function switchTab(tab) {
  document.getElementById("loginForm").style.display  = tab === "login"  ? "block" : "none";
  document.getElementById("signupForm").style.display = tab === "signup" ? "block" : "none";
  document.getElementById("tabLogin").classList.toggle("active",  tab === "login");
  document.getElementById("tabSignup").classList.toggle("active", tab === "signup");
  clearMessages();
}

// ─── Message helpers ────────────────────────────────────────────────
function showError(msg) {
  const el = document.getElementById("errorBox");
  el.textContent = "⚠️  " + msg;
  el.classList.add("show");
  document.getElementById("successBox").classList.remove("show");
}
function showSuccess(msg) {
  const el = document.getElementById("successBox");
  el.textContent = "✅  " + msg;
  el.classList.add("show");
  document.getElementById("errorBox").classList.remove("show");
}
function clearMessages() {
  document.getElementById("errorBox").classList.remove("show");
  document.getElementById("successBox").classList.remove("show");
}

// ─── Loading state ──────────────────────────────────────────────────
function setLoading(btnId, spinnerId, textId, loading) {
  document.getElementById(btnId).disabled = loading;
  document.getElementById(spinnerId).style.display = loading ? "block" : "none";
  document.getElementById(textId).style.display    = loading ? "none"  : "inline";
}

// ─── Show dashboard after auth ──────────────────────────────────────
function showDashboard(user) {
  document.getElementById("loginForm").style.display  = "none";
  document.getElementById("signupForm").style.display = "none";
  document.getElementById("dashboardPreview").classList.add("show");
  document.getElementById("dashWelcome").textContent  = `Welcome, ${user.name}! 🎉`;
  document.querySelector(".auth-tabs").style.display  = "none";
  showSuccess(`Signed in as ${user.email}`);
}

// ─── Logout ─────────────────────────────────────────────────────────
function handleLogout() {
  localStorage.removeItem("ap_token");
  localStorage.removeItem("ap_user");
  location.reload();
}

// ─── Login ──────────────────────────────────────────────────────────
async function handleLogin() {
  clearMessages();
  const email    = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;
  if (!email || !password) { showError("Please enter your email and password."); return; }

  setLoading("loginBtn", "loginSpinner", "loginBtnText", true);
  try {
    const res  = await fetch(`${API}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Login failed");
    localStorage.setItem("ap_token", data.token);
    localStorage.setItem("ap_user",  JSON.stringify(data.user));
    showDashboard(data.user);
  } catch (e) {
    showError(e.message);
  } finally {
    setLoading("loginBtn", "loginSpinner", "loginBtnText", false);
  }
}

// ─── Signup ─────────────────────────────────────────────────────────
async function handleSignup() {
  clearMessages();
  const name     = document.getElementById("signupName").value.trim();
  const email    = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value;
  if (!name || !email || !password) { showError("Please fill in all fields."); return; }
  if (password.length < 6) { showError("Password must be at least 6 characters."); return; }

  setLoading("signupBtn", "signupSpinner", "signupBtnText", true);
  try {
    const res  = await fetch(`${API}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Signup failed");
    localStorage.setItem("ap_token", data.token);
    localStorage.setItem("ap_user",  JSON.stringify(data.user));
    showDashboard(data.user);
  } catch (e) {
    showError(e.message);
  } finally {
    setLoading("signupBtn", "signupSpinner", "signupBtnText", false);
  }
}

// ─── Enter key support ───────────────────────────────────────────────
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const loginVisible  = document.getElementById("loginForm").style.display  !== "none";
  const signupVisible = document.getElementById("signupForm").style.display !== "none";
  if (loginVisible)  handleLogin();
  if (signupVisible) handleSignup();
});

// ─── Auto-restore session ────────────────────────────────────────────
(function restoreSession() {
  const token = localStorage.getItem("ap_token");
  const user  = localStorage.getItem("ap_user");
  if (token && user) {
    try { showDashboard(JSON.parse(user)); } catch {}
  }
})();
