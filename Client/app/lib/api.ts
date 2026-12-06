const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export const API_URL = apiUrl.replace(/\/$/, "");
export const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || API_URL.replace(/\/api$/, "");
