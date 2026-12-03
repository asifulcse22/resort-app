import express from "express";
import cors from "cors";
import helmet from "helmet";
import { pool } from "./config/db";
import authRoutes from "./modules/auth/auth.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";
import roomsRoutes from "./modules/rooms/rooms.routes";
import incomeRoutes from "./modules/income/income.routes";
import expenseRoutes from "./modules/expense/expense.routes";
import accountingRoutes from "./modules/accounting/accounting.routes";
import bookingsRoutes from "./modules/bookings/bookings.routes";
import customersRoutes from "./modules/customers/customers.routes";
import staffRoutes from "./modules/staff/staff.routes";
import inventoryRoutes from "./modules/inventory/inventory.routes";
import posRoutes from "./modules/pos/pos.routes";
import suppliersRoutes from "./modules/suppliers/suppliers.routes";
import reportsRoutes from "./modules/reports/reports.routes";
import aiRoutes from "./modules/ai/ai.routes";
import featuresRoutes from "./modules/features/features.routes";

const app = express();

// Required when running behind Cloudflare Pages/Workers, Render, Railway, or Nginx reverse proxies
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);

const configuredOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const defaultAllowedOrigins = new Set([
  "http://localhost:5173",
  "http://localhost:4173",
  "http://127.0.0.1:5173",
  "http://localhost",
  "capacitor://localhost",
  ...configuredOrigins
]);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, "");
      if (
        defaultAllowedOrigins.has(cleanOrigin) ||
        /^https:\/\/([a-z0-9-]+\.)*pages\.dev$/i.test(cleanOrigin)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true
  })
);

app.use(express.json({ limit: "5mb" }));

app.get("/", (_req, res) => {
  res.json({
    success: true,
    service: "Resort360 Backend API",
    health: "/api/health"
  });
});

app.get("/health", (_req, res) => {
  res.json({ success: true, status: "ok" });
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "Resort360 API is running",
    application: "Resort360",
    theme: "Sundarbans Edition",
    version: "2.0.0",
    phases: {
      phase1: "UI, Login, Dashboard, Database - Active",
      phase2: "Income, Expense, Accounting - Active",
      phase3: "Room, Booking, Customer - Active",
      phase4: "Staff, Salary, Inventory - Active",
      phase5: "POS, Reports, Suppliers - Active",
      phase6: "Gemini AI Features - Active",
      phase7: "Android Mobile App - Active"
    }
  });
});

app.get("/api/db-check", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT NOW() AS server_time, current_database() AS database_name"
    );

    res.json({
      success: true,
      message: "Neon PostgreSQL connected successfully",
      database: result.rows[0].database_name,
      serverTime: result.rows[0].server_time
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed"
    });
  }
});

// Phase 1 Routes
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Phase 2 Routes
app.use("/api/income", incomeRoutes);
app.use("/api/expense", expenseRoutes);
app.use("/api/accounting", accountingRoutes);

// Phase 3 Routes
app.use("/api/rooms", roomsRoutes);
app.use("/api/bookings", bookingsRoutes);
app.use("/api/customers", customersRoutes);

// Phase 4 Routes
app.use("/api/staff", staffRoutes);
app.use("/api/inventory", inventoryRoutes);

// Phase 5 Routes
app.use("/api/pos", posRoutes);
app.use("/api/suppliers", suppliersRoutes);
app.use("/api/reports", reportsRoutes);

// Phase 6 Routes
app.use("/api/ai", aiRoutes);

// Unique 10 Smart Features Routes
app.use("/api/features", featuresRoutes);

export default app;
