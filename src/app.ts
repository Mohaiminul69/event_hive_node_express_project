import express, { type Express, type Request, type Response } from "express";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware.js";

const app: Express = express();

app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  res.send("EventHive API is running");
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
