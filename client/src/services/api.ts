export const API_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" && window.location.port === "5173"
    ? "http://localhost:5000/api"
    : "/api");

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

/**
 * Safely parses response as JSON, preventing "Unexpected token '<', <!DOCTYPE... is not valid JSON"
 */
export async function safeFetchJson<T>(response: Response, fallbackError = "Request failed"): Promise<T> {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const rawText = await response.text();
    if (rawText.trim().startsWith("<!DOCTYPE") || rawText.includes("<html")) {
      throw new Error(
        `API server is unreachable or returned an HTML error page (${response.status} ${response.statusText}). Verify your backend API URL configuration.`
      );
    }
    throw new Error(rawText || `${fallbackError} (Status ${response.status})`);
  }

  const data = await response.json();
  if (!response.ok || (data && data.success === false)) {
    throw new Error(data?.message || fallbackError);
  }
  return data as T;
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

  const data = await safeFetchJson<LoginResponse>(response, "Login failed");

  if (!data.token || !data.user) {
    throw new Error(data.message || "Invalid credentials received");
  }

  sessionStorage.setItem("resort360_token", data.token);
  sessionStorage.setItem("resort360_user", JSON.stringify(data.user));

  return data;
}

export async function registerUser(
  name: string,
  email: string,
  password: string,
  role: string = "manager"
): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name, email, password, role })
  });

  const data = await safeFetchJson<LoginResponse>(response, "Account creation failed");

  if (!data.token || !data.user) {
    throw new Error(data.message || "Invalid registration response received");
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

  try {
    const data = await safeFetchJson<{ success: boolean; user?: User }>(response, "Session expired");
    if (!data.user) {
      logoutUser();
      throw new Error("User session expired");
    }
    sessionStorage.setItem("resort360_user", JSON.stringify(data.user));
    return data.user;
  } catch (err) {
    logoutUser();
    throw err;
  }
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

  const result = await safeFetchJson<{ success: boolean; data: DashboardStats }>(
    response,
    "Failed to load dashboard"
  );

  return result.data;
}
