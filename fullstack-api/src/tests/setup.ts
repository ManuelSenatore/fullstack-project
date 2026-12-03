import { config } from "dotenv";
config({ path: ".env.test", override: true });

if (process.env.DB_NAME !== "fullstack_test_db") {
  throw new Error("Invalid test database configuration");
}
