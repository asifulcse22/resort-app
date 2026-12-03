import "dotenv/config";
import { initNodeDbPool } from "./config/nodePool";

initNodeDbPool();

import app from "./app";
import { runMigrations } from "./database/migrate";

const PORT = Number(process.env.PORT) || 5000;
const HOST = "0.0.0.0";

// Execute database schema migrations safely on startup
runMigrations().catch((err) => {
  console.warn("Migration notice:", err.message);
});

app.listen(PORT, HOST, () => {
  console.log(`Resort360 API running at http://${HOST}:${PORT}`);
});
