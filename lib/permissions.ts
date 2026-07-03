import { prisma } from "@/lib/db/client";

/**
 * Canonical permission catalog. Keys are what `Permission.key` rows store
 * and what future authorization checks reference — the DB rows and their
 * `description` text are seeded from `GLOBAL_ROLE_TEMPLATES` below.
 */
export const PERMISSIONS = {
  BRANCH_MANAGE_USERS: "branch.manage_users",
  BRANCH_CONFIGURE_SETTINGS: "branch.configure_settings",
  BRANCH_VIEW_REPORTS: "branch.view_reports",
  SALES_CREATE_ORDERS: "sales.create_orders",
  SALES_VIEW_CUSTOMERS: "sales.view_customers",
  SALES_PROCESS_PAYMENTS: "sales.process_payments",
  INVENTORY_MANAGE_PRODUCTS: "inventory.manage_products",
  INVENTORY_MANAGE_STOCK: "inventory.manage_stock",
  INVENTORY_STOCK_ADJUSTMENTS: "inventory.stock_adjustments",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const PERMISSION_DESCRIPTIONS: Record<PermissionKey, string> = {
  [PERMISSIONS.BRANCH_MANAGE_USERS]: "Manage branch users",
  [PERMISSIONS.BRANCH_CONFIGURE_SETTINGS]: "Configure branch settings",
  [PERMISSIONS.BRANCH_VIEW_REPORTS]: "View branch reports",
  [PERMISSIONS.SALES_CREATE_ORDERS]: "Create orders",
  [PERMISSIONS.SALES_VIEW_CUSTOMERS]: "View customers",
  [PERMISSIONS.SALES_PROCESS_PAYMENTS]: "Process payments",
  [PERMISSIONS.INVENTORY_MANAGE_PRODUCTS]: "Manage products",
  [PERMISSIONS.INVENTORY_MANAGE_STOCK]: "Manage stock",
  [PERMISSIONS.INVENTORY_STOCK_ADJUSTMENTS]: "Perform stock adjustments",
};

/**
 * System-default role templates (organizationId = null) available to every
 * organization out of the box, per CLAUDE.md's Role & Permission System.
 * Organizations can add their own custom roles alongside these later.
 */
export const GLOBAL_ROLE_TEMPLATES: { name: string; permissions: PermissionKey[] }[] = [
  {
    name: "Branch Admin",
    permissions: [
      PERMISSIONS.BRANCH_MANAGE_USERS,
      PERMISSIONS.BRANCH_CONFIGURE_SETTINGS,
      PERMISSIONS.BRANCH_VIEW_REPORTS,
    ],
  },
  {
    name: "Sales",
    permissions: [
      PERMISSIONS.SALES_CREATE_ORDERS,
      PERMISSIONS.SALES_VIEW_CUSTOMERS,
      PERMISSIONS.SALES_PROCESS_PAYMENTS,
    ],
  },
  {
    name: "Inventory Manager",
    permissions: [
      PERMISSIONS.INVENTORY_MANAGE_PRODUCTS,
      PERMISSIONS.INVENTORY_MANAGE_STOCK,
      PERMISSIONS.INVENTORY_STOCK_ADJUSTMENTS,
    ],
  },
];

/** Roles a branch-user-assignment picker can offer for an org: system-default templates plus that org's own custom roles. */
export async function getAvailableRoles(organizationId: string) {
  return prisma.role.findMany({
    where: { OR: [{ organizationId: null }, { organizationId }] },
    orderBy: { name: "asc" },
  });
}
