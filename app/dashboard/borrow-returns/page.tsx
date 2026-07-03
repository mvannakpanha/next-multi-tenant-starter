import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/dashboard/page-placeholder";

export const metadata: Metadata = {
  title: "Borrow & Returns",
};

export default function BorrowReturnsPage() {
  return <PagePlaceholder navKey="borrowReturns" />;
}
