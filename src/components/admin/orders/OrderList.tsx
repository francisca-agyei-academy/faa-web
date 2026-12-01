"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/Card";
import { ArrowRight } from "@/components/ui/Icons";
import { useApiQuery } from "@/hooks/useApiQuery";
import { cn, formatDate, formatPrice, fullName } from "@/lib/utils";
import type { OrderKind, OrderRow, OrderStatus, Paginated } from "@/types/admin";
import { OrderStatusBadge, Pagination, QueryBoundary, Select, Table, Td, Th } from "../ui";
import { OrderItemSummary } from "./OrderItem";

const tabs: Array<{ value: OrderStatus | ""; label: string }> = [
  { value: "", label: "All" },
  { value: "SUCCESS", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];

export function OrderList() {
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [kind, setKind] = useState<OrderKind | "">("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams({ page: String(page), pageSize: "20" });
  if (status) params.set("status", status);
  if (kind) params.set("type", kind);
  if (debounced) params.set("search", debounced);
  const { data, loading, error, reload } = useApiQuery<Paginated<OrderRow>>(`/admin/orders?${params}`);

  return (
    <>
      <PageHeader title="Orders" description="Every checkout and its Paystack payment status." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-line bg-surface p-1" role="tablist" aria-label="Order status">
          {tabs.map((tab) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              onClick={() => {
                setStatus(tab.value);
                setPage(1);
              }}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                status === tab.value ? "bg-brand text-white" : "text-muted hover:text-ink",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="w-44">
          <Select
            aria-label="Order type"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as OrderKind | "");
              setPage(1);
            }}
          >
            <option value="">All types</option>
            <option value="module">Modules</option>
            <option value="course">Full courses</option>
            <option value="consultation">Consultations</option>
          </Select>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search by reference or buyer email"
          aria-label="Search orders"
          className="h-10 min-w-64 flex-1 rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
      </div>

      <QueryBoundary loading={loading && !data} error={error} onRetry={reload}>
        {data && (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Reference</Th>
                  <Th>Buyer</Th>
                  <Th>Item</Th>
                  <Th>Amount</Th>
                  <Th>Status</Th>
                  <Th>Date</Th>
                  <Th>
                    <span className="sr-only">Details</span>
                  </Th>
                </tr>
              </thead>
              <tbody className={loading ? "opacity-50" : undefined}>
                {data.items.length === 0 && (
                  <tr>
                    <Td colSpan={7} className="py-10 text-center text-muted">
                      {status || kind || debounced ? "No orders match these filters." : "No orders yet. They appear here once checkout is live."}
                    </Td>
                  </tr>
                )}
                {data.items.map((order) => (
                  // The whole row opens the order; the links inside (reference, buyer, View) work too.
                  <tr
                    key={order.id}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("a")) return;
                      router.push(`/admin/orders/${order.id}`);
                    }}
                    className="cursor-pointer hover:bg-canvas"
                  >
                    <Td>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-mono text-xs text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand"
                      >
                        {order.reference}
                      </Link>
                    </Td>
                    <Td>
                      {order.user ? (
                        <Link href={`/admin/students/${order.user.id}`} className="hover:text-brand">
                          <span className="block">{fullName(order.user)}</span>
                          <span className="block text-xs text-subtle">{order.user.email}</span>
                        </Link>
                      ) : (
                        <span className="text-subtle">Deleted user</span>
                      )}
                    </Td>
                    <Td>
                      <OrderItemSummary
                        kind={order.kind}
                        module={order.module}
                        course={order.course}
                        consultation={order.consultation}
                      />
                    </Td>
                    <Td>{formatPrice(order.amount)}</Td>
                    <Td><OrderStatusBadge status={order.status} /></Td>
                    <Td className="text-muted">{formatDate(order.createdAt)}</Td>
                    <Td>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-medium text-brand hover:underline"
                      >
                        View <ArrowRight className="size-3.5" />
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} />
          </>
        )}
      </QueryBoundary>
    </>
  );
}
