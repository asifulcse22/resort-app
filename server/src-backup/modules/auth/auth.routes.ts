
import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { pool } from "../../config/db";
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

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(72)
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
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

    const secret = process.env.JWT_SECRET;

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
