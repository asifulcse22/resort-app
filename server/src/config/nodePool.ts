import "dotenv/config";
import { Pool } from "pg";
import { setDefaultPool } from "./db";

let initialized = false;

export function initNodeDbPool() {
  if (initialized) return;

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing. Check server/.env");
  }

  const pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false
    },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });

  pgPool.on("error", (error: Error) => {
    console.error("Unexpected PostgreSQL error:", error.message);
  });

  setDefaultPool(pgPool);
  initialized = true;
}
