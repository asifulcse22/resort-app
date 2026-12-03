import { API_URL, safeFetchJson } from "./api";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  created_at: string;
  total_bookings: number;
  total_spent: number;
  last_booking_date?: string | null;
}

export interface CustomerDetail extends Customer {
  bookings: Array<{
    id: string;
    booking_number: string;
    check_in: string;
    check_out: string;
    total_amount: number;
    status: string;
    room_number: string;
    room_type: string;
  }>;
}

export interface CustomerInput {
  name: string;
  phone: string;
  email?: string;
  address?: string;
}

function getAuthHeader() {
  const token = sessionStorage.getItem("resort360_token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchCustomers(search = "", page = 1, limit = 20) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search) params.append("search", search);

  const res = await fetch(`${API_URL}/customers?${params.toString()}`, {
    headers: getAuthHeader(),
  });
  return await safeFetchJson<any>(res, "Failed to load customers");
}

export async function fetchCustomerById(id: string): Promise<CustomerDetail> {
  const res = await fetch(`${API_URL}/customers/${id}`, {
    headers: getAuthHeader(),
  });
  const data = await safeFetchJson<{ success: boolean; data: CustomerDetail }>(res, "Failed to load customer details");
  return data.data;
}

export async function createCustomer(payload: CustomerInput): Promise<Customer> {
  const res = await fetch(`${API_URL}/customers`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: Customer }>(res, "Failed to create customer");
  return data.data;
}

export async function updateCustomer(id: string, payload: CustomerInput): Promise<Customer> {
  const res = await fetch(`${API_URL}/customers/${id}`, {
    method: "PUT",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: Customer }>(res, "Failed to update customer");
  return data.data;
}

export async function deleteCustomer(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/customers/${id}`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });
  await safeFetchJson<any>(res, "Failed to delete customer");
}
