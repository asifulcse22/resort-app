
import { API_URL } from "./api";

const getToken = () => sessionStorage.getItem("resort360_token");

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  if (!token) throw new Error("Please login first");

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

export interface Account {
  id: number;
  name: string;
  account_type: string;
  opening_balance: string | number;
  total_credit: string | number;
  total_debit: string | number;
  current_balance: string | number;
}

export interface AccountingTotals {
  totalBalance: number;
  totalCredit: number;
  totalDebit: number;
}

export interface AccountingTransaction {
  id: number;
  reference_no: string;
  type: "income" | "expense" | "transfer";
  amount: string | number;
  description: string | null;
  payment_date: string;
  category_id: number | null;
  category_name: string | null;
  account_id: number;
  account_name: string;
  destination_account_id: number | null;
  destination_account_name: string | null;
  created_by_name: string | null;
}

export interface AccountOption {
  id: number;
  name: string;
  account_type: string;
  opening_balance: string | number;
}

export async function fetchAccountingSummary() {
  return request<{
    success: boolean;
    data: {
      accounts: Account[];
      totals: AccountingTotals;
    };
  }>("/accounting/summary");
}

export async function fetchAccountingTransactions(params: {
  page?: number;
  limit?: number;
  type?: string;
  search?: string;
  from?: string;
  to?: string;
  account_id?: number;
}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  return request<{
    success: boolean;
    data: AccountingTransaction[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }>(`/accounting/transactions?${query.toString()}`);
}

export async function fetchAccountingOptions() {
  const result = await request<{
    success: boolean;
    data: AccountOption[];
  }>("/accounting/options");

  return result.data;
}

export async function createAccountTransfer(data: {
  account_id: number;
  destination_account_id: number;
  amount: number;
  description: string;
  payment_date?: string;
}) {
  return request<{
    success: boolean;
    message: string;
    data: {
      id: number;
      reference_no: string;
      amount: number;
      account_id: number;
      destination_account_id: number;
    };
  }>("/accounting/transfer", {
    method: "POST",
    body: JSON.stringify(data)
  });
}
