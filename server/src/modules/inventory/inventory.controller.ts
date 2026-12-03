import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../../config/db";
import { AuthenticatedRequest } from "../../middleware/auth.middleware";

const itemSchema = z.object({
  name: z.string().trim().min(2, "Item name required"),
  category: z.string().trim().min(2, "Category is required"),
  item_code: z.string().trim().optional().or(z.literal("")),
  quantity: z.coerce.number().min(0, "Quantity must be positive").default(0),
  unit: z.string().trim().default("pcs"),
  min_stock_alert: z.coerce.number().min(0).default(5),
  cost_price: z.coerce.number().min(0).default(0),
  supplier_id: z.coerce.number().optional().nullable(),
});

// GET: All inventory items with filters and summary stats
export async function getInventory(req: Request, res: Response) {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    const lowStock = req.query.low_stock === "true";

    const conditions: string[] = [];
    const values: any[] = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(i.name ILIKE $${values.length} OR i.item_code ILIKE $${values.length})`);
    }

    if (category) {
      values.push(category);
      conditions.push(`i.category = $${values.length}`);
    }

    if (lowStock) {
      conditions.push(`i.quantity <= i.min_stock_alert`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const query = `
      SELECT
        i.*,
        s.name AS supplier_name
      FROM inventory_items i
      LEFT JOIN suppliers s ON s.id = i.supplier_id
      ${where}
      ORDER BY (i.quantity <= i.min_stock_alert) DESC, i.name ASC
    `;

    const result = await pool.query(query, values);

    // Summary stats
    const statsRes = await pool.query(`
      SELECT
        COUNT(*)::int AS total_items,
        COUNT(CASE WHEN quantity <= min_stock_alert THEN 1 END)::int AS low_stock_items,
        COALESCE(SUM(quantity * cost_price), 0)::numeric AS total_valuation
      FROM inventory_items
    `);

    // Categories list for filters
    const categoriesRes = await pool.query(
      "SELECT DISTINCT category FROM inventory_items WHERE category IS NOT NULL ORDER BY category ASC"
    );

    return res.json({
      success: true,
      data: result.rows,
      stats: statsRes.rows[0],
      categories: categoriesRes.rows.map((r) => r.category),
    });
  } catch (error) {
    console.error("Get inventory error:", error);
    return res.status(500).json({ success: false, message: "Unable to load inventory" });
  }
}

// POST: Add new inventory item
export async function createInventoryItem(req: Request, res: Response) {
  const parsed = itemSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const { name, category, item_code, quantity, unit, min_stock_alert, cost_price, supplier_id } = parsed.data;
  const code = item_code || `INV-${category.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`;

  try {
    const result = await pool.query(
      `INSERT INTO inventory_items (
         item_code, name, category, quantity, unit, min_stock_alert, cost_price, supplier_id, last_restocked_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       RETURNING *`,
      [code, name, category, quantity, unit, min_stock_alert, cost_price, supplier_id || null]
    );

    return res.status(201).json({
      success: true,
      message: "Inventory item created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Create inventory item error:", error);
    return res.status(500).json({ success: false, message: "Unable to create inventory item" });
  }
}

// PUT: Update inventory item
export async function updateInventoryItem(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid item ID" });
  }

  const parsed = itemSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const { name, category, item_code, unit, min_stock_alert, cost_price, supplier_id } = parsed.data;

  try {
    const result = await pool.query(
      `UPDATE inventory_items
       SET name = $1, category = $2, item_code = $3, unit = $4, min_stock_alert = $5, cost_price = $6, supplier_id = $7
       WHERE id = $8
       RETURNING *`,
      [name, category, item_code, unit, min_stock_alert, cost_price, supplier_id || null, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Item not found" });
    }

    return res.json({
      success: true,
      message: "Inventory item updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Update inventory item error:", error);
    return res.status(500).json({ success: false, message: "Unable to update inventory item" });
  }
}

// DELETE: Delete inventory item
export async function deleteInventoryItem(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid item ID" });
  }

  try {
    const result = await pool.query("DELETE FROM inventory_items WHERE id = $1 RETURNING id", [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Item not found" });
    }

    return res.json({ success: true, message: "Inventory item deleted successfully" });
  } catch (error) {
    console.error("Delete inventory item error:", error);
    return res.status(500).json({ success: false, message: "Unable to delete inventory item" });
  }
}

// POST: Adjust stock (Stock In / Stock Out / Adjustment / Waste)
export async function adjustStock(req: Request, res: Response) {
  const authReq = req as AuthenticatedRequest;
  const id = Number(req.params.id);
  const { change_type, quantity, unit_price, notes } = req.body;

  const qty = Number(quantity);
  if (isNaN(id) || isNaN(qty) || qty <= 0) {
    return res.status(400).json({ success: false, message: "Valid item ID and positive quantity are required" });
  }

  if (!["in", "out", "adjustment", "waste"].includes(change_type)) {
    return res.status(400).json({ success: false, message: "Invalid change type. Must be 'in', 'out', 'adjustment', or 'waste'." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const itemRes = await client.query("SELECT * FROM inventory_items WHERE id = $1 FOR UPDATE", [id]);
    if (itemRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ success: false, message: "Item not found" });
    }

    const item = itemRes.rows[0];
    let newQuantity = Number(item.quantity);

    if (change_type === "in") {
      newQuantity += qty;
    } else if (change_type === "out" || change_type === "waste") {
      if (newQuantity < qty) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          message: `Insufficient stock. Current available: ${item.quantity} ${item.unit}`,
        });
      }
      newQuantity -= qty;
    } else if (change_type === "adjustment") {
      newQuantity = qty; // direct adjustment to new count
    }

    await client.query(
      `UPDATE inventory_items
       SET quantity = $1, last_restocked_at = CASE WHEN $2 = 'in' THEN NOW() ELSE last_restocked_at END
       WHERE id = $3`,
      [newQuantity, change_type, id]
    );

    // Record log
    await client.query(
      `INSERT INTO inventory_logs (item_id, change_type, quantity, unit_price, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, change_type, qty, unit_price || item.cost_price, notes || null, authReq.authUser?.id || null]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: `Stock updated successfully. New quantity: ${newQuantity} ${item.unit}`,
      quantity: newQuantity,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Adjust stock error:", error);
    return res.status(500).json({ success: false, message: "Failed to update stock" });
  } finally {
    client.release();
  }
}

// GET: Stock logs
export async function getStockLogs(req: Request, res: Response) {
  try {
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 20));
    const result = await pool.query(
      `SELECT
        l.*,
        i.name AS item_name,
        i.unit,
        u.name AS user_name
       FROM inventory_logs l
       JOIN inventory_items i ON i.id = l.item_id
       LEFT JOIN users u ON u.id = l.created_by
       ORDER BY l.created_at DESC
       LIMIT $1`,
      [limit]
    );

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get stock logs error:", error);
    return res.status(500).json({ success: false, message: "Unable to load stock logs" });
  }
}
