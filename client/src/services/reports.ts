import { API_URL, safeFetchJson } from "./api";

export interface ReportsSummary {
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  monthIncome: number;
  monthExpenses: number;
  monthNetProfit: number;
  roomRevenue: number;
  posRevenue: number;
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  occupancyRate: number;
  totalBookings: number;
  activeStays: number;
  completedStays: number;
}

export interface MonthlyTrend {
  month_label: string;
  month_key: string;
  income: number;
  expense: number;
  net_profit: number;
  bookings: number;
}

export interface CategoryBreakdown {
  income: Array<{ category_name: string; total_amount: number; transaction_count: number }>;
  expense: Array<{ category_name: string; total_amount: number; transaction_count: number }>;
}

export interface RoomOccupancyStat {
  room_type: string;
  total_rooms: number;
  occupied_rooms: number;
  avg_price: number;
}

function getAuthHeader() {
  const token = sessionStorage.getItem("resort360_token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchReportsSummary(): Promise<ReportsSummary> {
  const res = await fetch(`${API_URL}/reports/summary`, { headers: getAuthHeader() });
  const data = await safeFetchJson<{ success: boolean; data: ReportsSummary }>(res, "Failed to load reports summary");
  return data.data;
}

export async function fetchMonthlyTrends(): Promise<MonthlyTrend[]> {
  const res = await fetch(`${API_URL}/reports/trends`, { headers: getAuthHeader() });
  const data = await safeFetchJson<{ success: boolean; data: MonthlyTrend[] }>(res, "Failed to load monthly trends");
  return data.data;
}

export async function fetchCategoryBreakdown(): Promise<CategoryBreakdown> {
  const res = await fetch(`${API_URL}/reports/categories`, { headers: getAuthHeader() });
  const data = await safeFetchJson<{ success: boolean; data: CategoryBreakdown }>(res, "Failed to load category breakdown");
  return data.data;
}

export async function fetchRoomOccupancyStats(): Promise<RoomOccupancyStat[]> {
  const res = await fetch(`${API_URL}/reports/occupancy`, { headers: getAuthHeader() });
  const data = await safeFetchJson<{ success: boolean; data: RoomOccupancyStat[] }>(res, "Failed to load occupancy stats");
  return data.data;
}
