"use client";

import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowRightLeft,
  ArrowUpDown,
  Building2,
  ChartColumn,
  ClipboardList,
  Layers,
  LayoutGrid,
  Package,
  Settings,
  Warehouse,
} from "lucide-react";
import { BranchSwitcher } from "@/components/dashboard/branch-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { APP_NAME } from "@/lib/config";

const navGroups = [
  {
    key: null,
    items: [{ key: "dashboard", href: "/dashboard", icon: LayoutGrid }],
  },
  {
    key: "inventory",
    items: [
      { key: "items", href: "/dashboard/items", icon: Package },
      { key: "itemGroups", href: "/dashboard/item-groups", icon: Layers },
    ],
  },
  {
    key: "warehouses",
    items: [
      { key: "warehouses", href: "/dashboard/warehouses", icon: Warehouse },
    ],
  },
  {
    key: "operations",
    items: [
      {
        key: "materialRequests",
        href: "/dashboard/material-requests",
        icon: ClipboardList,
      },
      {
        key: "borrowReturns",
        href: "/dashboard/borrow-returns",
        icon: ArrowRightLeft,
      },
      {
        key: "stockTransactions",
        href: "/dashboard/stock-transactions",
        icon: ArrowUpDown,
      },
    ],
  },
  {
    key: "analytics",
    items: [{ key: "reports", href: "/dashboard/reports", icon: ChartColumn }],
  },
  {
    key: "admin",
    items: [
      {
        key: "organization",
        href: "/dashboard/organization",
        icon: Building2,
      },
      { key: "settings", href: "/dashboard/settings", icon: Settings },
    ],
  },
] as const;

type BranchOption = { id: string; name: string };

export function AppSidebar({
  organizationName,
  branches,
  activeBranchId,
}: {
  // null = no active organization resolved yet (onboarding gate is
  // showing) — falls back to APP_NAME in the header, and the branch
  // switcher renders nothing rather than a misleading "no branch access"
  // row.
  organizationName: string | null;
  branches: BranchOption[] | null;
  activeBranchId: string | null;
}) {
  const pathname = usePathname();
  const t = useTranslations("nav");

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/dashboard" />}>
              <div className="flex w-8 h-8 shrink-0 items-center justify-center rounded-sm bg-primary group-data-[collapsible=icon]:w-8">
                <Image
                  src="/icon.svg"
                  alt=""
                  width={18}
                  height={18}
                  className="size-4.5"
                />
              </div>
              <span className="truncate text-base font-bold tracking-wide text-primary">
                {organizationName ?? APP_NAME}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <BranchSwitcher branches={branches} activeBranchId={activeBranchId} />
      </SidebarHeader>
      <SidebarContent>
        {navGroups.map((group, index) => (
          <Fragment key={group.key ?? "main"}>
            {index > 0 && (
              <SidebarSeparator className="hidden group-data-[collapsible=icon]:block" />
            )}
          <SidebarGroup>
            {group.key && (
              <SidebarGroupLabel>{t(group.key)}</SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      tooltip={t(item.key)}
                      isActive={
                        item.href === "/dashboard"
                          ? pathname === item.href
                          : pathname.startsWith(item.href)
                      }
                      render={<Link href={item.href} />}
                    >
                      <item.icon />
                      <span>{t(item.key)}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          </Fragment>
        ))}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
