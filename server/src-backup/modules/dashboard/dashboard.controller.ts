
import type { Request, Response } from "express";
import { pool } from "../../config/db";

export async function getDashboardStats(
  _req: Request,
  res: Response
) {
  try {
    const result = await pool.query(`
      WITH day_range AS (
        SELECT
          date_trunc(
            'day',
            NOW() AT TIME ZONE 'Asia/Dhaka'
          ) AS start_time
      )

      SELECT

        -- Today's Income
        (
          SELECT COALESCE(SUM(t.amount), 0)
          FROM transactions t, day_range d
          WHERE t.type = 'income'
            AND t.payment_date >= (
              d.start_time AT TIME ZONE 'Asia/Dhaka'
            )
            AND t.payment_date < (
              (d.start_time + INTERVAL '1 day')
              AT TIME ZONE 'Asia/Dhaka'
            )
        ) AS today_income,

        -- Today's Expenses
        (
          SELECT COALESCE(SUM(t.amount), 0)
          FROM transactions t, day_range d
          WHERE t.type = 'expense'
            AND t.payment_date >= (
              d.start_time AT TIME ZONE 'Asia/Dhaka'
            )
            AND t.payment_date < (
              (d.start_time + INTERVAL '1 day')
              AT TIME ZONE 'Asia/Dhaka'
            )
        ) AS today_expenses,

        -- Available Rooms
        (
          SELECT COUNT(*)
          FROM rooms
          WHERE status = 'available'
        ) AS available_rooms,

        -- Total Active Rooms
        (
          SELECT COUNT(*)
          FROM rooms
          WHERE status <> 'inactive'
        ) AS total_rooms,

        -- Today's Guests
        (
          SELECT COUNT(DISTINCT b.customer_id)
          FROM bookings b
          WHERE b.check_in = (
            NOW() AT TIME ZONE 'Asia/Dhaka'
          )::date
          AND b.status IN ('confirmed', 'checked_in')
        ) AS total_guests

    `);

    const data = result.rows[0];

    res.json({
      success: true,
      data: {
        todayIncome: Number(data.today_income),
        todayExpenses: Number(data.today_expenses),
        availableRooms: Number(data.available_rooms),
        totalRooms: Number(data.total_rooms),
        totalGuests: Number(data.total_guests)
      }
    });

  } catch (error) {
    console.error("Dashboard statistics error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load dashboard statistics"
    });
  }
}
