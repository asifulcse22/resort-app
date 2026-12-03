
import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { pool, getEnv } from "../../config/db";
import {
  authenticateToken,
  AuthenticatedRequest
} from "../../middleware/auth.middleware";

import { allowRoles } from "../../middleware/auth.middleware";

const router = Router();

const ownerSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
  password: z.string().min(12).max(72)
});

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(150),
  email: z.string().trim().email("Please enter a valid email address").max(255),
  password: z.string().min(6, "Password must be at least 6 characters").max(72),
  role: z
    .enum(["owner", "admin", "manager", "accountant", "receptionist"])
    .optional()
    .default("manager")
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(72)
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Try again later."
  }
});

// First Owner registration
router.post("/setup-owner", async (req, res) => {
  const validation = ownerSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid registration information"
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
        message: "Owner account has already been created"
      });
    }

    const roleResult = await db.query(
      "SELECT id FROM roles WHERE name = 'owner' LIMIT 1"
    );

    if (roleResult.rowCount === 0) {
      await db.query("ROLLBACK");

      return res.status(500).json({
        success: false,
        message: "Owner role is missing"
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
      user: result.rows[0]
    });
  } catch (error) {
    if (db) {
      await db.query("ROLLBACK").catch(() => {});
    }

    console.error("Owner setup error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create Owner account"
    });
  } finally {
    db?.release();
  }
});

// Public Account Registration (Create Account & Auto Sign In)
router.post("/register", async (req, res) => {
  const validation = registerSchema.safeParse(req.body);

  if (!validation.success) {
    const firstIssue = validation.error.issues[0]?.message || "Invalid registration details";
    return res.status(400).json({
      success: false,
      message: firstIssue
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
        message: "An account with this email already exists. Please sign in."
      });
    }

    // Ensure requested role exists in roles table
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
        message: "Role configuration is missing"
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
      throw new Error("JWT_SECRET is missing");
    }

    const token = jwt.sign(
      {
        sub: String(newUser.id),
        role: roleResult.rows[0].name
      },
      secret,
      { expiresIn: "8h" }
    );

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: roleResult.rows[0].name
      }
    });
  } catch (error) {
    if (db) {
      await db.query("ROLLBACK").catch(() => {});
    }

    console.error("Register error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create account"
    });
  } finally {
    db?.release();
  }
});

// Login API
router.post("/login", loginLimiter, async (req, res) => {
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email and password"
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
        message: "Invalid email or password"
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const secret = getEnv("JWT_SECRET");

    if (!secret) {
      throw new Error("JWT_SECRET is missing");
    }

    const token = jwt.sign(
      {
        sub: String(user.id),
        role: user.role
      },
      secret,
      { expiresIn: "8h" }
    );

    return res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
});

// Get currently logged-in user
router.get("/me", authenticateToken, (req, res) => {
  const authReq = req as AuthenticatedRequest;

  return res.json({
    success: true,
    user: authReq.authUser
  });
});

// Test Owner-only access
router.get(
  "/owner-check",
  authenticateToken,
  allowRoles("owner"),
  (_req, res) => {
    res.json({
      success: true,
      message: "Owner permission verified"
    });
  }
);

export default router;
