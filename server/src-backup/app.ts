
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

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173"
  })
);

app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "Resort360 API is running",
    application: "Resort360",
    theme: "Sundarbans Edition"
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

// Authentication routes
app.use("/api/auth", authRoutes);

// Dashboard routes
app.use("/api/dashboard", dashboardRoutes);

// Rooms routes
app.use("/api/rooms", roomsRoutes);

// Income routes
app.use("/api/income", incomeRoutes);

// Expense routes
app.use("/api/expense", expenseRoutes);

// Accounting routes
app.use("/api/accounting", accountingRoutes);

// Bookings routes
app.use("/api/bookings", bookingsRoutes);

export default app;
