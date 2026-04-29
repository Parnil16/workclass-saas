require("dotenv/config");
const { defineConfig } = require("prisma/config");

if (!process.env.DATABASE_URL) {
  throw new Error("Missing DATABASE_URL. Configure it in your .env or environment variables.");
}

module.exports = defineConfig({
  schema: "./prisma/schema.prisma",
  datasource: {
    provider: "postgresql",
    url: process.env.DATABASE_URL,
  },
  migrations: {
    path: "./prisma/migrations",
  },
});

