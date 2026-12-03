import { API_URL, safeFetchJson } from "./api";

export interface PosItem {
  id: string;
  name: string;
  category: string;
  price: number;
  is_available: boolean;
  image_url?: string | null;
  description?: string | null;
  created_at: string;
}

export interface PosOrderItem {
  pos_item_id?: string | null;
  item_name: string;
  quantity: number;
  unit_price: number;
  total_price?: number;
}

export interface PosOrder {
  id: string;
  order_number: string;
  customer_name: string;
  booking_id?: string | null;
  room_number?: string | null;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  payment_status: "paid" | "charged_to_room" | "unpaid";
  payment_method: string;
  status: "pending" | "preparing" | "completed" | "cancelled";
  notes?: string | null;
  created_at: string;
  items: PosOrderItem[];
}

export interface CreateOrderPayload {
  customer_name?: string;
  booking_id?: string | null;
  room_number?: string;
  payment_status: "paid" | "charged_to_room" | "unpaid";
  payment_method: string;
  account_id?: string | null;
  notes?: string;
  items: PosOrderItem[];
}

function getAuthHeader() {
  const token = sessionStorage.getItem("resort360_token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchPosItems(category = "", search = ""): Promise<{ items: PosItem[]; categories: string[] }> {
  const params = new URLSearchParams();
  if (category) params.append("category", category);
  if (search) params.append("search", search);

  const res = await fetch(`${API_URL}/pos/items?${params.toString()}`, {
    headers: getAuthHeader(),
  });
  const data = await safeFetchJson<{ success: boolean; data: PosItem[]; categories: string[] }>(res, "Failed to load POS items");
  return { items: data.data, categories: data.categories };
}

export async function createPosItem(payload: Partial<PosItem>): Promise<PosItem> {
  const res = await fetch(`${API_URL}/pos/items`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: PosItem }>(res, "Failed to create menu item");
  return data.data;
}

export async function updatePosItem(id: string, payload: Partial<PosItem>): Promise<PosItem> {
  const res = await fetch(`${API_URL}/pos/items/${id}`, {
    method: "PUT",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: PosItem }>(res, "Failed to update menu item");
  return data.data;
}

export async function deletePosItem(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/pos/items/${id}`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });
  await safeFetchJson<any>(res, "Failed to delete menu item");
}

export async function fetchPosOrders(page = 1, limit = 20) {
  const res = await fetch(`${API_URL}/pos/orders?page=${page}&limit=${limit}`, {
    headers: getAuthHeader(),
  });
  return await safeFetchJson<any>(res, "Failed to load POS orders");
}

export async function createPosOrder(payload: CreateOrderPayload): Promise<PosOrder> {
  const res = await fetch(`${API_URL}/pos/orders`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: PosOrder }>(res, "Failed to create POS order");
  return data.data;
}

export async function updateOrderStatus(id: string, status: string): Promise<void> {
  const res = await fetch(`${API_URL}/pos/orders/${id}/status`, {
    method: "PATCH",
    headers: getAuthHeader(),
    body: JSON.stringify({ status }),
  });
  await safeFetchJson<any>(res, "Failed to update order status");
}
