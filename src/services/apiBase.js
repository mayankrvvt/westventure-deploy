const configured = window.WEST_VENTURES_API || import.meta.env.VITE_API_URL;
export const API_URL = (configured || (import.meta.env.DEV ? "http://localhost:5050" : "")).replace(/\/+$/, "");
