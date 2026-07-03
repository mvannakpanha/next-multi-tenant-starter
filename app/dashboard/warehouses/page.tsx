import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/dashboard/page-placeholder";

export const metadata: Metadata = {
  title: "Warehouses",
};

export default function WarehousesPage() {
  return <PagePlaceholder navKey="warehouses" />;
}
