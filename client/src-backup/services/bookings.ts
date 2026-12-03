
import { API_URL } from "./api";

export interface Booking {
  id: number;
  booking_number: string;
  customer_id: number;
  room_id: number;
  customer_name: string;
  customer_phone: string;
  room_number: string;
  room_type: string;
  check_in: string;
  check_out: string;
  total_amount: number | string;
  paid_amount: number | string;
  due_amount: number | string;
  status: "pending" | "confirmed" | "checked_in" | "checked_out" | "cancelled";
  notes?: string;
  created_at?: string;
}

export interface BookingRoom {
  id: number;
  room_number: string;
  room_type: string;
  price: number | string;
  status: string;
}

export interface BookingCustomer {
  id: number;
  name: string;
  phone: string;
  email?: string;
  address?: string;
}

export interface BookingAccount {
  id: number;
  name: string;
  account_type?: string;
}

export interface BookingOptions {
  rooms: BookingRoom[];
  accounts: BookingAccount[];
  categories: { id: number; name: string }[];
}

export interface BookingInput {
  customer_id: number;
  room_id: number;
  check_in: string;
  check_out: string;
  total_amount: number;
  notes: string;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = sessionStorage.getItem("resort360_token");

  if (!token) throw new Error("Please login first");

  const response = await fetch(`${API_URL}/bookings${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Booking request failed");
  }

  return result.data as T;
}

export async function fetchBookings(): Promise<Booking[]> {
  const data: any = await request<any>("");

  return Array.isArray(data) ? data : data.bookings || [];
}

export async function fetchBookingOptions(): Promise<BookingOptions> {
  return request<BookingOptions>("/options");
}

export async function fetchAvailableRooms(
  checkIn: string,
  checkOut: string
): Promise<BookingRoom[]> {
  const params = new URLSearchParams({
    check_in: checkIn,
    check_out: checkOut,
  });

  const data: any = await request<any>(`/availability?${params}`);

  return Array.isArray(data) ? data : data.rooms || [];
}

export async function searchBookingCustomers(
  search: string
): Promise<BookingCustomer[]> {
  const params = new URLSearchParams({ search });
  const data: any = await request<any>(`/customers/search?${params}`);

  return Array.isArray(data) ? data : data.customers || [];
}

export async function createBookingCustomer(payload: {
  name: string;
  phone: string;
  email?: string;
  address?: string;
}): Promise<BookingCustomer> {
  return request<BookingCustomer>("/customers", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createBooking(
  payload: BookingInput
): Promise<Booking> {
  return request<Booking>("", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateBookingStatus(
  id: number,
  status: Booking["status"]
) {
  return request(`/ ${id}/status`.replace(" ", ""), {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function addBookingPayment(
  id: number,
  payload: {
    amount: number;
    account_id: number;
    payment_date?: string;
    description?: string;
  }
) {
  return request(`/${id}/payments`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
