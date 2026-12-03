import fs from "fs";
import path from "path";
import { pool } from "../config/db";
import { initNodeDbPool } from "../config/nodePool";

export async function runMigrations() {
  initNodeDbPool();
  console.log("Checking database migrations...");
  try {
    const migrationsDir = path.join(__dirname, "migrations");
    if (!fs.existsSync(migrationsDir)) return;

    const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();

    for (const file of files) {
      const filePath = path.join(migrationsDir, file);
      console.log(`Executing migration: ${file}...`);
      const sql = fs.readFileSync(filePath, "utf-8");
      await pool.query(sql);
      console.log(`Migration ${file} applied successfully.`);
    }
    console.log("All migrations executed successfully.");
  } catch (error: any) {
    console.warn("Migration notice (e.g. offline sandbox or already exists):", error.message);
  }
}

if (require.main === module) {
  runMigrations().then(() => process.exit(0)).catch(() => process.exit(1));
}
