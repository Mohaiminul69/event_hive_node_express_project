import express, { type Express, type Request, type Response } from "express";
import { initDB } from "./config/initDB.js";

const app: Express = express();

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World!");
});

try {
  await initDB();
  console.log("Connected to the database");

  app.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`);
  });
} catch (err) {
  console.error("Failed to start server:", err);
  process.exit(1);
}
