
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { pool, getEnv } from "../config/db";

export interface AuthenticatedRequest extends Request {
  authUser?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export async function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authReq = req as AuthenticatedRequest;
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  const token = authHeader.split(" ")[1];
  const secret = getEnv("JWT_SECRET");

  if (!secret) {
    return res.status(500).json({
      success: false,
      message: "Server authentication is not configured"
    });
  }

  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"]
    }) as jwt.JwtPayload;

    if (!decoded.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token"
      });
    }

    // Check current account status and role from the database.
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1 AND u.is_active = TRUE
       LIMIT 1`,
      [decoded.sub]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({
        success: false,
        message: "Account not found or inactive"
      });
    }

    const user = result.rows[0];

    authReq.authUser = {
      id: String(user.id),
      name: user.name,
      email: user.email,
      role: user.role
    };

    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
}

export function allowRoles(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as AuthenticatedRequest;

    if (!authReq.authUser) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (!allowedRoles.includes(authReq.authUser.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource"
      });
    }

    next();
  };
}
