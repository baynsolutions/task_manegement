import { prisma } from "@/lib/prisma";
import type { RoleName } from "@/lib/domain";

export type BranchOverviewUser = {
  id: string;
  name: string;
  email: string;
  role: RoleName;
  isActive: boolean;
};

export type BranchOverview = {
  id: string;
  name: string;
  location: string;
  taskCount: number;
  users: BranchOverviewUser[];
};

/** All branches with their people and task counts, for Super Admin management. */
export async function getBranchesOverview(): Promise<BranchOverview[]> {
  const branches = await prisma.branch.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { tasks: true } },
      users: {
        orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
        },
      },
    },
  });

  return branches.map((b) => ({
    id: b.id,
    name: b.name,
    location: b.location,
    taskCount: b._count.tasks,
    users: b.users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role as RoleName,
      isActive: u.isActive,
    })),
  }));
}

/** Lightweight branch list for select inputs. */
export async function getBranchOptions() {
  return prisma.branch.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, location: true },
  });
}
