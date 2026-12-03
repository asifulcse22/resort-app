import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../../config/db";

const supplierSchema = z.object({
  name: z.string().trim().min(2, "Supplier name required"),
  contact_person: z.string().trim().optional().or(z.literal("")),
  phone: z.string().trim().min(6, "Valid phone number required"),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  address: z.string().trim().optional().or(z.literal("")),
  category: z.string().trim().default("General Supplies"),
  balance: z.coerce.number().default(0),
  status: z.enum(["active", "inactive"]).default("active"),
});

// GET: All suppliers
export async function getSuppliers(req: Request, res: Response) {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const conditions: string[] = [];
    const values: any[] = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(s.name ILIKE $${values.length} OR s.contact_person ILIKE $${values.length} OR s.phone ILIKE $${values.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const query = `
      SELECT
        s.*,
        COUNT(i.id)::int AS total_supplied_items
      FROM suppliers s
      LEFT JOIN inventory_items i ON i.supplier_id = s.id
      ${where}
      GROUP BY s.id
      ORDER BY s.name ASC
    `;

    const result = await pool.query(query, values);

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get suppliers error:", error);
    return res.status(500).json({ success: false, message: "Unable to load suppliers" });
  }
}

// POST: Create supplier
export async function createSupplier(req: Request, res: Response) {
  const parsed = supplierSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const { name, contact_person, phone, email, address, category, balance, status } = parsed.data;

  try {
    const result = await pool.query(
      `INSERT INTO suppliers (name, contact_person, phone, email, address, category, balance, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [name, contact_person || null, phone, email || null, address || null, category, balance, status]
    );

    return res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Create supplier error:", error);
    return res.status(500).json({ success: false, message: "Unable to create supplier" });
  }
}

// PUT: Update supplier
export async function updateSupplier(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid supplier ID" });
  }

  const parsed = supplierSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const { name, contact_person, phone, email, address, category, balance, status } = parsed.data;

  try {
    const result = await pool.query(
      `UPDATE suppliers
       SET name = $1, contact_person = $2, phone = $3, email = $4, address = $5, category = $6, balance = $7, status = $8
       WHERE id = $9
       RETURNING *`,
      [name, contact_person || null, phone, email || null, address || null, category, balance, status, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Supplier not found" });
    }

    return res.json({
      success: true,
      message: "Supplier updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Update supplier error:", error);
    return res.status(500).json({ success: false, message: "Unable to update supplier" });
  }
}

// DELETE: Delete supplier
export async function deleteSupplier(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid supplier ID" });
  }

  try {
    const result = await pool.query("DELETE FROM suppliers WHERE id = $1 RETURNING id", [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Supplier not found" });
    }

    return res.json({ success: true, message: "Supplier deleted successfully" });
  } catch (error) {
    console.error("Delete supplier error:", error);
    return res.status(500).json({ success: false, message: "Unable to delete supplier" });
  }
}
