
import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { z } from "zod";
import { pool } from "../../config/db";

const expenseSchema = z.object({
  category_id: z.coerce.number().int().positive(),
  account_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive(),
  description: z.string().trim().max(1000).optional().default(""),
  payment_date: z.string().optional()
});

// GET /api/expense/options
export async function getExpenseOptions(
  req: Request,
  res: Response
) {
  try {
    const [categories, accounts] = await Promise.all([
      pool.query(
        `SELECT id, name
         FROM categories
         WHERE type = 'expense'
         ORDER BY name`
      ),
      pool.query(
        `SELECT id, name, account_type
         FROM accounts
         WHERE is_active = TRUE
         ORDER BY name`
      )
    ]);

    return res.json({
      success: true,
      data: {
        categories: categories.rows,
        accounts: accounts.rows
      }
    });
  } catch (error) {
    console.error("Expense options error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load expense options"
    });
  }
}

// GET /api/expense
export async function getExpenses(
  req: Request,
  res: Response
) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );
    const offset = (page - 1) * limit;

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const from =
      typeof req.query.from === "string" ? req.query.from : "";

    const to =
      typeof req.query.to === "string" ? req.query.to : "";

    const conditions: string[] = ["t.type = 'expense'"];
    const values: unknown[] = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(
        `(t.reference_no ILIKE $${values.length}
          OR t.description ILIKE $${values.length}
          OR c.name ILIKE $${values.length}
          OR a.name ILIKE $${values.length})`
      );
    }

    if (from) {
      values.push(from);
      conditions.push(`t.payment_date >= $${values.length}::date`);
    }

    if (to) {
      values.push(to);
      conditions.push(`t.payment_date < ($${values.length}::date + INTERVAL '1 day')`);
    }

    const whereClause = conditions.join(" AND ");

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
       WHERE ${whereClause}`,
      values
    );

    const total = countResult.rows[0].total;

    const listValues = [...values, limit, offset];

    const result = await pool.query(
      `SELECT
         t.id,
         t.reference_no,
         t.amount,
         t.description,
         t.payment_date,
         t.category_id,
         c.name AS category_name,
         t.account_id,
         a.name AS account_name,
         a.account_type,
         u.name AS created_by_name
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
       LEFT JOIN users u ON u.id = t.created_by
       WHERE ${whereClause}
       ORDER BY t.payment_date DESC, t.id DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      listValues
    );

    return res.json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Get expenses error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load expenses"
    });
  }
}

// POST /api/expense
export async function createExpense(
  req: Request,
  res: Response
) {
  const parsed = expenseSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid expense information",
      errors: parsed.error.issues
    });
  }

  const {
    category_id,
    account_id,
    amount,
    description,
    payment_date
  } = parsed.data;

  const userId = Number((req as any).user?.id) || null;
  const client = await pool.connect();

  try {
    const category = await client.query(
      `SELECT id FROM categories
       WHERE id = $1 AND type = 'expense'`,
      [category_id]
    );

    if (category.rowCount === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense category"
      });
    }

    const account = await client.query(
      `SELECT id FROM accounts
       WHERE id = $1 AND is_active = TRUE`,
      [account_id]
    );

    if (account.rowCount === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid or inactive account"
      });
    }

    const referenceNo = `EXP-${randomUUID()
      .replace(/-/g, "")
      .slice(0, 12)
      .toUpperCase()}`;

    await client.query("BEGIN");

    const inserted = await client.query(
      `INSERT INTO transactions (
         reference_no,
         type,
         category_id,
         account_id,
         amount,
         description,
         payment_date,
         created_by
       )
       VALUES ($1, 'expense', $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE), $7)
       RETURNING id`,
      [
        referenceNo,
        category_id,
        account_id,
        amount,
        description || null,
        payment_date || null,
        userId
      ]
    );

    const expenseId = inserted.rows[0].id;

    await client.query(
      `INSERT INTO audit_logs (
         user_id,
         action,
         table_name,
         record_id,
         details
       )
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        userId,
        "CREATE",
        "transactions",
        expenseId,
        JSON.stringify({
          reference_no: referenceNo,
          type: "expense",
          amount,
          category_id,
          account_id
        })
      ]
    );

    await client.query("COMMIT");

    const result = await pool.query(
      `SELECT
         t.id,
         t.reference_no,
         t.amount,
         t.description,
         t.payment_date,
         t.category_id,
         c.name AS category_name,
         t.account_id,
         a.name AS account_name,
         a.account_type,
         u.name AS created_by_name
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
       LEFT JOIN users u ON u.id = t.created_by
       WHERE t.id = $1`,
      [expenseId]
    );

    return res.status(201).json({
      success: true,
      message: "Expense added successfully",
      data: result.rows[0]
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Create expense error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create expense"
    });
  } finally {
    client.release();
  }
}
