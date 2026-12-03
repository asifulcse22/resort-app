import { API_URL } from "./api";

export interface Income {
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

export interface IncomeCategory {
  id: number;
  name: string;
}

export interface IncomeAccount {
  id: number;
  name: string;
  account_type: string;
}

export interface IncomeOptions {
  categories: IncomeCategory[];
  accounts: IncomeAccount[];
}

const getToken = () => sessionStorage.getItem("resort360_token");

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
  ...options.headers,
  },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Request failed");
  }

  return result;
}

export async function fetchIncome(params: {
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
    data: Income[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }>(`/income?${query.toString()}`);
}

export async function fetchIncomeOptions() {
  const result = await request<{
    success: boolean;
    data: IncomeOptions;
  }>("/income/options");

  return result.data;
}

export async function createIncome(data: {
  category_id: number;
  account_id: number;
  amount: number;
  description: string;
  payment_date?: string;
}) {
  return request<{ success: boolean; message: string; data: Income }>(
    "/income",
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}
