import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/dashboard/page-placeholder";

export const metadata: Metadata = {
  title: "Material Requests",
};

export default function MaterialRequestsPage() {
  return <PagePlaceholder navKey="materialRequests" />;
}
