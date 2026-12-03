import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../../config/db";
import { AuthenticatedRequest } from "../../middleware/auth.middleware";

const employeeSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  phone: z.string().trim().min(6, "Valid phone number required"),
  designation: z.string().trim().min(2, "Designation is required"),
  monthly_salary: z.coerce.number().min(0, "Salary must be non-negative"),
  joining_date: z.string().optional().or(z.literal("")),
  status: z.enum(["active", "inactive"]).default("active"),
});

// GET: All staff members
export async function getStaff(req: Request, res: Response) {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";

    const conditions: string[] = [];
    const values: any[] = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(e.name ILIKE $${values.length} OR e.phone ILIKE $${values.length} OR e.designation ILIKE $${values.length})`);
    }

    if (status && (status === "active" || status === "inactive")) {
      values.push(status);
      conditions.push(`e.status = $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const query = `
      SELECT
        e.id,
        e.name,
        e.phone,
        e.designation,
        e.monthly_salary,
        e.joining_date,
        e.status,
        e.created_at,
        COUNT(s.id)::int AS total_salary_records,
        COALESCE(SUM(s.paid_amount), 0)::numeric AS total_paid_salaries
      FROM employees e
      LEFT JOIN salaries s ON s.employee_id = e.id
      ${where}
      GROUP BY e.id
      ORDER BY e.status ASC, e.name ASC
    `;

    const result = await pool.query(query, values);

    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get staff error:", error);
    return res.status(500).json({ success: false, message: "Unable to load staff members" });
  }
}

// POST: Add new employee
export async function createEmployee(req: Request, res: Response) {
  const parsed = employeeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const { name, phone, designation, monthly_salary, joining_date, status } = parsed.data;

  try {
    const result = await pool.query(
      `INSERT INTO employees (name, phone, designation, monthly_salary, joining_date, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        name,
        phone,
        designation,
        monthly_salary,
        joining_date ? new Date(joining_date) : new Date(),
        status || "active",
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Employee added successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Create employee error:", error);
    return res.status(500).json({ success: false, message: "Unable to add employee" });
  }
}

// PUT: Update employee
export async function updateEmployee(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid employee ID" });
  }

  const parsed = employeeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const { name, phone, designation, monthly_salary, joining_date, status } = parsed.data;

  try {
    const result = await pool.query(
      `UPDATE employees
       SET name = $1, phone = $2, designation = $3, monthly_salary = $4, joining_date = $5, status = $6
       WHERE id = $7
       RETURNING *`,
      [
        name,
        phone,
        designation,
        monthly_salary,
        joining_date ? new Date(joining_date) : null,
        status,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    return res.json({
      success: true,
      message: "Employee updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Update employee error:", error);
    return res.status(500).json({ success: false, message: "Unable to update employee" });
  }
}

// DELETE: Delete employee
export async function deleteEmployee(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid employee ID" });
  }

  try {
    // Check if salary history exists
    const salaryCheck = await pool.query(
      "SELECT COUNT(*)::int AS count FROM salaries WHERE employee_id = $1",
      [id]
    );

    if (salaryCheck.rows[0].count > 0) {
      // Soft-delete by setting status to inactive
      await pool.query("UPDATE employees SET status = 'inactive' WHERE id = $1", [id]);
      return res.json({
        success: true,
        message: "Employee marked as inactive because payroll history exists.",
      });
    }

    const result = await pool.query("DELETE FROM employees WHERE id = $1 RETURNING id", [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    return res.json({
      success: true,
      message: "Employee removed successfully",
    });
  } catch (error) {
    console.error("Delete employee error:", error);
    return res.status(500).json({ success: false, message: "Unable to delete employee" });
  }
}

// GET: Salary sheet for a specific month
export async function getSalaries(req: Request, res: Response) {
  try {
    const month = typeof req.query.month === "string" ? req.query.month : ""; // format YYYY-MM
    let dateFilter = "";
    const values: any[] = [];

    if (month) {
      values.push(`${month}-01`);
      dateFilter = `WHERE s.salary_month = $1::date`;
    }

    const query = `
      SELECT
        s.id,
        s.employee_id,
        s.salary_month,
        s.amount,
        s.paid_amount,
        s.status,
        s.created_at,
        e.name AS employee_name,
        e.designation,
        e.phone,
        e.status AS employee_status
      FROM salaries s
      JOIN employees e ON e.id = s.employee_id
      ${dateFilter}
      ORDER BY s.salary_month DESC, e.name ASC
    `;

    const result = await pool.query(query, values);

    // Also get accounts list for payment dropdown
    const accountsRes = await pool.query(
      "SELECT id, name, account_type FROM accounts WHERE is_active = TRUE ORDER BY name ASC"
    );

    return res.json({
      success: true,
      data: result.rows,
      accounts: accountsRes.rows,
    });
  } catch (error) {
    console.error("Get salaries error:", error);
    return res.status(500).json({ success: false, message: "Unable to load payroll" });
  }
}

// POST: Generate monthly payroll records for all active employees
export async function generateMonthlyPayroll(req: Request, res: Response) {
  const { month } = req.body; // e.g. "2026-11"
  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({ success: false, message: "Valid month in YYYY-MM format required" });
  }

  const salaryDate = `${month}-01`;

  try {
    const activeStaff = await pool.query(
      "SELECT id, monthly_salary FROM employees WHERE status = 'active'"
    );

    let generatedCount = 0;
    for (const emp of activeStaff.rows) {
      const insert = await pool.query(
        `INSERT INTO salaries (employee_id, salary_month, amount, paid_amount, status)
         VALUES ($1, $2, $3, 0, 'unpaid')
         ON CONFLICT (employee_id, salary_month) DO NOTHING
         RETURNING id`,
        [emp.id, salaryDate, emp.monthly_salary]
      );
      if (insert.rowCount && insert.rowCount > 0) {
        generatedCount++;
      }
    }

    return res.json({
      success: true,
      message: `Payroll processed: ${generatedCount} new salary entries generated for ${month}.`,
    });
  } catch (error) {
    console.error("Generate payroll error:", error);
    return res.status(500).json({ success: false, message: "Failed to generate monthly payroll" });
  }
}

// POST: Pay salary
export async function paySalary(req: Request, res: Response) {
  const authReq = req as AuthenticatedRequest;
  const { salary_id, pay_amount, account_id, notes } = req.body;

  const id = Number(salary_id);
  const amountToPay = Number(pay_amount);
  const accId = Number(account_id);

  if (isNaN(id) || isNaN(amountToPay) || amountToPay <= 0 || isNaN(accId)) {
    return res.status(400).json({
      success: false,
      message: "Valid salary ID, payment amount, and payment account are required",
    });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const salaryRes = await client.query(
      `SELECT s.*, e.name AS employee_name
       FROM salaries s
       JOIN employees e ON e.id = s.employee_id
       WHERE s.id = $1 FOR UPDATE`,
      [id]
    );

    if (salaryRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ success: false, message: "Salary record not found" });
    }

    const current = salaryRes.rows[0];
    const newPaidAmount = Number(current.paid_amount) + amountToPay;
    const totalAmount = Number(current.amount);

    if (newPaidAmount > totalAmount) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: `Payment amount exceeds due balance. Due: ৳${totalAmount - Number(current.paid_amount)}`,
      });
    }

    const newStatus = newPaidAmount >= totalAmount ? "paid" : "partial";

    await client.query(
      `UPDATE salaries
       SET paid_amount = $1, status = $2
       WHERE id = $3`,
      [newPaidAmount, newStatus, id]
    );

    // Look for or create Salary expense category
    let catRes = await client.query(
      "SELECT id FROM categories WHERE name = 'Staff Salary' AND type = 'expense' LIMIT 1"
    );
    let categoryId = catRes.rows[0]?.id;

    if (!categoryId) {
      const newCat = await client.query(
        "INSERT INTO categories (name, type) VALUES ('Staff Salary', 'expense') ON CONFLICT (name, type) DO UPDATE SET name = EXCLUDED.name RETURNING id"
      );
      categoryId = newCat.rows[0].id;
    }

    // Record expense transaction
    const referenceNo = `SAL-${Date.now().toString().slice(-8)}`;
    await client.query(
      `INSERT INTO transactions (
         reference_no, type, category_id, account_id, amount, description, payment_date, created_by
       ) VALUES ($1, 'expense', $2, $3, $4, $5, NOW(), $6)`,
      [
        referenceNo,
        categoryId,
        accId,
        amountToPay,
        `Salary payout to ${current.employee_name} (${notes || "Staff payroll"})`,
        authReq.authUser?.id || null,
      ]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: `Salary payment of ৳${amountToPay} recorded successfully.`,
      status: newStatus,
      paid_amount: newPaidAmount,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Pay salary error:", error);
    return res.status(500).json({ success: false, message: "Salary payment failed" });
  } finally {
    client.release();
  }
}
