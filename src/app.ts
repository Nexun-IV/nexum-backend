import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

import transferRoutes from "./routes/transfers";
import agentRoutes from "./routes/agents";
import userRoutes from "./routes/users";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(morgan("dev"));
app.use(express.json());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: "Too many requests",
  })
);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/transfers", transferRoutes);
app.use("/api/agents", agentRoutes);
app.use("/api/users", userRoutes);

app.use(errorHandler);

export default app;
