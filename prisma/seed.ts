import "dotenv/config";
import { hash } from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await hash("password123", 10);

  const downtown = await prisma.branch.upsert({
    where: { id: "seed_branch_downtown" },
    update: {},
    create: {
      id: "seed_branch_downtown",
      name: "Downtown Press",
      location: "100 Main St",
    },
  });

  const westside = await prisma.branch.upsert({
    where: { id: "seed_branch_westside" },
    update: {},
    create: {
      id: "seed_branch_westside",
      name: "Westside Press",
      location: "42 Industrial Ave",
    },
  });

  await prisma.user.upsert({
    where: { email: "super@printpress.local" },
    update: { passwordHash, isActive: true },
    create: {
      name: "Global Super Admin",
      email: "super@printpress.local",
      passwordHash,
      role: "SUPER_ADMIN",
      branchId: null,
    },
  });

  await prisma.user.upsert({
    where: { email: "admin.downtown@printpress.local" },
    update: { passwordHash, branchId: downtown.id, isActive: true },
    create: {
      name: "Downtown Branch Admin",
      email: "admin.downtown@printpress.local",
      passwordHash,
      role: "ADMIN",
      branchId: downtown.id,
    },
  });

  await prisma.user.upsert({
    where: { email: "admin.westside@printpress.local" },
    update: { passwordHash, branchId: westside.id, isActive: true },
    create: {
      name: "Westside Branch Admin",
      email: "admin.westside@printpress.local",
      passwordHash,
      role: "ADMIN",
      branchId: westside.id,
    },
  });

  await prisma.user.upsert({
    where: { email: "operator.downtown@printpress.local" },
    update: { passwordHash, branchId: downtown.id, isActive: true },
    create: {
      name: "Downtown Operator",
      email: "operator.downtown@printpress.local",
      passwordHash,
      role: "EMPLOYEE",
      branchId: downtown.id,
    },
  });

  await prisma.user.upsert({
    where: { email: "designer.westside@printpress.local" },
    update: { passwordHash, branchId: westside.id, isActive: true },
    create: {
      name: "Westside Designer",
      email: "designer.westside@printpress.local",
      passwordHash,
      role: "EMPLOYEE",
      branchId: westside.id,
    },
  });

  await prisma.appSettings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  console.log("Seed complete.");
  console.log("Demo password for all users: password123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
