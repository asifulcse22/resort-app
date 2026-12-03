import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../../config/db";

const customerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  phone: z.string().trim().min(6, "Valid phone number required"),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  address: z.string().trim().optional().or(z.literal("")),
});

// GET: All customers with search, pagination and booking summary
export async function getCustomers(req: Request, res: Response) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 15));
    const offset = (page - 1) * limit;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const conditions: string[] = [];
    const values: any[] = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(c.name ILIKE $${values.length} OR c.phone ILIKE $${values.length} OR c.email ILIKE $${values.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const countQuery = await pool.query(
      `SELECT COUNT(*)::int AS total FROM customers c ${where}`,
      values
    );

    const query = `
      SELECT
        c.id,
        c.name,
        c.phone,
        c.email,
        c.address,
        c.created_at,
        COUNT(b.id)::int AS total_bookings,
        COALESCE(SUM(b.total_amount), 0)::numeric AS total_spent,
        MAX(b.check_in) AS last_booking_date
      FROM customers c
      LEFT JOIN bookings b ON b.customer_id = c.id
      ${where}
      GROUP BY c.id
      ORDER BY c.created_at DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}
    `;

    const result = await pool.query(query, [...values, limit, offset]);

    return res.json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total: countQuery.rows[0].total,
        totalPages: Math.ceil(countQuery.rows[0].total / limit),
      },
    });
  } catch (error) {
    console.error("Get customers error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load customers",
    });
  }
}

// GET: Single customer by ID with stay history
export async function getCustomerById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid customer ID" });
    }

    const customerRes = await pool.query(
      `SELECT
        c.id,
        c.name,
        c.phone,
        c.email,
        c.address,
        c.created_at,
        COUNT(b.id)::int AS total_bookings,
        COALESCE(SUM(b.total_amount), 0)::numeric AS total_spent
       FROM customers c
       LEFT JOIN bookings b ON b.customer_id = c.id
       WHERE c.id = $1
       GROUP BY c.id`,
      [id]
    );

    if (customerRes.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    const bookingsRes = await pool.query(
      `SELECT
        b.id,
        b.booking_number,
        b.check_in,
        b.check_out,
        b.total_amount,
        b.status,
        r.room_number,
        r.room_type
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       WHERE b.customer_id = $1
       ORDER BY b.check_in DESC`,
      [id]
    );

    return res.json({
      success: true,
      data: {
        ...customerRes.rows[0],
        bookings: bookingsRes.rows,
      },
    });
  } catch (error) {
    console.error("Get customer by id error:", error);
    return res.status(500).json({ success: false, message: "Unable to load customer details" });
  }
}

// POST: Create customer
export async function createCustomer(req: Request, res: Response) {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const { name, phone, email, address } = parsed.data;

  try {
    const existing = await pool.query(
      "SELECT id, name FROM customers WHERE phone = $1 LIMIT 1",
      [phone]
    );

    if (existing.rowCount && existing.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message: "Customer with this phone number already exists",
      });
    }

    const result = await pool.query(
      `INSERT INTO customers (name, phone, email, address)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, phone, email || null, address || null]
    );

    return res.status(201).json({
      success: true,
      message: "Customer created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Create customer error:", error);
    return res.status(500).json({ success: false, message: "Unable to create customer" });
  }
}

// PUT: Update customer
export async function updateCustomer(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid customer ID" });
  }

  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const { name, phone, email, address } = parsed.data;

  try {
    const existingPhone = await pool.query(
      "SELECT id FROM customers WHERE phone = $1 AND id <> $2 LIMIT 1",
      [phone, id]
    );

    if (existingPhone.rowCount && existingPhone.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message: "Another customer already uses this phone number",
      });
    }

    const result = await pool.query(
      `UPDATE customers
       SET name = $1, phone = $2, email = $3, address = $4
       WHERE id = $5
       RETURNING *`,
      [name, phone, email || null, address || null, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    return res.json({
      success: true,
      message: "Customer updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Update customer error:", error);
    return res.status(500).json({ success: false, message: "Unable to update customer" });
  }
}

// DELETE: Remove customer
export async function deleteCustomer(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid customer ID" });
  }

  try {
    const bookingsCheck = await pool.query(
      "SELECT COUNT(*)::int AS count FROM bookings WHERE customer_id = $1",
      [id]
    );

    if (bookingsCheck.rows[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete customer with existing bookings. Customer records are preserved for accounting.",
      });
    }

    const result = await pool.query("DELETE FROM customers WHERE id = $1 RETURNING id", [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    return res.json({
      success: true,
      message: "Customer deleted successfully",
    });
  } catch (error) {
    console.error("Delete customer error:", error);
    return res.status(500).json({ success: false, message: "Unable to delete customer" });
  }
}
