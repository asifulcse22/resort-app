import { API_URL, safeFetchJson } from "./api";

export interface Supplier {
  id: string;
  name: string;
  contact_person?: string | null;
  phone: string;
  email?: string | null;
  address?: string | null;
  category: string;
  balance: number;
  status: "active" | "inactive";
  created_at: string;
  total_supplied_items?: number;
}

export interface SupplierInput {
  name: string;
  contact_person?: string;
  phone: string;
  email?: string;
  address?: string;
  category?: string;
  balance?: number;
  status?: "active" | "inactive";
}

function getAuthHeader() {
  const token = sessionStorage.getItem("resort360_token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchSuppliers(search = ""): Promise<Supplier[]> {
  const params = new URLSearchParams();
  if (search) params.append("search", search);

  const res = await fetch(`${API_URL}/suppliers?${params.toString()}`, {
    headers: getAuthHeader(),
  });
  const data = await safeFetchJson<{ success: boolean; data: Supplier[] }>(res, "Failed to load suppliers");
  return data.data;
}

export async function createSupplier(payload: SupplierInput): Promise<Supplier> {
  const res = await fetch(`${API_URL}/suppliers`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: Supplier }>(res, "Failed to add supplier");
  return data.data;
}

export async function updateSupplier(id: string, payload: SupplierInput): Promise<Supplier> {
  const res = await fetch(`${API_URL}/suppliers/${id}`, {
    method: "PUT",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: Supplier }>(res, "Failed to update supplier");
  return data.data;
}

export async function deleteSupplier(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/suppliers/${id}`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });
  await safeFetchJson<any>(res, "Failed to delete supplier");
}
