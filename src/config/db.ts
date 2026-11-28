import "dotenv/config";
import { Pool } from "pg";

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Neon closes idle connections; without this listener that would crash the app
pool.on("error", (err) => {
  console.error("Unexpected database error:", err);
});
