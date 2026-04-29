import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";

import { authRouter } from "./routes/auth.routes";
import { teamRouter } from "./routes/team.routes";
import { taskRouter } from "./routes/task.routes";
import { submissionRouter } from "./routes/submission.routes";
import { announcementRouter } from "./routes/announcement.routes";
import { paymentRouter } from "./routes/payment.routes";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  if (env.NODE_ENV !== "test") app.use(morgan("dev"));

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/auth", authRouter);
  app.use("/teams", teamRouter);
  app.use("/tasks", taskRouter);
  app.use("/submissions", submissionRouter);
  app.use("/announcements", announcementRouter);
  app.use("/payments", paymentRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: { message: "Not found" } });
  });

  app.use(errorHandler);

  return app;
}

