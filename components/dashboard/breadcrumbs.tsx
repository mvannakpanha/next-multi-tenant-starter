"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

// Maps URL segments under /dashboard to keys in the "nav" namespace.
const segmentKeys: Record<string, string> = {
  items: "items",
  "item-groups": "itemGroups",
  warehouses: "warehouses",
  "material-requests": "materialRequests",
  "borrow-returns": "borrowReturns",
  "stock-transactions": "stockTransactions",
  reports: "reports",
  organization: "organization",
  settings: "settings",
  profile: "profile",
};

export function DashboardBreadcrumbs() {
  const pathname = usePathname();
  const t = useTranslations("nav");

  const segments = pathname
    .split("/")
    .filter(Boolean)
    .slice(1); // drop the leading "dashboard" segment

  const crumbs = [
    { href: "/dashboard", label: t("dashboard") },
    ...segments.map((segment, index) => ({
      href: `/dashboard/${segments.slice(0, index + 1).join("/")}`,
      label: segmentKeys[segment] ? t(segmentKeys[segment]) : segment,
    })),
  ];

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <Fragment key={crumb.href}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={crumb.href} />}>
                    {crumb.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
