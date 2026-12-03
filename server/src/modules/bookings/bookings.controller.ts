import type { Request, Response } from "express";
import { z } from "zod";
import { randomUUID } from "crypto";
import { pool } from "../../config/db";
import type { AuthenticatedRequest } from "../../middleware/auth.middleware";

function validId(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function userId(req: Request): string | null {
  return (req as AuthenticatedRequest).authUser?.id ?? null;
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const customerSchema = z.object({
  name: z.string().trim().min(2).max(150),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().optional().or(z.literal("")),
  address: z.string().trim().max(1000).optional(),
});

const bookingSchema = z.object({
  customer_id: z.coerce.number().int().positive(),
  room_id: z.coerce.number().int().positive(),
  check_in: dateSchema,
  check_out: dateSchema,
  total_amount: z.coerce.number().min(0).max(9999999999),
  notes: z.string().trim().max(2000).optional().nullable(),
});

const paymentSchema = z.object({
  amount: z.coerce.number().positive().max(9999999999),
  account_id: z.coerce.number().int().positive(),
  payment_date: z.string().optional(),
  description: z.string().trim().max(500).optional(),
});

const statusSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "checked_in",
    "checked_out",
    "cancelled",
  ]),
});

// GET: Booking list
export async function getBookings(req: Request, res: Response) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "").trim();

    const values: unknown[] = [];
    const conditions: string[] = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(
        `(b.booking_number ILIKE $${values.length}
          OR c.name ILIKE $${values.length}
          OR c.phone ILIKE $${values.length}
          OR r.room_number ILIKE $${values.length})`
      );
    }

    if (
      ["pending", "confirmed", "checked_in", "checked_out", "cancelled"].includes(status)
    ) {
      values.push(status);
      conditions.push(`b.status = $${values.length}`);
    }

    if (req.query.from) {
      values.push(req.query.from);
      conditions.push(`b.check_in >= $${values.length}::date`);
    }

    if (req.query.to) {
      values.push(req.query.to);
      conditions.push(`b.check_out <= $${values.length}::date`);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM bookings b
       JOIN customers c ON c.id = b.customer_id
       JOIN rooms r ON r.id = b.room_id
       ${where}`,
      values
    );

    const result = await pool.query(
      `SELECT
          b.id,
          b.booking_number,
          b.customer_id,
          b.room_id,
          b.check_in,
          b.check_out,
          b.total_amount,
          b.status,
          b.notes,
          b.created_at,
          c.name AS customer_name,
          c.phone AS customer_phone,
          c.email AS customer_email,
          r.room_number,
          r.room_type,
          COALESCE(p.paid_amount, 0)::numeric AS paid_amount,
          (b.total_amount - COALESCE(p.paid_amount, 0))::numeric AS due_amount
       FROM bookings b
       JOIN customers c ON c.id = b.customer_id
       JOIN rooms r ON r.id = b.room_id
       LEFT JOIN (
          SELECT booking_id, SUM(amount) AS paid_amount
          FROM transactions
          WHERE type = 'income' AND booking_id IS NOT NULL
          GROUP BY booking_id
       ) p ON p.booking_id = b.id
       ${where}
       ORDER BY b.created_at DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    return res.json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(countResult.rows[0].total / limit),
      },
    });
  } catch (error) {
    console.error("Get bookings error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load bookings",
    });
  }
}

// GET: Single booking details
export async function getBookingById(req: Request, res: Response) {
  const id = validId(req.params.id);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID",
    });
  }

  try {
    const result = await pool.query(
      `SELECT
          b.*,
          c.name AS customer_name,
          c.phone AS customer_phone,
          c.email AS customer_email,
          c.address AS customer_address,
          r.room_number,
          r.room_type,
          r.price AS room_price,
          COALESCE(p.paid_amount, 0)::numeric AS paid_amount,
          (b.total_amount - COALESCE(p.paid_amount, 0))::numeric AS due_amount
       FROM bookings b
       JOIN customers c ON c.id = b.customer_id
       JOIN rooms r ON r.id = b.room_id
       LEFT JOIN (
          SELECT booking_id, SUM(amount) AS paid_amount
          FROM transactions
          WHERE type = 'income' AND booking_id IS NOT NULL
          GROUP BY booking_id
       ) p ON p.booking_id = b.id
       WHERE b.id = $1`,
      [id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const payments = await pool.query(
      `SELECT
          t.id,
          t.reference_no,
          t.amount,
          t.description,
          t.payment_date,
          a.name AS account_name
       FROM transactions t
       JOIN accounts a ON a.id = t.account_id
       WHERE t.booking_id = $1 AND t.type = 'income'
       ORDER BY t.payment_date DESC`,
      [id]
    );

    return res.json({
      success: true,
      data: {
        ...result.rows[0],
        payments: payments.rows,
      },
    });
  } catch (error) {
    console.error("Get booking details error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load booking details",
    });
  }
}

// GET: Available rooms for selected dates
export async function getAvailableRooms(req: Request, res: Response) {
  const { check_in, check_out } = req.query;

  if (
    typeof check_in !== "string" ||
    typeof check_out !== "string" ||
    !dateSchema.safeParse(check_in).success ||
    !dateSchema.safeParse(check_out).success ||
    check_out <= check_in
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid check-in and check-out dates are required",
    });
  }

  try {
    const result = await pool.query(
      `SELECT r.id, r.room_number, r.room_type, r.price, r.description
       FROM rooms r
       WHERE r.status NOT IN ('maintenance', 'inactive')
       AND (r.status <> 'occupied' OR EXISTS (
          SELECT 1 FROM bookings active_stay
          WHERE active_stay.room_id = r.id AND active_stay.status = 'checked_in'
       ))
       AND NOT EXISTS (
          SELECT 1
          FROM bookings b
          WHERE b.room_id = r.id
            AND b.status IN ('pending', 'confirmed', 'checked_in')
            AND daterange(b.check_in, b.check_out, '[)')
                && daterange($1::date, $2::date, '[)')
       )
       ORDER BY r.room_number`,
      [check_in, check_out]
    );

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Available rooms error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to check room availability",
    });
  }
}

// GET: Search customers
export async function searchCustomers(req: Request, res: Response) {
  const search = String(req.query.search || "").trim();

  try {
    const result = await pool.query(
      `SELECT id, name, phone, email, address
       FROM customers
       WHERE name ILIKE $1 OR phone ILIKE $1 OR email ILIKE $1
       ORDER BY name
       LIMIT 20`,
      [`%${search}%`]
    );

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Search customers error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to search customers",
    });
  }
}

// POST: Create customer
export async function createBookingCustomer(req: Request, res: Response) {
  const parsed = customerSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer information",
      errors: parsed.error.flatten(),
    });
  }

  const customer = parsed.data;

  try {
    const existing = await pool.query(
      "SELECT id, name, phone FROM customers WHERE phone = $1 LIMIT 1",
      [customer.phone]
    );

    if (existing.rowCount) {
      return res.status(409).json({
        success: false,
        message: "A customer with this phone number already exists",
        data: existing.rows[0],
      });
    }

    const result = await pool.query(
      `INSERT INTO customers (name, phone, email, address)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        customer.name,
        customer.phone,
        customer.email || null,
        customer.address || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Customer created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Create booking customer error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create customer",
    });
  }
}

// GET: Booking form options
export async function getBookingOptions(_req: Request, res: Response) {
  try {
    const [rooms, accounts, categories] = await Promise.all([
      pool.query(
        `SELECT id, room_number, room_type, price
         FROM rooms
         WHERE status = 'available'
         ORDER BY room_number`
      ),
      pool.query(
        `SELECT id, name, account_type
         FROM accounts
         WHERE is_active = TRUE
         ORDER BY name`
      ),
      pool.query(
        `SELECT id, name
         FROM categories
         WHERE type = 'income'
         ORDER BY name`
      ),
    ]);

    return res.json({
      success: true,
      data: {
        rooms: rooms.rows,
        accounts: accounts.rows,
        income_categories: categories.rows,
      },
    });
  } catch (error) {
    console.error("Booking options error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load booking options",
    });
  }
}

// POST: Create booking
export async function createBooking(req: Request, res: Response) {
  const parsed = bookingSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking information",
      errors: parsed.error.flatten(),
    });
  }

  const booking = parsed.data;

  if (booking.check_out <= booking.check_in) {
    return res.status(400).json({
      success: false,
      message: "Check-out must be after check-in",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const roomResult = await client.query(
      `SELECT id, price, status
       FROM rooms
       WHERE id = $1
       FOR UPDATE`,
      [booking.room_id]
    );

    if (!roomResult.rowCount || roomResult.rows[0].status !== "available") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Room not found or not available for booking",
      });
    }

    const customerResult = await client.query(
      "SELECT id FROM customers WHERE id = $1",
      [booking.customer_id]
    );

    if (!customerResult.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const bookingNumber = `RB-${Date.now()}-${randomUUID().slice(0, 5).toUpperCase()}`;

    const result = await client.query(
      `INSERT INTO bookings
        (booking_number, customer_id, room_id, check_in, check_out,
         total_amount, status, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8)
       RETURNING *`,
      [
        bookingNumber,
        booking.customer_id,
        booking.room_id,
        booking.check_in,
        booking.check_out,
        booking.total_amount,
        booking.notes || null,
        userId(req),
      ]
    );

    const created = result.rows[0];

    await client.query(
      `INSERT INTO audit_logs
        (user_id, action, table_name, record_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        userId(req),
        "CREATE",
        "bookings",
        created.id,
        JSON.stringify({ booking_number: bookingNumber }),
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Booking created successfully",
      data: created,
    });
  } catch (error: any) {
    await client.query("ROLLBACK");

    if (error.code === "23P01") {
      return res.status(409).json({
        success: false,
        message: "This room is already booked for the selected dates",
      });
    }

    console.error("Create booking error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create booking",
    });
  } finally {
    client.release();
  }
}

// PUT: Update booking
export async function updateBooking(req: Request, res: Response) {
  const id = validId(req.params.id);
  const parsed = bookingSchema.safeParse(req.body);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID",
    });
  }

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking information",
      errors: parsed.error.flatten(),
    });
  }

  const booking = parsed.data;

  if (booking.check_out <= booking.check_in) {
    return res.status(400).json({
      success: false,
      message: "Check-out must be after check-in",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const current = await client.query(
      "SELECT id, status FROM bookings WHERE id = $1 FOR UPDATE",
      [id]
    );

    if (!current.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (["checked_in", "checked_out", "cancelled"].includes(current.rows[0].status)) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "This booking can no longer be edited",
      });
    }

    const paid = await client.query(
      `SELECT COALESCE(SUM(amount), 0)::numeric AS total
       FROM transactions
       WHERE booking_id = $1 AND type = 'income'`,
      [id]
    );

    if (Number(booking.total_amount) < Number(paid.rows[0].total)) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Total amount cannot be less than the amount already paid",
      });
    }

    const room = await client.query(
      "SELECT id, status FROM rooms WHERE id = $1",
      [booking.room_id]
    );

    if (!room.rowCount || room.rows[0].status !== "available") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Selected room is not available",
      });
    }

    const updated = await client.query(
      `UPDATE bookings
       SET customer_id = $1,
           room_id = $2,
           check_in = $3,
           check_out = $4,
           total_amount = $5,
           notes = $6
       WHERE id = $7
       RETURNING *`,
      [
        booking.customer_id,
        booking.room_id,
        booking.check_in,
        booking.check_out,
        booking.total_amount,
        booking.notes || null,
        id,
      ]
    );

    await client.query(
      `INSERT INTO audit_logs
        (user_id, action, table_name, record_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        userId(req),
        "UPDATE",
        "bookings",
        id,
        JSON.stringify({ booking_number: updated.rows[0].booking_number }),
      ]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Booking updated successfully",
      data: updated.rows[0],
    });
  } catch (error: any) {
    await client.query("ROLLBACK");

    if (error.code === "23P01") {
      return res.status(409).json({
        success: false,
        message: "This room is already booked for the selected dates",
      });
    }

    console.error("Update booking error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update booking",
    });
  } finally {
    client.release();
  }
}

// PATCH: Change booking status
export async function updateBookingStatus(req: Request, res: Response) {
  const id = validId(req.params.id);
  const parsed = statusSchema.safeParse(req.body);

  if (!id) {
    return res.status(400).json({ success: false, message: "Invalid booking ID" });
  }
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid booking status" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const current = await client.query(
      `SELECT id, status, room_id, total_amount
       FROM bookings WHERE id = $1 FOR UPDATE`,
      [id]
    );
    if (!current.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    const booking = current.rows[0];
    const oldStatus = booking.status as string;
    const newStatus = parsed.data.status;
    const allowed: Record<string, string[]> = {
      pending: ["confirmed", "cancelled"],
      confirmed: ["checked_in", "cancelled"],
      checked_in: ["checked_out"],
      checked_out: [],
      cancelled: [],
    };

    if (oldStatus === newStatus) {
      await client.query("ROLLBACK");
      return res.json({ success: true, message: "Booking status is already set" });
    }
    if (!allowed[oldStatus]?.includes(newStatus)) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: `Cannot change booking status from ${oldStatus} to ${newStatus}`,
      });
    }

    // Lock the room too, so two requests cannot check in to the same room concurrently.
    const roomResult = await client.query(
      "SELECT id, status FROM rooms WHERE id = $1 FOR UPDATE",
      [booking.room_id]
    );
    if (!roomResult.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ success: false, message: "Booking room not found" });
    }

    if (newStatus === "checked_in") {
      if (["maintenance", "inactive"].includes(roomResult.rows[0].status)) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "This room is not operational and cannot be checked in",
        });
      }

      const otherOccupant = await client.query(
        `SELECT id FROM bookings
         WHERE room_id = $1 AND id <> $2 AND status = 'checked_in'
         LIMIT 1`,
        [booking.room_id, id]
      );
      if (otherOccupant.rowCount) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "This room is already occupied by another checked-in guest",
        });
      }
      if (roomResult.rows[0].status === "occupied") {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "This room is marked occupied. Verify its current occupancy before check-in.",
        });
      }

      await client.query("UPDATE rooms SET status = 'occupied' WHERE id = $1", [booking.room_id]);
    }

    if (newStatus === "checked_out") {
      const paymentResult = await client.query(
        `SELECT COALESCE(SUM(amount), 0)::numeric AS paid
         FROM transactions
         WHERE booking_id = $1 AND type = 'income'`,
        [id]
      );
      const paid = Number(paymentResult.rows[0].paid || 0);
      const due = Math.max(0, Number(booking.total_amount) - paid);
      if (due > 0.009) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: `Checkout blocked: outstanding due is BDT ${due.toFixed(2)}. Please collect the remaining payment first.`,
        });
      }

      await client.query("UPDATE rooms SET status = 'available' WHERE id = $1 AND status = 'occupied'", [booking.room_id]);
    }

    const updated = await client.query(
      "UPDATE bookings SET status = $1 WHERE id = $2 RETURNING *",
      [newStatus, id]
    );

    await client.query(
      `INSERT INTO audit_logs (user_id, action, table_name, record_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        userId(req),
        "UPDATE_STATUS",
        "bookings",
        id,
        JSON.stringify({ old_status: oldStatus, new_status: newStatus, room_id: booking.room_id }),
      ]
    );

    await client.query("COMMIT");
    return res.json({
      success: true,
      message: newStatus === "checked_in"
        ? "Guest checked in successfully. Room marked occupied."
        : newStatus === "checked_out"
          ? "Guest checked out successfully. Room marked available."
          : "Booking status updated successfully",
      data: updated.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Update booking status error:", error);
    return res.status(500).json({ success: false, message: "Unable to update booking status" });
  } finally {
    client.release();
  }
}

// POST: Add advance or due payment
export async function addBookingPayment(req: Request, res: Response) {
  const id = validId(req.params.id);
  const parsed = paymentSchema.safeParse(req.body);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID",
    });
  }

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid payment information",
      errors: parsed.error.flatten(),
    });
  }

  const payment = parsed.data;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingResult = await client.query(
      `SELECT id, booking_number, total_amount, status
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (!bookingResult.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (bookingResult.rows[0].status === "cancelled") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Cannot add payment to a cancelled booking",
      });
    }

    const paidResult = await client.query(
      `SELECT COALESCE(SUM(amount), 0)::numeric AS paid
       FROM transactions
       WHERE booking_id = $1 AND type = 'income'`,
      [id]
    );

    const total = Number(bookingResult.rows[0].total_amount);
    const alreadyPaid = Number(paidResult.rows[0].paid);

    if (payment.amount > total - alreadyPaid) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Payment cannot be greater than the outstanding due amount",
        due_amount: total - alreadyPaid,
      });
    }

    const accountResult = await client.query(
      "SELECT id FROM accounts WHERE id = $1 AND is_active = TRUE",
      [payment.account_id]
    );

    if (!accountResult.rowCount) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Selected payment account is not active",
      });
    }

    const categoryResult = await client.query(
      `SELECT id FROM categories
       WHERE name = 'Room Booking' AND type = 'income'
       LIMIT 1`
    );

    if (!categoryResult.rowCount) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Please create the Room Booking income category first",
      });
    }

    const reference = `BKP-${randomUUID().slice(0, 12).toUpperCase()}`;

    const transaction = await client.query(
      `INSERT INTO transactions
        (reference_no, type, category_id, account_id, booking_id,
         amount, description, payment_date, created_by)
       VALUES ($1, 'income', $2, $3, $4, $5, $6, COALESCE($7::timestamptz, NOW()), $8)
       RETURNING *`,
      [
        reference,
        categoryResult.rows[0].id,
        payment.account_id,
        id,
        payment.amount,
        payment.description || `Booking payment: ${bookingResult.rows[0].booking_number}`,
        payment.payment_date || null,
        userId(req),
      ]
    );

    await client.query(
      `INSERT INTO audit_logs
        (user_id, action, table_name, record_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        userId(req),
        "BOOKING_PAYMENT",
        "transactions",
        transaction.rows[0].id,
        JSON.stringify({
          booking_id: id,
          booking_number: bookingResult.rows[0].booking_number,
          amount: payment.amount,
        }),
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Booking payment recorded successfully",
      data: {
        transaction: transaction.rows[0],
        total_amount: total,
        paid_amount: alreadyPaid + payment.amount,
        due_amount: total - alreadyPaid - payment.amount,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Booking payment error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to record booking payment",
    });
  } finally {
    client.release();
  }
}