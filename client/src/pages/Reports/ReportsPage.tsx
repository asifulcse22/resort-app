import { useEffect, useState } from "react";
import {
  ChartNoAxesCombined,
  TrendingUp,
  TrendingDown,
  DollarSign,
  BedDouble,
  Utensils,
  RefreshCw,
  Printer,
  Wallet,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  fetchReportsSummary,
  fetchMonthlyTrends,
  fetchCategoryBreakdown,
  fetchRoomOccupancyStats,
  type ReportsSummary,
  type MonthlyTrend,
  type CategoryBreakdown,
  type RoomOccupancyStat,
} from "../../services/reports";

const money = (val: number | string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

const COLORS = ["#174D35", "#236B45", "#C99A45", "#E9DFC8", "#3B82F6", "#EC4899", "#8B5CF6"];

export default function ReportsPage() {
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [trends, setTrends] = useState<MonthlyTrend[]>([]);
  const [categories, setCategories] = useState<CategoryBreakdown | null>(null);
  const [roomStats, setRoomStats] = useState<RoomOccupancyStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadAllReports() {
    try {
      setLoading(true);
      setError("");
      const [sum, tr, cat, rms] = await Promise.all([
        fetchReportsSummary(),
        fetchMonthlyTrends(),
        fetchCategoryBreakdown(),
        fetchRoomOccupancyStats(),
      ]);
      setSummary(sum);
      setTrends(tr);
      setCategories(cat);
      setRoomStats(rms);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reports");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllReports();
  }, []);

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFC8] text-[#174D35]">
              <ChartNoAxesCombined size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-[#174D35]">Reports & Financial Analytics</h1>
              <p className="text-sm text-gray-500">Phase 5: Profit & loss, room occupancy, revenue vs expense trends</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-[#F5F7F1]"
          >
            <Printer size={16} /> Print Report
          </button>
          <button
            onClick={loadAllReports}
            className="flex items-center gap-1.5 rounded-xl bg-[#236B45] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#174D35]"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh Analytics
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Total Resort Revenue</span>
              <span className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                <TrendingUp size={18} />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#174D35]">{money(summary.totalIncome)}</p>
            <p className="mt-1 text-xs text-emerald-700 font-semibold">
              This Month: {money(summary.monthIncome)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Total Operating Expenses</span>
              <span className="rounded-lg bg-red-100 p-2 text-red-700">
                <TrendingDown size={18} />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#174D35]">{money(summary.totalExpenses)}</p>
            <p className="mt-1 text-xs text-red-600 font-semibold">
              This Month: {money(summary.monthExpenses)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Net Operating Profit</span>
              <span className="rounded-lg bg-[#E9DFC8]/60 p-2 text-[#174D35]">
                <DollarSign size={18} />
              </span>
            </div>
            <p className={`mt-2 text-2xl font-bold ${summary.netProfit >= 0 ? "text-[#236B45]" : "text-red-600"}`}>
              {money(summary.netProfit)}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Month Margin: {money(summary.monthNetProfit)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Occupancy Rate</span>
              <span className="rounded-lg bg-[#E9DFC8]/60 p-2 text-[#174D35]">
                <BedDouble size={18} />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#174D35]">{summary.occupancyRate}%</p>
            <p className="mt-1 text-xs text-gray-400">
              {summary.occupiedRooms} occupied / {summary.totalRooms} rooms total
            </p>
          </div>
        </div>
      )}

      {/* Revenue Breakdown Pills */}
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#174D35] shadow-xs">
              <BedDouble size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500">Room Booking Income</p>
              <p className="text-lg font-bold text-[#174D35]">{money(summary.roomRevenue)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#174D35] shadow-xs">
              <Utensils size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500">Restaurant & POS Sales</p>
              <p className="text-lg font-bold text-[#174D35]">{money(summary.posRevenue)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#174D35] shadow-xs">
              <Wallet size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500">Completed Guest Stays</p>
              <p className="text-lg font-bold text-[#174D35]">{summary.completedStays} Stays</p>
            </div>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Trend Chart (8 Cols) */}
        <div className="min-w-0 rounded-2xl border border-[#E1E9DF] bg-white p-4 sm:p-5 shadow-xs lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-[#174D35]">Financial Performance Trend</h3>
              <p className="text-xs text-gray-500">Revenue, expenses & net profit by month</p>
            </div>
          </div>

          <div className="h-72 w-full">
            {trends.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-gray-400">
                No monthly data available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E1E9DF" />
                  <XAxis dataKey="month_label" tick={{ fontSize: 11, fill: "#666" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#666" }} tickFormatter={(v) => `৳${v / 1000}k`} />
                  <Tooltip
                    formatter={(val: any) => money(val)}
                    contentStyle={{ borderRadius: "12px", border: "1px solid #E1E9DF", fontSize: "12px" }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="income" name="Income" fill="#236B45" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expense" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Room Type Distribution (4 Cols) */}
        <div className="min-w-0 rounded-2xl border border-[#E1E9DF] bg-white p-4 sm:p-5 shadow-xs lg:col-span-4">
          <div className="mb-4">
            <h3 className="font-bold text-[#174D35]">Room Type Breakdown</h3>
            <p className="text-xs text-gray-500">Inventory & average rates</p>
          </div>

          <div className="h-72 w-full">
            {roomStats.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-gray-400">
                No rooms configured.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={roomStats}
                    dataKey="total_rooms"
                    nameKey="room_type"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={(entry: any) => entry.room_type || entry.name}
                  >
                    {roomStats.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: any) => `${v} rooms`} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Categories Breakdown Table */}
      {categories && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Top Income Sources */}
          <div className="min-w-0 rounded-2xl border border-[#E1E9DF] bg-white p-4 sm:p-5 shadow-xs">
            <h3 className="font-bold text-[#174D35]">Revenue Sources</h3>
            <p className="text-xs text-gray-500 mb-3">Earnings grouped by category</p>
            <div className="divide-y divide-[#E1E9DF]">
              {categories.income.map((c) => (
                <div key={c.category_name} className="flex items-center justify-between py-2 text-xs">
                  <span className="font-semibold text-gray-700">{c.category_name}</span>
                  <div className="text-right">
                    <span className="font-bold text-[#174D35]">{money(c.total_amount)}</span>
                    <span className="ml-2 text-gray-400">({c.transaction_count} tx)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Expense Categories */}
          <div className="min-w-0 rounded-2xl border border-[#E1E9DF] bg-white p-4 sm:p-5 shadow-xs">
            <h3 className="font-bold text-[#174D35]">Operating Expense Categories</h3>
            <p className="text-xs text-gray-500 mb-3">Costs grouped by category</p>
            <div className="divide-y divide-[#E1E9DF]">
              {categories.expense.map((c) => (
                <div key={c.category_name} className="flex items-center justify-between py-2 text-xs">
                  <span className="font-semibold text-gray-700">{c.category_name}</span>
                  <div className="text-right">
                    <span className="font-bold text-red-700">{money(c.total_amount)}</span>
                    <span className="ml-2 text-gray-400">({c.transaction_count} tx)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
