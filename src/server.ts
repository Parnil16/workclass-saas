import { createApp } from "./app";
import { env } from "./config/env";
import { ensureBootstrapAdmin } from "./services/auth.service";
import { prisma } from "./prisma/prismaClient";
import { announcementRouter } from "./routes/announcement.routes";

async function main() {
  // Ensure Prisma is reachable and bootstrap admin exists (first-run convenience).
  await prisma.$connect();
  await ensureBootstrapAdmin();

  const app = createApp();

  app.listen(env.PORT, () => {
    console.log(`Server listening on port ${env.PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

