import { z } from "zod";
import bcrypt from "bcryptjs";
import { pool, getEnv } from "../../../server/src/config/db";
import { EdgeRequest, EdgeResponse, signJwt } from "./router";

const ownerSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
  password: z.string().min(12).max(72),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(150),
  email: z.string().trim().email("Please enter a valid email address").max(255),
  password: z.string().min(6, "Password must be at least 6 characters").max(72),
  role: z
    .enum(["owner", "admin", "manager", "accountant", "receptionist"])
    .optional()
    .default("manager"),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(72),
});

export async function handleSetupOwner(req: EdgeRequest, res: EdgeResponse) {
  const validation = ownerSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid registration information",
    });
  }

  const { name, email, password } = validation.data;
  const normalizedEmail = email.toLowerCase();

  let db;
  try {
    db = await pool.connect();
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock($1)", [360001]);

    const existingOwner = await db.query(
      `SELECT id FROM users
       WHERE role_id = (SELECT id FROM roles WHERE name = 'owner')
       LIMIT 1`
    );

    if (existingOwner.rowCount && existingOwner.rowCount > 0) {
      await db.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Owner account has already been created",
      });
    }

    const roleResult = await db.query(
      "SELECT id FROM roles WHERE name = 'owner' LIMIT 1"
    );

    if (roleResult.rowCount === 0) {
      await db.query("ROLLBACK");
      return res.status(500).json({
        success: false,
        message: "Owner role is missing",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await db.query(
      `INSERT INTO users (name, email, password_hash, role_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role_id, created_at`,
      [name, normalizedEmail, passwordHash, roleResult.rows[0].id]
    );

    await db.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Owner account created successfully",
      user: result.rows[0],
    });
  } catch (error) {
    if (db) {
      await db.query("ROLLBACK").catch(() => {});
    }
    console.error("Owner setup error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not create Owner account",
    });
  } finally {
    db?.release();
  }
}

export async function handleRegister(req: EdgeRequest, res: EdgeResponse) {
  const validation = registerSchema.safeParse(req.body);
  if (!validation.success) {
    const firstIssue =
      validation.error.issues[0]?.message || "Invalid registration details";
    return res.status(400).json({
      success: false,
      message: firstIssue,
    });
  }

  const { name, email, password, role } = validation.data;
  const normalizedEmail = email.toLowerCase();

  let db;
  try {
    db = await pool.connect();
    await db.query("BEGIN");

    const existing = await db.query(
      "SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1",
      [normalizedEmail]
    );

    if (existing.rowCount && existing.rowCount > 0) {
      await db.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists. Please sign in.",
      });
    }

    await db.query(
      "INSERT INTO roles (name) VALUES ($1) ON CONFLICT (name) DO NOTHING",
      [role]
    );

    const roleResult = await db.query(
      "SELECT id, name FROM roles WHERE name = $1 LIMIT 1",
      [role]
    );

    if (roleResult.rowCount === 0) {
      await db.query("ROLLBACK");
      return res.status(500).json({
        success: false,
        message: "Role configuration is missing",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const inserted = await db.query(
      `INSERT INTO users (name, email, password_hash, role_id, is_active)
       VALUES ($1, $2, $3, $4, TRUE)
       RETURNING id, name, email, created_at`,
      [name, normalizedEmail, passwordHash, roleResult.rows[0].id]
    );

    await db.query("COMMIT");

    const newUser = inserted.rows[0];
    const secret = getEnv("JWT_SECRET");
    if (!secret) {
      return res.status(500).json({
        success: false,
        message: "Server authentication secret (JWT_SECRET) is missing",
      });
    }

    const token = await signJwt(
      {
        sub: String(newUser.id),
        role: roleResult.rows[0].name,
      },
      secret,
      8 * 60 * 60
    );

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: roleResult.rows[0].name,
      },
    });
  } catch (error) {
    if (db) {
      await db.query("ROLLBACK").catch(() => {});
    }
    console.error("Register error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not create account",
    });
  } finally {
    db?.release();
  }
}

export async function handleLogin(req: EdgeRequest, res: EdgeResponse) {
  const validation = loginSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email and password",
    });
  }

  const { email, password } = validation.data;

  try {
    const result = await pool.query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.password_hash,
         u.is_active,
         r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE LOWER(u.email) = LOWER($1)
       LIMIT 1`,
      [email]
    );

    const user = result.rows[0];
    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const secret = getEnv("JWT_SECRET");
    if (!secret) {
      return res.status(500).json({
        success: false,
        message: "Server authentication secret (JWT_SECRET) is missing",
      });
    }

    const token = await signJwt(
      {
        sub: String(user.id),
        role: user.role,
      },
      secret,
      8 * 60 * 60
    );

    return res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
}

export function handleMe(req: EdgeRequest, res: EdgeResponse) {
  return res.json({
    success: true,
    user: req.authUser,
  });
}

export function handleOwnerCheck(_req: EdgeRequest, res: EdgeResponse) {
  return res.json({
    success: true,
    message: "Owner permission verified",
  });
}
