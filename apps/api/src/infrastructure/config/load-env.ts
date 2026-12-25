import { config } from "dotenv";
import { resolve } from "path";
import { loadEnv } from "./env";

config({ path: resolve(process.cwd(), "../../.env") });
config({ path: resolve(process.cwd(), ".env") });

export const env = loadEnv();
