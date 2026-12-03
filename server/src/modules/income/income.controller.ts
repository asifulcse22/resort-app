
import type { Response } from "express";
import { z } from "zod";
import { randomBytes } from "crypto";
import { pool } from "../../config/db";
import type { AuthenticatedRequest } from "../../middleware/auth.middleware";

const incomeSchema = z.object({
  category_id: z.coerce.number().int().positive(),
  account_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive(),
  description: z.string().trim().max(1000).optional().default(""),
  payment_date: z.string().optional()
});

function getQueryString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : undefined;
}

function generateReference(): string {
  return `INC-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

// GET /api/income
export async function getIncome(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const startDate = getQueryString(req.query.start_date);
    const endDate = getQueryString(req.query.end_date);
    const search = getQueryString(req.query.search);

    const pageValue = Number(getQueryString(req.query.page) || 1);
    const limitValue = Number(getQueryString(req.query.limit) || 20);

    const page = Number.isSafeInteger(pageValue) && pageValue > 0
      ? pageValue
      : 1;

    const limit = Number.isSafeInteger(limitValue) && limitValue > 0
      ? Math.min(limitValue, 100)
      : 20;

    const offset = (page - 1) * limit;

    const conditions: string[] = ["t.type = 'income'"];
    const values: unknown[] = [];

    if (startDate) {
      if (Number.isNaN(Date.parse(startDate))) {
        return res.status(400).json({
          success: false,
          message: "Invalid start date"
        });
      }

      values.push(startDate);
      conditions.push(`t.payment_date >= $${values.length}::date`);
    }

    if (endDate) {
      if (Number.isNaN(Date.parse(endDate))) {
        return res.status(400).json({
          success: false,
          message: "Invalid end date"
        });
      }

      values.push(endDate);
      conditions.push(`t.payment_date < ($${values.length}::date + INTERVAL '1 day')`);
    }

    if (search) {
      values.push(`%${search}%`);
      const index = values.length;

      conditions.push(
        `(t.reference_no ILIKE $${index}
          OR t.description ILIKE $${index}
          OR c.name ILIKE $${index}
          OR a.name ILIKE $${index})`
      );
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

    const dataResult = await pool.query(
      `SELECT
          t.id,
          t.reference_no,
          t.amount,
          t.description,
          t.payment_date,
          t.created_at,
          c.id AS category_id,
          c.name AS category_name,
          a.id AS account_id,
          a.name AS account_name,
          a.account_type
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
       WHERE ${whereClause}
       ORDER BY t.payment_date DESC, t.id DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    return res.json({
      success: true,
      data: dataResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Get income error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load income records"
    });
  }
}

// POST /api/income
export async function createIncome(
  req: AuthenticatedRequest,
  res: Response
) {
  const parsed = incomeSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid income information",
      errors: parsed.error.flatten()
    });
  }

  const {
    category_id,
    account_id,
    amount,
    description,
    payment_date
  } = parsed.data;

  if (
    payment_date &&
    Number.isNaN(Date.parse(payment_date))
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid payment date"
    });
  }

  const userId = req.authUser?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const categoryResult = await client.query(
      `SELECT id
       FROM categories
       WHERE id = $1 AND type = 'income'`,
      [category_id]
    );

    if (categoryResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid income category"
      });
    }

    const accountResult = await client.query(
      `SELECT id
       FROM accounts
       WHERE id = $1 AND is_active = TRUE`,
      [account_id]
    );

    if (accountResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid or inactive payment account"
      });
    }

    const referenceNo = generateReference();

    const result = await client.query(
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
       VALUES ($1, 'income', $2, $3, $4, $5, COALESCE($6::timestamptz, NOW()), $7)
       RETURNING id, reference_no, type, category_id, account_id,
                 amount, description, payment_date, created_at`,
      [
        referenceNo,
        category_id,
        account_id,
        amount,
        description,
        payment_date || null,
        userId
      ]
    );

    const income = result.rows[0];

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
        "CREATE_INCOME",
        "transactions",
        income.id,
        JSON.stringify({
          reference_no: referenceNo,
          amount,
          category_id,
          account_id
        })
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Income recorded successfully",
      data: income
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Create income error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to record income"
    });
  } finally {
    client.release();
  }
}

// GET /api/income/summary
export async function getIncomeSummary(
  _req: AuthenticatedRequest,
  res: Response
) {
  try {
    const result = await pool.query(
      `SELECT
          COALESCE(SUM(amount), 0)::numeric(14,2) AS total_income,
          COUNT(*)::int AS total_transactions,
          COALESCE(
            SUM(amount) FILTER (
              WHERE payment_date >= CURRENT_DATE
                AND payment_date < CURRENT_DATE + INTERVAL '1 day'
            ), 0
          )::numeric(14,2) AS today_income
       FROM transactions
       WHERE type = 'income'`
    );

    return res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Income summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load income summary"
    });
  }
}

// GET /api/income/options
export async function getIncomeOptions(
  _req: AuthenticatedRequest,
  res: Response
) {
  try {
    const [categories, accounts] = await Promise.all([
      pool.query(
        `SELECT id, name
         FROM categories
         WHERE type = 'income'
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
    console.error("Income options error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load income options"
    });
  }
}
