
import { API_URL } from "./api";

export interface Expense {
  id: number;
  reference_no: string;
  amount: string;
  description: string | null;
  payment_date: string;
  category_id: number;
  category_name: string;
  account_id: number;
  account_name: string;
  account_type: string;
  created_by_name: string | null;
}

export interface ExpenseCategory {
  id: number;
  name: string;
}

export interface ExpenseAccount {
  id: number;
  name: string;
  account_type: string;
}

export interface ExpenseOptions {
  categories: ExpenseCategory[];
  accounts: ExpenseAccount[];
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = sessionStorage.getItem("resort360_token");

  if (!token) {
    throw new Error("Please login first");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers
    }
  });

  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Request failed");
  }

  return result as T;
}

export async function fetchExpenses(params: {
  page?: number;
  limit?: number;
  search?: string;
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  return request<{
    success: boolean;
    data: Expense[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }>(`/expense?${query.toString()}`);
}

export async function fetchExpenseOptions() {
  const result = await request<{
    success: boolean;
    data: ExpenseOptions;
  }>("/expense/options");

  return result.data;
}

export async function createExpense(data: {
  category_id: number;
  account_id: number;
  amount: number;
  description: string;
  payment_date?: string;
}) {
  return request<{
    success: boolean;
    message: string;
    data: Expense;
  }>("/expense", {
    method: "POST",
    body: JSON.stringify(data)
  });
}
