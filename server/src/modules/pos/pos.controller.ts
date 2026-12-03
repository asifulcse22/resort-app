import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../../config/db";
import { AuthenticatedRequest } from "../../middleware/auth.middleware";

const itemSchema = z.object({
  name: z.string().trim().min(2, "Item name required"),
  category: z.string().trim().min(2, "Category required"),
  price: z.coerce.number().min(0, "Price must be non-negative"),
  is_available: z.boolean().default(true),
  image_url: z.string().optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
});

const orderItemSchema = z.object({
  pos_item_id: z.coerce.number().optional().nullable(),
  item_name: z.string().min(1),
  quantity: z.coerce.number().int().min(1),
  unit_price: z.coerce.number().min(0),
});

const orderSchema = z.object({
  customer_name: z.string().default("Walk-in Guest"),
  booking_id: z.coerce.number().optional().nullable(),
  room_number: z.string().optional().or(z.literal("")),
  payment_status: z.enum(["paid", "charged_to_room", "unpaid"]).default("paid"),
  payment_method: z.string().default("cash"),
  account_id: z.coerce.number().optional().nullable(), // For recording income
  notes: z.string().optional().or(z.literal("")),
  items: z.array(orderItemSchema).min(1, "Order must contain at least one item"),
});

// GET: All POS items
export async function getPosItems(req: Request, res: Response) {
  try {
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const conditions: string[] = [];
    const values: any[] = [];

    if (category) {
      values.push(category);
      conditions.push(`category = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(name ILIKE $${values.length} OR description ILIKE $${values.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const result = await pool.query(
      `SELECT * FROM pos_items ${where} ORDER BY category ASC, name ASC`,
      values
    );

    const categoriesRes = await pool.query(
      "SELECT DISTINCT category FROM pos_items WHERE category IS NOT NULL ORDER BY category ASC"
    );

    return res.json({
      success: true,
      data: result.rows,
      categories: categoriesRes.rows.map((r) => r.category),
    });
  } catch (error) {
    console.error("Get POS items error:", error);
    return res.status(500).json({ success: false, message: "Unable to load menu items" });
  }
}

// POST: Add POS item
export async function createPosItem(req: Request, res: Response) {
  const parsed = itemSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const { name, category, price, is_available, image_url, description } = parsed.data;

  try {
    const result = await pool.query(
      `INSERT INTO pos_items (name, category, price, is_available, image_url, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [name, category, price, is_available ?? true, image_url || null, description || null]
    );

    return res.status(201).json({
      success: true,
      message: "Menu item added successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Create POS item error:", error);
    return res.status(500).json({ success: false, message: "Unable to add menu item" });
  }
}

// PUT: Update POS item
export async function updatePosItem(req: Request, res: Response) {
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

  const { name, category, price, is_available, image_url, description } = parsed.data;

  try {
    const result = await pool.query(
      `UPDATE pos_items
       SET name = $1, category = $2, price = $3, is_available = $4, image_url = $5, description = $6
       WHERE id = $7
       RETURNING *`,
      [name, category, price, is_available, image_url || null, description || null, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Menu item not found" });
    }

    return res.json({
      success: true,
      message: "Menu item updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Update POS item error:", error);
    return res.status(500).json({ success: false, message: "Unable to update menu item" });
  }
}

// DELETE: Remove POS item
export async function deletePosItem(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid item ID" });
  }

  try {
    const result = await pool.query("DELETE FROM pos_items WHERE id = $1 RETURNING id", [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Menu item not found" });
    }

    return res.json({ success: true, message: "Menu item deleted successfully" });
  } catch (error) {
    console.error("Delete POS item error:", error);
    return res.status(500).json({ success: false, message: "Unable to delete menu item" });
  }
}

// GET: All POS orders with items
export async function getPosOrders(req: Request, res: Response) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const ordersRes = await pool.query(
      `SELECT
        o.*,
        u.name AS created_by_name
       FROM pos_orders o
       LEFT JOIN users u ON u.id = o.created_by
       ORDER BY o.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countRes = await pool.query("SELECT COUNT(*)::int AS total FROM pos_orders");

    // Fetch items for these orders
    const orderIds = ordersRes.rows.map((o) => o.id);
    let itemsByOrder: Record<string, any[]> = {};

    if (orderIds.length > 0) {
      const itemsRes = await pool.query(
        `SELECT * FROM pos_order_items WHERE order_id = ANY($1::bigint[])`,
        [orderIds]
      );
      for (const item of itemsRes.rows) {
        if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
        itemsByOrder[item.order_id].push(item);
      }
    }

    const data = ordersRes.rows.map((order) => ({
      ...order,
      items: itemsByOrder[order.id] || [],
    }));

    return res.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total: countRes.rows[0].total,
        totalPages: Math.ceil(countRes.rows[0].total / limit),
      },
    });
  } catch (error) {
    console.error("Get POS orders error:", error);
    return res.status(500).json({ success: false, message: "Unable to load POS orders" });
  }
}

// POST: Create POS Order
export async function createPosOrder(req: Request, res: Response) {
  const authReq = req as AuthenticatedRequest;
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const {
    customer_name,
    booking_id,
    room_number,
    payment_status,
    payment_method,
    account_id,
    notes,
    items,
  } = parsed.data;

  // Calculate totals
  let subtotal = 0;
  for (const item of items) {
    subtotal += item.quantity * item.unit_price;
  }
  const tax_amount = Math.round(subtotal * 0.05 * 100) / 100; // 5% VAT
  const total_amount = subtotal + tax_amount;

  const orderNumber = `POS-${Date.now().toString().slice(-6)}`;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const orderRes = await client.query(
      `INSERT INTO pos_orders (
         order_number, customer_name, booking_id, room_number, subtotal, tax_amount, total_amount,
         payment_status, payment_method, status, notes, created_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'completed', $10, $11)
       RETURNING *`,
      [
        orderNumber,
        customer_name,
        booking_id || null,
        room_number || null,
        subtotal,
        tax_amount,
        total_amount,
        payment_status,
        payment_method,
        notes || null,
        authReq.authUser?.id || null,
      ]
    );

    const orderId = orderRes.rows[0].id;

    for (const item of items) {
      await client.query(
        `INSERT INTO pos_order_items (
           order_id, pos_item_id, item_name, quantity, unit_price, total_price
         ) VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          orderId,
          item.pos_item_id || null,
          item.item_name,
          item.quantity,
          item.unit_price,
          item.quantity * item.unit_price,
        ]
      );
    }

    // If paid and account_id is provided, record directly into accounting/income
    if (payment_status === "paid") {
      let accId = account_id;
      if (!accId) {
        // Find default cash or active account
        const defAcc = await client.query("SELECT id FROM accounts WHERE is_active = TRUE ORDER BY id ASC LIMIT 1");
        accId = defAcc.rows[0]?.id;
      }

      if (accId) {
        let catRes = await client.query(
          "SELECT id FROM categories WHERE name = 'Restaurant / POS Sales' AND type = 'income' LIMIT 1"
        );
        let categoryId = catRes.rows[0]?.id;

        if (!categoryId) {
          const newCat = await client.query(
            "INSERT INTO categories (name, type) VALUES ('Restaurant / POS Sales', 'income') ON CONFLICT (name, type) DO UPDATE SET name = EXCLUDED.name RETURNING id"
          );
          categoryId = newCat.rows[0].id;
        }

        const refNo = `REC-POS-${orderNumber}`;
        await client.query(
          `INSERT INTO transactions (
             reference_no, type, category_id, account_id, booking_id, amount, description, payment_date, created_by
           ) VALUES ($1, 'income', $2, $3, $4, $5, $6, NOW(), $7)`,
          [
            refNo,
            categoryId,
            accId,
            booking_id || null,
            total_amount,
            `POS Order ${orderNumber} - ${customer_name}${room_number ? ` (Room ${room_number})` : ""}`,
            authReq.authUser?.id || null,
          ]
        );
      }
    }

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: `Order ${orderNumber} placed successfully!`,
      data: {
        ...orderRes.rows[0],
        items,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create POS order error:", error);
    return res.status(500).json({ success: false, message: "Failed to place POS order" });
  } finally {
    client.release();
  }
}

// PATCH: Update order status
export async function updateOrderStatus(req: Request, res: Response) {
  const id = Number(req.params.id);
  const { status } = req.body;

  if (isNaN(id) || !["pending", "preparing", "completed", "cancelled"].includes(status)) {
    return res.status(400).json({ success: false, message: "Valid status required" });
  }

  try {
    const result = await pool.query(
      "UPDATE pos_orders SET status = $1 WHERE id = $2 RETURNING *",
      [status, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    return res.json({
      success: true,
      message: `Order status updated to ${status}`,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Update order status error:", error);
    return res.status(500).json({ success: false, message: "Unable to update order status" });
  }
}
