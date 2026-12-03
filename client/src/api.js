const BASE = import.meta.env.VITE_API_URL || "";
const TOKEN_KEY = "neosight_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function handleUnauthorized(res) {
  if (res.status === 401 && getToken()) {
    setToken(null);
    window.dispatchEvent(new Event("neosight:logout"));
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    // no JSON body
  }

  handleUnauthorized(res);
  if (!res.ok) throw new Error(data?.message || "Could not reach the server");
  return data;
}

// Download a file (e.g. Excel) from the server
export async function downloadFile(path, filename) {
  const res = await fetch(`${BASE}/api${path}`, { headers: authHeaders() });
  handleUnauthorized(res);
  if (!res.ok) throw new Error("Download failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}