const DEFAULT_API =
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000/api"
    : "https://codealpha-social-media-platform-x7qh.onrender.com/api");

export const getApiUrl = () => DEFAULT_API;

export async function apiRequest(path, { method = "GET", token, body, isFormData = false } = {}) {
  const headers = {};
  if (token) headers["Authorization"] = token;
  if (!isFormData && body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${DEFAULT_API}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
}

export const getAvatarUrl = (user) => {
  if (!user) return "https://api.dicebear.com/7.x/initials/svg?seed=IG&backgroundType=gradientLinear";
  if (user.profilePic) return user.profilePic;
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
    user.username || "User"
  )}&backgroundType=gradientLinear`;
};
