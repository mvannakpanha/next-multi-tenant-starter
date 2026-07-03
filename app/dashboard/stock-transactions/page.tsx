import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/dashboard/page-placeholder";

export const metadata: Metadata = {
  title: "Stock Transactions",
};

export default function StockTransactionsPage() {
  return <PagePlaceholder navKey="stockTransactions" />;
}
