import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/dashboard/page-placeholder";

export const metadata: Metadata = {
  title: "Items",
};

export default function ItemsPage() {
  return <PagePlaceholder navKey="items" />;
}
