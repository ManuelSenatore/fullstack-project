import { config } from "dotenv";
config({ path: ".env.test", override: false });

if (process.env.DB_NAME !== "fullstack_test_db") {
  throw new Error("Invalid test database configuration");
}

console.log("DB_HOST:", process.env.DB_HOST);
console.log("DB_PORT:", process.env.DB_PORT);
console.log("DB_NAME:", process.env.DB_NAME);