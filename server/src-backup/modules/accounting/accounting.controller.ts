
import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { z } from "zod";
import { pool } from "../../config/db";

// GET /api/accounting/summary
// Account-wise current balance
export async function getAccountingSummary(
  req: Request,
  res: Response
) {
  try {
    const result = await pool.query(`
      SELECT
        a.id,
        a.name,
        a.account_type,
        a.opening_balance,
        COALESCE(SUM(
          CASE
            WHEN t.type = 'income' AND t.account_id = a.id
              THEN t.amount
            WHEN t.type = 'transfer' AND t.destination_account_id = a.id
              THEN t.amount
            ELSE 0
          END
        ), 0) AS total_credit,
        COALESCE(SUM(
          CASE
            WHEN t.type = 'expense' AND t.account_id = a.id
              THEN t.amount
            WHEN t.type = 'transfer' AND t.account_id = a.id
              THEN t.amount
            ELSE 0
          END
        ), 0) AS total_debit,
        (
          a.opening_balance
          + COALESCE(SUM(
              CASE
                WHEN t.type = 'income' AND t.account_id = a.id
                  THEN t.amount
                WHEN t.type = 'transfer' AND t.destination_account_id = a.id
                  THEN t.amount
                ELSE 0
              END
            ), 0)
          - COALESCE(SUM(
              CASE
                WHEN t.type = 'expense' AND t.account_id = a.id
                  THEN t.amount
                WHEN t.type = 'transfer' AND t.account_id = a.id
                  THEN t.amount
                ELSE 0
              END
            ), 0)
        ) AS current_balance
      FROM accounts a
      LEFT JOIN transactions t
        ON t.account_id = a.id
        OR t.destination_account_id = a.id
      WHERE a.is_active = TRUE
      GROUP BY a.id
      ORDER BY a.name
    `);

    const totals = result.rows.reduce(
      (acc, account) => {
        acc.totalBalance += Number(account.current_balance);
        acc.totalCredit += Number(account.total_credit);
        acc.totalDebit += Number(account.total_debit);
        return acc;
      },
      { totalBalance: 0, totalCredit: 0, totalDebit: 0 }
    );

    return res.json({
      success: true,
      data: {
        accounts: result.rows,
        totals
      }
    });
  } catch (error) {
    console.error("Accounting summary error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load accounting summary"
    });
  }
}

// GET /api/accounting/transactions
// All income, expense and transfer records
export async function getAccountingTransactions(
  req: Request,
  res: Response
) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions: string[] = ["1=1"];
    const values: unknown[] = [];

    const type =
      typeof req.query.type === "string" ? req.query.type : "";

    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const from =
      typeof req.query.from === "string" ? req.query.from : "";

    const to =
      typeof req.query.to === "string" ? req.query.to : "";

    const accountId =
      typeof req.query.account_id === "string"
        ? Number(req.query.account_id)
        : 0;

    if (["income", "expense", "transfer"].includes(type)) {
      values.push(type);
      conditions.push(`t.type = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(
        t.reference_no ILIKE $${values.length}
        OR COALESCE(t.description, '') ILIKE $${values.length}
        OR COALESCE(c.name, '') ILIKE $${values.length}
        OR COALESCE(a.name, '') ILIKE $${values.length}
        OR COALESCE(da.name, '') ILIKE $${values.length}
      )`);
    }

    if (from) {
      values.push(from);
      conditions.push(`t.payment_date >= $${values.length}::date`);
    }

    if (to) {
      values.push(to);
      conditions.push(
        `t.payment_date < ($${values.length}::date + INTERVAL '1 day')`
      );
    }

    if (Number.isSafeInteger(accountId) && accountId > 0) {
      values.push(accountId);
      conditions.push(
        `(t.account_id = $${values.length} OR t.destination_account_id = $${values.length})`
      );
    }

    const whereClause = conditions.join(" AND ");

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
       LEFT JOIN accounts da ON da.id = t.destination_account_id
       WHERE ${whereClause}`,
      values
    );

    const total = countResult.rows[0].total;

    const result = await pool.query(
      `SELECT
        t.id,
        t.reference_no,
        t.type,
        t.amount,
        t.description,
        t.payment_date,
        t.category_id,
        c.name AS category_name,
        t.account_id,
        a.name AS account_name,
        t.destination_account_id,
        da.name AS destination_account_name,
        u.name AS created_by_name
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
       LEFT JOIN accounts da ON da.id = t.destination_account_id
       LEFT JOIN users u ON u.id = t.created_by
       WHERE ${whereClause}
       ORDER BY t.payment_date DESC, t.id DESC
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
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Accounting transactions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load transactions"
    });
  }
}

// GET /api/accounting/options
export async function getAccountingOptions(
  req: Request,
  res: Response
) {
  try {
    const result = await pool.query(
      `SELECT id, name, account_type, opening_balance
       FROM accounts
       WHERE is_active = TRUE
       ORDER BY name`
    );

    return res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error("Accounting options error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load accounts"
    });
  }
}

// POST /api/accounting/transfer
const transferSchema = z.object({
  account_id: z.coerce.number().int().positive(),
  destination_account_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive(),
  description: z.string().trim().max(1000).optional().default(""),
  payment_date: z.string().optional()
});

export async function createTransfer(
  req: Request,
  res: Response
) {
  const parsed = transferSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid transfer information",
      errors: parsed.error.issues
    });
  }

  const {
    account_id,
    destination_account_id,
    amount,
    description,
    payment_date
  } = parsed.data;

  if (account_id === destination_account_id) {
    return res.status(400).json({
      success: false,
      message: "Source and destination accounts must be different"
    });
  }

  const userId = Number((req as any).user?.id) || null;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const accounts = await client.query(
      `SELECT id, name, opening_balance
       FROM accounts
       WHERE id = ANY($1::int[])
         AND is_active = TRUE
       FOR UPDATE`,
      [[account_id, destination_account_id]]
    );

    if (accounts.rowCount !== 2) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Invalid or inactive account"
      });
    }

    const source = await client.query(
      `SELECT
        a.opening_balance
        + COALESCE(SUM(
            CASE
              WHEN t.type = 'income' AND t.account_id = a.id THEN t.amount
              WHEN t.type = 'transfer' AND t.destination_account_id = a.id THEN t.amount
              ELSE 0
            END
          ), 0)
        - COALESCE(SUM(
            CASE
              WHEN t.type = 'expense' AND t.account_id = a.id THEN t.amount
              WHEN t.type = 'transfer' AND t.account_id = a.id THEN t.amount
              ELSE 0
            END
          ), 0) AS balance
       FROM accounts a
       LEFT JOIN transactions t
         ON t.account_id = a.id OR t.destination_account_id = a.id
       WHERE a.id = $1
       GROUP BY a.id`,
      [account_id]
    );

    if (Number(source.rows[0].balance) < amount) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Insufficient account balance for this transfer"
      });
    }

    const referenceNo = `TRF-${randomUUID()
      .replace(/-/g, "")
      .slice(0, 12)
      .toUpperCase()}`;

    const inserted = await client.query(
      `INSERT INTO transactions (
        reference_no,
        type,
        account_id,
        destination_account_id,
        amount,
        description,
        payment_date,
        created_by
      )
      VALUES (
        $1, 'transfer', $2, $3, $4, $5,
        COALESCE($6::date, CURRENT_DATE), $7
      )
      RETURNING id`,
      [
        referenceNo,
        account_id,
        destination_account_id,
        amount,
        description || null,
        payment_date || null,
        userId
      ]
    );

    await client.query(
      `INSERT INTO audit_logs (
        user_id, action, table_name, record_id, details
      )
      VALUES ($1, 'CREATE', 'transactions', $2, $3::jsonb)`,
      [
        userId,
        inserted.rows[0].id,
        JSON.stringify({
          reference_no: referenceNo,
          type: "transfer",
          amount,
          account_id,
          destination_account_id
        })
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Account transfer completed successfully",
      data: {
        id: inserted.rows[0].id,
        reference_no: referenceNo,
        amount,
        account_id,
        destination_account_id
      }
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Account transfer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to transfer funds"
    });
  } finally {
    client.release();
  }
}
