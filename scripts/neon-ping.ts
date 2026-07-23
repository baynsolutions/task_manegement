import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

async function main() {
  const t0 = Date.now();
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 25_000,
    max: 1,
  });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    const users = await prisma.user.count();
    const branches = await prisma.branch.count();
    const tasks = await prisma.task.count();
    console.log(
      JSON.stringify({
        ok: true,
        users,
        branches,
        tasks,
        ms: Date.now() - t0,
      }),
    );
  } catch (e) {
    console.log(
      JSON.stringify({
        ok: false,
        error: e instanceof Error ? e.message : String(e),
        ms: Date.now() - t0,
      }),
    );
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main();
