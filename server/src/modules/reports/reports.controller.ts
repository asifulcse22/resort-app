import { Request, Response } from "express";
import { pool } from "../../config/db";

// GET: Executive Resort Financial Summary
export async function getReportsSummary(_req: Request, res: Response) {
  try {
    // 1. Total Income & Total Expenses
    const incomeRes = await pool.query(`
      SELECT
        COALESCE(SUM(amount), 0)::numeric AS total_income,
        COALESCE(SUM(CASE WHEN payment_date >= DATE_TRUNC('month', CURRENT_DATE) THEN amount ELSE 0 END), 0)::numeric AS month_income
      FROM transactions
      WHERE type = 'income'
    `);

    const expenseRes = await pool.query(`
      SELECT
        COALESCE(SUM(amount), 0)::numeric AS total_expenses,
        COALESCE(SUM(CASE WHEN payment_date >= DATE_TRUNC('month', CURRENT_DATE) THEN amount ELSE 0 END), 0)::numeric AS month_expenses
      FROM transactions
      WHERE type = 'expense'
    `);

    // 2. Room revenue vs POS revenue
    const roomRevRes = await pool.query(`
      SELECT COALESCE(SUM(amount), 0)::numeric AS room_revenue
      FROM transactions
      WHERE type = 'income' AND booking_id IS NOT NULL
    `);

    const posRevRes = await pool.query(`
      SELECT COALESCE(SUM(total_amount), 0)::numeric AS pos_revenue
      FROM pos_orders
      WHERE status = 'completed'
    `);

    // 3. Bookings summary & Occupancy
    const roomsCountRes = await pool.query(`
      SELECT
        COUNT(*)::int AS total_rooms,
        COUNT(CASE WHEN status = 'occupied' THEN 1 END)::int AS occupied_rooms,
        COUNT(CASE WHEN status = 'available' THEN 1 END)::int AS available_rooms
      FROM rooms
    `);

    const bookingsCountRes = await pool.query(`
      SELECT
        COUNT(*)::int AS total_bookings,
        COUNT(CASE WHEN status = 'checked_in' THEN 1 END)::int AS active_stays,
        COUNT(CASE WHEN status = 'checked_out' THEN 1 END)::int AS completed_stays
      FROM bookings
    `);

    const totalRooms = Number(roomsCountRes.rows[0]?.total_rooms || 0);
    const occupiedRooms = Number(roomsCountRes.rows[0]?.occupied_rooms || 0);
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    const totalIncome = Number(incomeRes.rows[0]?.total_income || 0);
    const totalExpenses = Number(expenseRes.rows[0]?.total_expenses || 0);
    const netProfit = totalIncome - totalExpenses;

    const monthIncome = Number(incomeRes.rows[0]?.month_income || 0);
    const monthExpenses = Number(expenseRes.rows[0]?.month_expenses || 0);
    const monthNetProfit = monthIncome - monthExpenses;

    return res.json({
      success: true,
      data: {
        totalIncome,
        totalExpenses,
        netProfit,
        monthIncome,
        monthExpenses,
        monthNetProfit,
        roomRevenue: Number(roomRevRes.rows[0]?.room_revenue || 0),
        posRevenue: Number(posRevRes.rows[0]?.pos_revenue || 0),
        totalRooms,
        occupiedRooms,
        availableRooms: Number(roomsCountRes.rows[0]?.available_rooms || 0),
        occupancyRate,
        totalBookings: Number(bookingsCountRes.rows[0]?.total_bookings || 0),
        activeStays: Number(bookingsCountRes.rows[0]?.active_stays || 0),
        completedStays: Number(bookingsCountRes.rows[0]?.completed_stays || 0),
      },
    });
  } catch (error) {
    console.error("Get reports summary error:", error);
    return res.status(500).json({ success: false, message: "Unable to calculate reports summary" });
  }
}

// GET: Monthly Trends (past 6-12 months for chart)
export async function getMonthlyTrends(_req: Request, res: Response) {
  try {
    const query = `
      WITH months AS (
        SELECT generate_series(
          DATE_TRUNC('month', CURRENT_DATE - INTERVAL '5 months'),
          DATE_TRUNC('month', CURRENT_DATE),
          '1 month'::interval
        )::date AS month_date
      ),
      inc AS (
        SELECT
          DATE_TRUNC('month', payment_date)::date AS m_date,
          SUM(amount) AS income
        FROM transactions
        WHERE type = 'income' AND payment_date >= CURRENT_DATE - INTERVAL '6 months'
        GROUP BY 1
      ),
      exp AS (
        SELECT
          DATE_TRUNC('month', payment_date)::date AS m_date,
          SUM(amount) AS expense
        FROM transactions
        WHERE type = 'expense' AND payment_date >= CURRENT_DATE - INTERVAL '6 months'
        GROUP BY 1
      ),
      bks AS (
        SELECT
          DATE_TRUNC('month', check_in)::date AS m_date,
          COUNT(*) AS bookings_count
        FROM bookings
        WHERE check_in >= CURRENT_DATE - INTERVAL '6 months'
        GROUP BY 1
      )
      SELECT
        TO_CHAR(m.month_date, 'Mon YYYY') AS month_label,
        TO_CHAR(m.month_date, 'YYYY-MM') AS month_key,
        COALESCE(inc.income, 0)::numeric AS income,
        COALESCE(exp.expense, 0)::numeric AS expense,
        (COALESCE(inc.income, 0) - COALESCE(exp.expense, 0))::numeric AS net_profit,
        COALESCE(bks.bookings_count, 0)::int AS bookings
      FROM months m
      LEFT JOIN inc ON inc.m_date = m.month_date
      LEFT JOIN exp ON exp.m_date = m.month_date
      LEFT JOIN bks ON bks.m_date = m.month_date
      ORDER BY m.month_date ASC
    `;

    const result = await pool.query(query);

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get monthly trends error:", error);
    return res.status(500).json({ success: false, message: "Unable to load monthly trends" });
  }
}

// GET: Income & Expense Category Breakdown
export async function getCategoryBreakdown(_req: Request, res: Response) {
  try {
    const incomeCats = await pool.query(`
      SELECT
        c.name AS category_name,
        COALESCE(SUM(t.amount), 0)::numeric AS total_amount,
        COUNT(t.id)::int AS transaction_count
      FROM transactions t
      JOIN categories c ON c.id = t.category_id
      WHERE t.type = 'income'
      GROUP BY c.name
      ORDER BY total_amount DESC
    `);

    const expenseCats = await pool.query(`
      SELECT
        c.name AS category_name,
        COALESCE(SUM(t.amount), 0)::numeric AS total_amount,
        COUNT(t.id)::int AS transaction_count
      FROM transactions t
      JOIN categories c ON c.id = t.category_id
      WHERE t.type = 'expense'
      GROUP BY c.name
      ORDER BY total_amount DESC
    `);

    return res.json({
      success: true,
      data: {
        income: incomeCats.rows,
        expense: expenseCats.rows,
      },
    });
  } catch (error) {
    console.error("Get category breakdown error:", error);
    return res.status(500).json({ success: false, message: "Unable to load category breakdown" });
  }
}

// GET: Room Occupancy breakdown by room type
export async function getRoomTypeOccupancy(_req: Request, res: Response) {
  try {
    const result = await pool.query(`
      SELECT
        room_type,
        COUNT(*)::int AS total_rooms,
        COUNT(CASE WHEN status = 'occupied' THEN 1 END)::int AS occupied_rooms,
        ROUND(AVG(price)::numeric, 2) AS avg_price
      FROM rooms
      GROUP BY room_type
      ORDER BY total_rooms DESC
    `);

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get room type occupancy error:", error);
    return res.status(500).json({ success: false, message: "Unable to load room type stats" });
  }
}
