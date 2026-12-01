import { formatWhen } from "@/lib/consultations";
import type { OrderKind } from "@/types/admin";
import { Badge } from "../ui";

const kinds: Record<OrderKind, { label: string; tone: "brand" | "accent" | "warning" }> = {
  module: { label: "Module", tone: "brand" },
  course: { label: "Full course", tone: "accent" },
  consultation: { label: "Consultation", tone: "warning" },
};

export function OrderKindBadge({ kind }: { kind: OrderKind }) {
  return <Badge tone={kinds[kind].tone}>{kinds[kind].label}</Badge>;
}

/** One line saying what an order paid for: the module, the course, or the consultation and its time. */
export function OrderItemSummary({
  kind,
  module,
  course,
  consultation,
}: {
  kind: OrderKind;
  module: { title: string } | null;
  course: { title: string } | null;
  consultation: { slot: { title: string; startsAt: string; durationMinutes: number } | null } | null;
}) {
  const title =
    kind === "module"
      ? (module?.title ?? "Deleted module")
      : kind === "course"
        ? (course?.title ?? "Deleted course")
        : (consultation?.slot?.title ?? "Booking not completed");
  return (
    <div className="min-w-0">
      <OrderKindBadge kind={kind} />
      <span className="mt-1 block max-w-64 truncate text-sm text-ink" title={title}>
        {title}
      </span>
      {kind === "consultation" && consultation?.slot && (
        <span className="block text-xs text-subtle">
          {formatWhen(consultation.slot.startsAt, consultation.slot.durationMinutes)}
        </span>
      )}
    </div>
  );
}
