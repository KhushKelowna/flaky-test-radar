import "dotenv/config";
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL is not set. See .env.example.");

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.integration.test.ts"],
    environment: "node",
    globalSetup: ["./src/test/integration-setup.ts"],
    // The route reads DATABASE_URL, so point it at the disposable test database.
    env: { DATABASE_URL: testDatabaseUrl },
    fileParallelism: false,
  },
});
