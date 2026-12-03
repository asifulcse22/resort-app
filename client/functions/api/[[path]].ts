import { Pool } from "@neondatabase/serverless";
import { pool, runWithEdgeContext } from "../../../server/src/config/db";
import { EdgeRouter, EdgeRequest } from "../lib/router";
import {
  handleSetupOwner,
  handleRegister,
  handleLogin,
  handleMe,
  handleOwnerCheck,
} from "../lib/auth";

// Controllers (all 7 phases + 10 smart features)
import { getDashboardStats } from "../../../server/src/modules/dashboard/dashboard.controller";
import {
  getIncome,
  createIncome,
  getIncomeSummary,
  getIncomeOptions,
} from "../../../server/src/modules/income/income.controller";
import {
  createExpense,
  getExpenses,
  getExpenseOptions,
} from "../../../server/src/modules/expense/expense.controller";
import {
  getAccountingSummary,
  getAccountingTransactions,
  getAccountingOptions,
  createTransfer,
} from "../../../server/src/modules/accounting/accounting.controller";
import {
  getRooms,
  createRoom,
  updateRoom,
  deleteRoom,
} from "../../../server/src/modules/rooms/rooms.controller";
import {
  getBookings,
  getBookingById,
  getAvailableRooms,
  searchCustomers,
  createBookingCustomer,
  getBookingOptions,
  createBooking,
  updateBooking,
  updateBookingStatus,
  addBookingPayment,
} from "../../../server/src/modules/bookings/bookings.controller";
import {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from "../../../server/src/modules/customers/customers.controller";
import {
  getStaff,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getSalaries,
  generateMonthlyPayroll,
  paySalary,
} from "../../../server/src/modules/staff/staff.controller";
import {
  getInventory,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  adjustStock,
  getStockLogs,
} from "../../../server/src/modules/inventory/inventory.controller";
import {
  getPosItems,
  createPosItem,
  updatePosItem,
  deletePosItem,
  getPosOrders,
  createPosOrder,
  updateOrderStatus,
} from "../../../server/src/modules/pos/pos.controller";
import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "../../../server/src/modules/suppliers/suppliers.controller";
import {
  getReportsSummary,
  getMonthlyTrends,
  getCategoryBreakdown,
  getRoomTypeOccupancy,
} from "../../../server/src/modules/reports/reports.controller";
import {
  askGemini,
  getAiHistory,
} from "../../../server/src/modules/ai/ai.controller";
import {
  getProfitPrediction,
  scanReceipt,
  saveScannedExpense,
  getCashFlowPrediction,
  getRoomOccupancyAnalytics,
  getBudgetAlerts,
  setBudget,
  getAuditTrail,
  generateNotificationLink,
  getBranches,
} from "../../../server/src/modules/features/features.controller";

interface Env {
  DATABASE_URL?: string;
  JWT_SECRET?: string;
  GEMINI_API_KEY?: string;
  CLIENT_URL?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
  waitUntil: (promise: Promise<unknown>) => void;
}

const router = new EdgeRouter();

// Health & DB Check
router.get(
  "/api/health",
  (_req, res) => {
    res.json({
      success: true,
      message: "Resort360 API is running on Cloudflare Pages Functions",
      application: "Resort360",
      theme: "Sundarbans Edition",
      version: "2.0.0",
      runtime: "cloudflare-pages-functions",
    });
  },
  { requireAuth: false }
);

router.get(
  "/api/db-check",
  async (_req, res) => {
    try {
      const result = await pool.query(
        "SELECT NOW() AS server_time, current_database() AS database_name"
      );
      res.json({
        success: true,
        message: "Neon PostgreSQL connected successfully via Cloudflare Pages",
        database: result.rows[0]?.database_name,
        serverTime: result.rows[0]?.server_time,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error?.message || "Database connection failed",
      });
    }
  },
  { requireAuth: false }
);

// Phase 1: Auth & Dashboard
router.post("/api/auth/setup-owner", handleSetupOwner, { requireAuth: false });
router.post("/api/auth/register", handleRegister, { requireAuth: false });
router.post("/api/auth/login", handleLogin, { requireAuth: false });
router.get("/api/auth/me", handleMe);
router.get("/api/auth/owner-check", handleOwnerCheck, { roles: ["owner"] });
router.get("/api/dashboard", getDashboardStats);

// Phase 2: Income, Expense, Accounting
const financeRoles = ["owner", "admin", "manager", "accountant"];
router.get("/api/income/summary", getIncomeSummary, { roles: financeRoles });
router.get("/api/income/options", getIncomeOptions, { roles: financeRoles });
router.get("/api/income", getIncome, { roles: financeRoles });
router.post("/api/income", createIncome, { roles: financeRoles });

router.get("/api/expense/options", getExpenseOptions, { roles: financeRoles });
router.get("/api/expense", getExpenses, { roles: financeRoles });
router.post("/api/expense", createExpense, { roles: financeRoles });

router.get("/api/accounting/summary", getAccountingSummary, { roles: financeRoles });
router.get("/api/accounting/transactions", getAccountingTransactions, { roles: financeRoles });
router.get("/api/accounting/options", getAccountingOptions, { roles: financeRoles });
router.post("/api/accounting/transfer", createTransfer, { roles: financeRoles });

// Phase 3: Rooms, Bookings, Customers
const opsRoles = ["owner", "admin", "manager"];
const frontDeskRoles = ["owner", "admin", "manager", "receptionist"];
const adminRoles = ["owner", "admin"];

router.get("/api/rooms", getRooms);
router.post("/api/rooms", createRoom, { roles: opsRoles });
router.put("/api/rooms/:id", updateRoom, { roles: opsRoles });
router.delete("/api/rooms/:id", deleteRoom, { roles: adminRoles });

router.get("/api/bookings/options", getBookingOptions);
router.get("/api/bookings/availability", getAvailableRooms);
router.get("/api/bookings/customers/search", searchCustomers);
router.post("/api/bookings/customers", createBookingCustomer, { roles: frontDeskRoles });
router.get("/api/bookings", getBookings);
router.post("/api/bookings", createBooking, { roles: frontDeskRoles });
router.get("/api/bookings/:id", getBookingById);
router.put("/api/bookings/:id", updateBooking, { roles: frontDeskRoles });
router.patch("/api/bookings/:id/status", updateBookingStatus, { roles: frontDeskRoles });
router.post("/api/bookings/:id/payments", addBookingPayment, {
  roles: ["owner", "admin", "manager", "accountant", "receptionist"],
});

router.get("/api/customers", getCustomers);
router.get("/api/customers/:id", getCustomerById);
router.post("/api/customers", createCustomer, { roles: frontDeskRoles });
router.put("/api/customers/:id", updateCustomer, { roles: frontDeskRoles });
router.delete("/api/customers/:id", deleteCustomer, { roles: adminRoles });

// Phase 4: Staff, Payroll, Inventory
router.get("/api/staff", getStaff);
router.post("/api/staff", createEmployee, { roles: opsRoles });
router.put("/api/staff/:id", updateEmployee, { roles: opsRoles });
router.delete("/api/staff/:id", deleteEmployee, { roles: adminRoles });
router.get("/api/staff/payroll/sheet", getSalaries);
router.post("/api/staff/payroll/generate", generateMonthlyPayroll, { roles: financeRoles });
router.post("/api/staff/payroll/pay", paySalary, { roles: financeRoles });

router.get("/api/inventory", getInventory);
router.get("/api/inventory/logs", getStockLogs);
router.post("/api/inventory", createInventoryItem, { roles: opsRoles });
router.put("/api/inventory/:id", updateInventoryItem, { roles: opsRoles });
router.delete("/api/inventory/:id", deleteInventoryItem, { roles: adminRoles });
router.post("/api/inventory/:id/stock", adjustStock, { roles: opsRoles });

// Phase 5: POS, Suppliers, Reports
router.get("/api/pos/items", getPosItems);
router.post("/api/pos/items", createPosItem, { roles: opsRoles });
router.put("/api/pos/items/:id", updatePosItem, { roles: opsRoles });
router.delete("/api/pos/items/:id", deletePosItem, { roles: adminRoles });
router.get("/api/pos/orders", getPosOrders);
router.post("/api/pos/orders", createPosOrder, { roles: frontDeskRoles });
router.patch("/api/pos/orders/:id/status", updateOrderStatus, { roles: frontDeskRoles });

router.get("/api/suppliers", getSuppliers);
router.post("/api/suppliers", createSupplier, { roles: opsRoles });
router.put("/api/suppliers/:id", updateSupplier, { roles: opsRoles });
router.delete("/api/suppliers/:id", deleteSupplier, { roles: adminRoles });

router.get("/api/reports/summary", getReportsSummary, { roles: financeRoles });
router.get("/api/reports/trends", getMonthlyTrends, { roles: financeRoles });
router.get("/api/reports/categories", getCategoryBreakdown, { roles: financeRoles });
router.get("/api/reports/occupancy", getRoomTypeOccupancy, { roles: financeRoles });

// Phase 6: Gemini AI
router.post("/api/ai/chat", askGemini);
router.get("/api/ai/history", getAiHistory);

// Unique 10 Smart Features
router.get("/api/features/profit-prediction", getProfitPrediction);
router.post("/api/features/scan-receipt", scanReceipt);
router.post("/api/features/save-scanned-expense", saveScannedExpense);
router.get("/api/features/cashflow", getCashFlowPrediction);
router.get("/api/features/occupancy-analytics", getRoomOccupancyAnalytics);
router.get("/api/features/budgets", getBudgetAlerts);
router.post("/api/features/budgets", setBudget);
router.get("/api/features/audit-trail", getAuditTrail);
router.post("/api/features/notifications/link", generateNotificationLink);
router.get("/api/features/branches", getBranches);

function buildCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const corsHeaders = buildCorsHeaders(context.request);

  if (context.request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const dbUrl = context.env.DATABASE_URL;
  if (!dbUrl) {
    return new Response(
      JSON.stringify({
        success: false,
        message: "DATABASE_URL is missing in Cloudflare Pages Environment Variables.",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }

  const url = new URL(context.request.url);
  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });

  const headers: Record<string, string> = {};
  context.request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  let body: any = {};
  if (context.request.method !== "GET" && context.request.method !== "HEAD") {
    const contentType = headers["content-type"] || "";
    if (contentType.includes("application/json")) {
      try {
        body = await context.request.json();
      } catch {
        return new Response(
          JSON.stringify({ success: false, message: "Invalid JSON request body" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          }
        );
      }
    }
  }

  const edgeReq: EdgeRequest = {
    method: context.request.method,
    path: url.pathname,
    headers,
    query,
    params: {},
    body,
  };

  const neonPool = new Pool({ connectionString: dbUrl });

  try {
    const edgeRes = await runWithEdgeContext(
      neonPool as any,
      {
        DATABASE_URL: context.env.DATABASE_URL,
        JWT_SECRET: context.env.JWT_SECRET,
        GEMINI_API_KEY: context.env.GEMINI_API_KEY,
        CLIENT_URL: context.env.CLIENT_URL,
      },
      () => router.dispatch(edgeReq)
    );

    return new Response(JSON.stringify(edgeRes.payload), {
      status: edgeRes.statusCode,
      headers: {
        "Content-Type": "application/json",
        "X-Powered-By": "Resort360-Cloudflare-Pages",
        ...corsHeaders,
      },
    });
  } catch (err: any) {
    console.error("Cloudflare API unhandled error:", err);
    return new Response(
      JSON.stringify({
        success: false,
        message: err?.message || "Internal server error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } finally {
    context.waitUntil(neonPool.end().catch(() => {}));
  }
};
