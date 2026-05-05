import axios from "axios";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL?.trim() || "",
  headers: { "Content-Type": "application/json" },
});

export function setAuthToken(token: string | null): void {
  if (token) {
    http.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete http.defaults.headers.common.Authorization;
  }
}

export { http };
