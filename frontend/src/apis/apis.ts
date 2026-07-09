import axios from "axios";
import { SignInRequest, SignUpRequest } from "@/types/type";

const baseURL = "http://localhost:8081";
const api = axios.create({ baseURL });

// Mapped Auth to Spring Boot A/B testing backend
export const signInApi = (signInRequest: SignInRequest, role: string) => {
  const backendRole = role.toUpperCase() === "ADMIN" ? "ADMIN" : role.toUpperCase() === "DOCTOR" || role.toUpperCase() === "OWNER" ? "OWNER" : "VIEWER";
  return api.post(`/api/auth/login`, {
    email: signInRequest.email,
    password: signInRequest.password,
    role: backendRole
  });
};

export const signUpApi = (signUpRequest: Omit<SignUpRequest, 'role'>, role: string) => {
  const backendRole = role.toUpperCase() === "ADMIN" ? "ADMIN" : role.toUpperCase() === "DOCTOR" || role.toUpperCase() === "OWNER" ? "OWNER" : "VIEWER";
  return api.post(`/api/auth/register`, {
    username: signUpRequest.name,
    email: signUpRequest.email,
    password: signUpRequest.password,
    role: backendRole,
    profile: "/images/user-default.png"
  });
};

export const signInByGoogleApi = (code: string, role: string) => {
  const backendRole = role.toUpperCase() === "ADMIN" ? "ADMIN" : role.toUpperCase() === "DOCTOR" || role.toUpperCase() === "OWNER" ? "OWNER" : "VIEWER";
  return api.post(`/api/auth/google`, { code, role: backendRole });
};

export const userApi = () => {
  return api.get('/api/auth/users');
};