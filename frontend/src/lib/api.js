import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
});

// Call once near the app root (see App.jsx) so every request carries a
// fresh Clerk session token as a Bearer header.
export function attachAuthInterceptor(getToken) {
  api.interceptors.request.use(async (config) => {
    const token = await getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
}
