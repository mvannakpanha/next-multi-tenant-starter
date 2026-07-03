import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import {
  GLOBAL_ROLE_TEMPLATES,
  PERMISSION_DESCRIPTIONS,
} from "../lib/permissions";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// System-default role templates (organizationId = null) available to every
// organization out of the box — see lib/permissions.ts.
async function seedGlobalRolesAndPermissions() {
  for (const [key, description] of Object.entries(PERMISSION_DESCRIPTIONS)) {
    await prisma.permission.upsert({
      where: { key },
      update: { description },
      create: { key, description },
    });
  }

  for (const template of GLOBAL_ROLE_TEMPLATES) {
    // Composite-unique upserts can't filter on a null organizationId (Postgres
    // treats NULL as distinct from NULL), so look the global template up by
    // name among organizationId-null rows instead.
    const role =
      (await prisma.role.findFirst({
        where: { organizationId: null, name: template.name },
      })) ??
      (await prisma.role.create({
        data: { name: template.name, organizationId: null },
      }));

    const permissions = await prisma.permission.findMany({
      where: { key: { in: template.permissions } },
    });
    await prisma.rolePermission.createMany({
      data: permissions.map((p) => ({ roleId: role.id, permissionId: p.id })),
      skipDuplicates: true,
    });
  }
}

async function main() {
  await seedGlobalRolesAndPermissions();

  const passwordHash = await bcrypt.hash("password12345", 12);
  const user = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: { passwordHash },
    create: { name: "Stephen Mao", email: "admin@example.com", passwordHash },
  });

  // Two organizations: admin of Acme (blue, default), member of Globex —
  // exercises org switching and the admin-only theme picker gating.
  if ((await prisma.organization.count()) === 0) {
    await prisma.organization.create({
      data: {
        name: "SPEEDI",
        members: { create: { userId: user.id, role: "ADMIN" } },
        branches: { create: { name: "SPEEDI Main Branch" } },
      },
    });
    await prisma.organization.create({
      data: {
        name: "Focuz Solution",
        themeColor: "emerald",
        members: { create: { userId: user.id, role: "MEMBER" } },
        branches: { create: { name: "FCZ Main Branch" } },
      },
    });
  }
  console.log("seeded:", user.id, user.email);
}

main().finally(() => prisma.$disconnect());
