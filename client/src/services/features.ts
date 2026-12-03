import { API_URL, safeFetchJson } from "./api";

function getAuthHeader() {
  const token = sessionStorage.getItem("resort360_token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

// 1. AI Profit Predictor
export interface ProfitPredictionData {
  currentMonth: string;
  projectedMonth: string;
  projectedRevenue: number;
  projectedExpense: number;
  projectedNetProfit: number;
  profitMargin: number;
  confidenceScore: number;
  seasonFactor: string;
  insights: string[];
  historical: Array<{ month_date: string; income: number; expense: number }>;
}

export async function fetchProfitPrediction(): Promise<ProfitPredictionData> {
  const res = await fetch(`${API_URL}/features/profit-prediction`, { headers: getAuthHeader() });
  const data = await safeFetchJson<{ success: boolean; data: ProfitPredictionData }>(res, "Failed to load profit prediction");
  return data.data;
}

// 2. Receipt Scanner
export interface ReceiptScanResult {
  merchant_name: string;
  receipt_date: string;
  total_amount: number;
  category_name: string;
  tax_amount: number;
  confidence: number;
  raw_snippet: string;
}

export async function scanReceiptApi(payload: { receipt_text?: string; merchant_hint?: string; amount_hint?: number }): Promise<ReceiptScanResult> {
  const res = await fetch(`${API_URL}/features/scan-receipt`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: ReceiptScanResult }>(res, "Receipt scan failed");
  return data.data;
}

export async function saveScannedExpenseApi(payload: {
  merchant_name: string;
  receipt_date: string;
  total_amount: number;
  category_name: string;
  account_id?: string;
  notes?: string;
}) {
  const res = await fetch(`${API_URL}/features/save-scanned-expense`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  return await safeFetchJson<any>(res, "Failed to save scanned expense");
}

// 3. Cash Flow
export interface CashFlowData {
  currentLiquidity: number;
  pendingSalaries: number;
  expectedReceivables: number;
  minSafeReserve: number;
  cashHealthStatus: string;
  timeline: Array<{
    date: string;
    label: string;
    inflow: number;
    outflow: number;
    projectedBalance: number;
  }>;
}

export async function fetchCashFlow(): Promise<CashFlowData> {
  const res = await fetch(`${API_URL}/features/cashflow`, { headers: getAuthHeader() });
  const data = await safeFetchJson<{ success: boolean; data: CashFlowData }>(res, "Failed to load cash flow");
  return data.data;
}

// 4. Room Occupancy Analytics
export interface OccupancyAnalyticsData {
  totalRooms: number;
  occupiedNow: number;
  availableNow: number;
  occupancyPercentage: number;
  rooms: Array<{
    id: string;
    room_number: string;
    room_type: string;
    price: number;
    current_status: string;
    total_bookings_count: number;
    lifetime_revenue: number;
    last_checkout?: string | null;
  }>;
  highDemandRooms: any[];
  underutilizedRooms: any[];
  recommendation: string;
}

export async function fetchOccupancyAnalytics(): Promise<OccupancyAnalyticsData> {
  const res = await fetch(`${API_URL}/features/occupancy-analytics`, { headers: getAuthHeader() });
  const data = await safeFetchJson<{ success: boolean; data: OccupancyAnalyticsData }>(res, "Failed to load occupancy analytics");
  return data.data;
}

// 5. Smart Budget Alerts
export interface BudgetCategory {
  category_id: string;
  category_name: string;
  budget_amount: number;
  current_spent: number;
  percent_used: number;
  status: "normal" | "warning" | "exceeded";
  remaining: number;
}

export interface BudgetSummaryData {
  data: BudgetCategory[];
  summary: {
    totalCategories: number;
    exceededCount: number;
    warningCount: number;
  };
}

export async function fetchBudgetAlerts(): Promise<BudgetSummaryData> {
  const res = await fetch(`${API_URL}/features/budgets`, { headers: getAuthHeader() });
  return await safeFetchJson<BudgetSummaryData>(res, "Failed to load budget alerts");
}

export async function updateBudgetApi(category_id: string, budget_amount: number) {
  const res = await fetch(`${API_URL}/features/budgets`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify({ category_id, budget_amount }),
  });
  return await safeFetchJson<any>(res, "Failed to set budget");
}

// 6. Audit Trail
export interface AuditLog {
  id: string;
  action: string;
  table_name: string;
  record_id?: string | null;
  details?: any;
  created_at: string;
  user_name?: string | null;
  user_email?: string | null;
}

export async function fetchAuditTrail(limit = 40): Promise<AuditLog[]> {
  const res = await fetch(`${API_URL}/features/audit-trail?limit=${limit}`, { headers: getAuthHeader() });
  const data = await safeFetchJson<{ success: boolean; data: AuditLog[] }>(res, "Failed to load audit trail");
  return data.data;
}

// 8. WhatsApp / SMS Notification
export async function createNotificationLink(payload: {
  phone: string;
  guest_name: string;
  type: "booking_confirmation" | "payment_reminder" | "welcome_note";
  booking_number: string;
  amount: number | string;
  room_number?: string;
}): Promise<{ phone: string; message: string; whatsappUrl: string }> {
  const res = await fetch(`${API_URL}/features/notifications/link`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(payload),
  });
  const data = await safeFetchJson<{ success: boolean; data: any }>(res, "Failed to generate notification");
  return data.data;
}

// 9. Multi-Branch
export interface Branch {
  id: string;
  name: string;
  code: string;
  location: string;
  contact_phone: string;
  email: string;
  is_active: boolean;
}

export async function fetchBranches(): Promise<Branch[]> {
  const res = await fetch(`${API_URL}/features/branches`, { headers: getAuthHeader() });
  const data = await safeFetchJson<{ success: boolean; data: Branch[] }>(res, "Failed to load branches");
  return data.data;
}
