import { pool, getEnv } from "../../../server/src/config/db";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface EdgeRequest {
  method: string;
  path: string;
  headers: Record<string, string>;
  query: Record<string, string>;
  params: Record<string, string>;
  body: any;
  authUser?: AuthUser;
}

export class EdgeResponse {
  private _status = 200;
  private _payload: unknown = null;
  private _sent = false;

  status(code: number) {
    this._status = code;
    return this;
  }

  json(data: unknown) {
    this._payload = data;
    this._sent = true;
    return this;
  }

  get sent() {
    return this._sent;
  }

  get statusCode() {
    return this._status;
  }

  get payload() {
    return this._payload;
  }
}

export type EdgeHandler = (req: any, res: any) => Promise<any> | any;

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string, usage: ("sign" | "verify")[]) {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usage
  );
}

export async function signJwt(
  payload: Record<string, unknown>,
  secret: string,
  expiresInSeconds = 8 * 60 * 60
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  };

  const enc = new TextEncoder();
  const headerB64 = base64UrlEncode(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payloadB64 = base64UrlEncode(enc.encode(JSON.stringify(fullPayload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await importHmacKey(secret, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(signingInput));
  const sigB64 = base64UrlEncode(new Uint8Array(signature));

  return `${signingInput}.${sigB64}`;
}

export async function verifyJwt(
  token: string,
  secret: string
): Promise<Record<string, any> | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, sigB64] = parts;
    const headerJson = JSON.parse(new TextDecoder().decode(base64UrlDecode(headerB64)));
    if (headerJson.alg !== "HS256") return null;

    const enc = new TextEncoder();
    const key = await importHmacKey(secret, ["verify"]);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlDecode(sigB64),
      enc.encode(`${headerB64}.${payloadB64}`)
    );

    if (!valid) return null;

    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(payloadB64)));
    if (typeof payload.exp === "number" && Math.floor(Date.now() / 1000) >= payload.exp) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export async function authenticateEdgeRequest(
  req: EdgeRequest,
  res: EdgeResponse
): Promise<boolean> {
  const authHeader = req.headers["authorization"];

  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return false;
  }

  const token = authHeader.split(" ")[1];
  const secret = getEnv("JWT_SECRET");

  if (!secret) {
    res.status(500).json({
      success: false,
      message: "Server authentication is not configured (JWT_SECRET missing)",
    });
    return false;
  }

  const decoded = await verifyJwt(token, secret);
  if (!decoded || !decoded.sub) {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
    return false;
  }

  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1 AND u.is_active = TRUE
       LIMIT 1`,
      [decoded.sub]
    );

    if (!result.rowCount) {
      res.status(401).json({ success: false, message: "Account not found or inactive" });
      return false;
    }

    const user = result.rows[0];
    req.authUser = {
      id: String(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return true;
  } catch {
    res.status(401).json({ success: false, message: "Authentication verification failed" });
    return false;
  }
}

export function checkEdgeRoles(
  req: EdgeRequest,
  res: EdgeResponse,
  allowedRoles: string[]
): boolean {
  if (!req.authUser) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return false;
  }

  if (!allowedRoles.includes(req.authUser.role)) {
    res.status(403).json({
      success: false,
      message: "You do not have permission to access this resource",
    });
    return false;
  }

  return true;
}

interface RouteDef {
  method: string;
  segments: string[];
  requireAuth: boolean;
  allowedRoles?: string[];
  handler: EdgeHandler;
}

export class EdgeRouter {
  private routes: RouteDef[] = [];

  private add(
    method: string,
    path: string,
    options: { requireAuth?: boolean; roles?: string[] },
    handler: EdgeHandler
  ) {
    const clean = path.replace(/\/+$/, "") || "/";
    const segments = clean.split("/").filter(Boolean);
    this.routes.push({
      method: method.toUpperCase(),
      segments,
      requireAuth: options.requireAuth ?? true,
      allowedRoles: options.roles,
      handler,
    });
  }

  get(path: string, handler: EdgeHandler, options: { requireAuth?: boolean; roles?: string[] } = {}) {
    this.add("GET", path, options, handler);
  }

  post(path: string, handler: EdgeHandler, options: { requireAuth?: boolean; roles?: string[] } = {}) {
    this.add("POST", path, options, handler);
  }

  put(path: string, handler: EdgeHandler, options: { requireAuth?: boolean; roles?: string[] } = {}) {
    this.add("PUT", path, options, handler);
  }

  patch(path: string, handler: EdgeHandler, options: { requireAuth?: boolean; roles?: string[] } = {}) {
    this.add("PATCH", path, options, handler);
  }

  delete(path: string, handler: EdgeHandler, options: { requireAuth?: boolean; roles?: string[] } = {}) {
    this.add("DELETE", path, options, handler);
  }

  async dispatch(req: EdgeRequest): Promise<EdgeResponse> {
    const res = new EdgeResponse();
    const reqSegments = (req.path.replace(/\/+$/, "") || "/").split("/").filter(Boolean);

    for (const route of this.routes) {
      if (route.method !== req.method.toUpperCase()) continue;
      if (route.segments.length !== reqSegments.length) continue;

      const params: Record<string, string> = {};
      let matched = true;

      for (let i = 0; i < route.segments.length; i++) {
        const pattern = route.segments[i];
        const actual = reqSegments[i];
        if (pattern.startsWith(":")) {
          params[pattern.slice(1)] = decodeURIComponent(actual);
        } else if (pattern !== actual) {
          matched = false;
          break;
        }
      }

      if (!matched) continue;

      req.params = params;

      if (route.requireAuth) {
        const authed = await authenticateEdgeRequest(req, res);
        if (!authed) return res;
      }

      if (route.allowedRoles && route.allowedRoles.length > 0) {
        const ok = checkEdgeRoles(req, res, route.allowedRoles);
        if (!ok) return res;
      }

      await route.handler(req, res);
      return res;
    }

    return res.status(404).json({
      success: false,
      message: `API endpoint not found: ${req.method} ${req.path}`,
    });
  }
}
