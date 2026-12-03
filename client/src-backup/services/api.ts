
export const API_URL = "http://localhost:5000/api";

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface LoginResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: User;
}

export async function loginUser(
  email: string,
  password: string
): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  const data: LoginResponse = await response.json();

  if (!response.ok || !data.success || !data.token || !data.user) {
    throw new Error(data.message || "Login failed");
  }

  sessionStorage.setItem("resort360_token", data.token);
  sessionStorage.setItem("resort360_user", JSON.stringify(data.user));

  return data;
}

export async function getCurrentUser(): Promise<User> {
  const token = sessionStorage.getItem("resort360_token");

  if (!token) {
    throw new Error("Please login first");
  }

  const response = await fetch(`${API_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const data = await response.json();

  if (!response.ok || !data.success || !data.user) {
    logoutUser();
    throw new Error("Session expired. Please login again.");
  }

  sessionStorage.setItem("resort360_user", JSON.stringify(data.user));

  return data.user;
}

export function logoutUser() {
  sessionStorage.removeItem("resort360_token");
  sessionStorage.removeItem("resort360_user");
}



export interface DashboardStats {
  todayIncome: number;
  todayExpenses: number;
  availableRooms: number;
  totalRooms: number;
  totalGuests: number;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const token = sessionStorage.getItem("resort360_token");

  if (!token) {
    throw new Error("Please login first");
  }

  const response = await fetch(`${API_URL}/dashboard`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok || !result.success || !result.data) {
    throw new Error(result.message || "Failed to load dashboard");
  }

  return result.data as DashboardStats;
}

