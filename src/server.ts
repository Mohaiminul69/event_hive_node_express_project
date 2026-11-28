import app from "./app.js";
import { initDB } from "./config/initDB.js";

const port = process.env.PORT || 5000;

try {
  await initDB();
  console.log("Connected to the database");

  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
} catch (err) {
  console.error("Failed to start server:", err);
  process.exit(1);
}

export default app;
