import { API_URL, safeFetchJson } from "./api";

export interface AIResponse {
  response: string;
  context: {
    totalRooms: number;
    availableRooms: number;
    occupiedRooms: number;
    occupancyRate: number;
    todayIncome: number;
    todayExpense: number;
    totalGuests: number;
  };
}

export interface AIHistoryItem {
  id: string;
  prompt: string;
  response: string;
  feature_type: string;
  created_at: string;
}

function getAuthHeader() {
  const token = sessionStorage.getItem("resort360_token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function askGemini(prompt: string, feature_type = "assistant"): Promise<AIResponse> {
  const res = await fetch(`${API_URL}/ai/chat`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify({ prompt, feature_type }),
  });
  const data = await safeFetchJson<{ success: boolean; data: AIResponse }>(res, "Failed to contact Gemini AI");
  return data.data;
}

export async function fetchAiHistory(): Promise<AIHistoryItem[]> {
  const res = await fetch(`${API_URL}/ai/history`, { headers: getAuthHeader() });
  const data = await safeFetchJson<{ success: boolean; data: AIHistoryItem[] }>(res, "Failed to load AI history");
  return data.data;
}
