import axios from "axios";

const auth = axios.create({baseURL: "/api/users", withCredentials: true, timeout: Number(import.meta.env.VITE_API_TIMEOUT_MS)});

export const loginRequest = (username: string, password: string) => auth.post("/login", {username, password});
export const registerRequest = (username: string, password: string) => auth.post("/register", {username, password});
export const logoutRequest = () => auth.post("/logout");
