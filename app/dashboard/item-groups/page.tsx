import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/dashboard/page-placeholder";

export const metadata: Metadata = {
  title: "Item Groups",
};

export default function ItemGroupsPage() {
  return <PagePlaceholder navKey="itemGroups" />;
}
