import { API_URL, safeFetchJson } from "./api";

export interface InventoryItem {
  id: string;
  item_code: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  min_stock_alert: number;
  cost_price: number;
  supplier_id?: string | null;
  supplier_name?: string | null;
  last_restocked_at?: string | null;
  created_at: string;
}

export interface InventoryStats {
  total_items: number;
  low_stock_items: number;
  total_valuation: number;
}

export interface InventoryItemInput {
  name: string;
  category: string;
  item_code?: string;
  quantity?: number;
  unit?: string;
  min_stock_alert?: number;
  cost_price?: number;
  supplier_id?: string | null;
}

export interface StockAdjustmentInput {
  change_type: "in" | "out" | "adjustment" | "waste";
  quantity: number;
  unit_price?: number;
  notes?: string;
}

function getAuthHeader() {
  const token = sessionStorage.getItem("resort360_token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchInventory(search = "", category = "", lowStock = false): Promise<{
  items: InventoryItem[];
  stats: InventoryStats;
  categories: string[];
}> {
  const params = new URLSearchParams();
  if (search) params.append("search", search);
  if (category) params.append("category", category);
  if (lowStock) params.append("low_stock", "true");

  const res = await fetch(`${API_URL}/inventory?${params.toString()}`, {
    headers: getAuthHeader(),
  });
  const data = await safeFetchJson<{ success: boolean; data: InventoryItem[]; stats: InventoryStats; categories: string[] }>(
    res,
    "Failed to load inventory"
  );
  return {
    items: data.data,
    stats: data.stats,
    categories: data.categories,
  };
}

export async function createInventoryItem(payload: InventoryItemInput): Promise<InventoryItem> {
  const res = await fetch(`${API_URL}/inventory`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: InventoryItem }>(res, "Failed to add inventory item");
  return data.data;
}

export async function updateInventoryItem(id: string, payload: InventoryItemInput): Promise<InventoryItem> {
  const res = await fetch(`${API_URL}/inventory/${id}`, {
    method: "PUT",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: InventoryItem }>(res, "Failed to update item");
  return data.data;
}

export async function deleteInventoryItem(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/inventory/${id}`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });
  await safeFetchJson<any>(res, "Failed to delete item");
}

export async function adjustInventoryStock(id: string, payload: StockAdjustmentInput) {
  const res = await fetch(`${API_URL}/inventory/${id}/stock`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  return await safeFetchJson<any>(res, "Stock adjustment failed");
}

export async function fetchStockLogs(limit = 20) {
  const res = await fetch(`${API_URL}/inventory/logs?limit=${limit}`, {
    headers: getAuthHeader(),
  });
  const data = await safeFetchJson<{ success: boolean; data: any[] }>(res, "Failed to load stock logs");
  return data.data;
}
