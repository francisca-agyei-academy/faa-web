"use client";

import { QueryBoundary } from "@/components/admin/ui";
import { Alert } from "@/components/ui/Alert";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, PageHeader } from "@/components/ui/Card";
import { ArrowRight, Calendar, Clock } from "@/components/ui/Icons";
import { useApiQuery } from "@/hooks/useApiQuery";
import { useNow } from "@/hooks/useNow";
import { endsAt, formatWhen, viewerTimeZone } from "@/lib/consultations";
import { cn } from "@/lib/utils";
import type { MyBooking } from "@/types/consultation";

/** The student's consultations: upcoming calls (with the join link) first, then past and cancelled ones. */
export function MyConsultations() {
  const { data, loading, error, reload } = useApiQuery<{ bookings: MyBooking[] }>("/me/consultations");
  const now = useNow();
  const bookings = (data?.bookings ?? []).filter((b) => b.slot);
  const isUpcoming = (b: MyBooking) =>
    b.status !== "CANCELLED" && endsAt(b.slot!.startsAt, b.slot!.durationMinutes).getTime() > now;
  const upcoming = bookings
    .filter(isUpcoming)
    .sort((a, b) => new Date(a.slot!.startsAt).getTime() - new Date(b.slot!.startsAt).getTime());
  const past = bookings.filter((b) => !isUpcoming(b));

  return (
    <>
      <PageHeader
        title="Consultations"
        description={`One-to-one video calls. Times are in your time zone (${viewerTimeZone()}).`}
        action={<ButtonLink href="/consultations">Book a consultation</ButtonLink>}
      />
      <QueryBoundary loading={loading} error={error} onRetry={reload}>
        {bookings.length === 0 ? (
          <EmptyState title="No consultations yet">
            Book a one-to-one call for personal advice on your applications. It appears here once booked.
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-10">
            <section>
              <h2 className="font-display text-lg font-semibold text-ink">Upcoming</h2>
              {upcoming.length === 0 ? (
                <p className="mt-3 text-sm text-muted">Nothing booked. Pick a time whenever you&apos;re ready.</p>
              ) : (
                <ul className="mt-4 flex flex-col gap-4">
                  {upcoming.map((b) => (
                    <BookingCard key={b.id} booking={b} now={now} />
                  ))}
                </ul>
              )}
            </section>
            {past.length > 0 && (
              <section>
                <h2 className="font-display text-lg font-semibold text-ink">Past and cancelled</h2>
                <ul className="mt-4 flex flex-col gap-3">
                  {past.map((b) => (
                    <BookingCard key={b.id} booking={b} now={now} compact />
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </QueryBoundary>
    </>
  );
}

function BookingCard({ booking, now, compact = false }: { booking: MyBooking; now: number; compact?: boolean }) {
  const slot = booking.slot!;
  const startsSoon = new Date(slot.startsAt).getTime() - now < 15 * 60_000;
  return (
    <li
      className={cn(
        "rounded-2xl border border-line bg-surface shadow-sm",
        compact ? "px-5 py-4" : "p-5 sm:p-6",
        booking.status === "CANCELLED" && "opacity-75",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <Calendar className="size-4 text-accent" /> {formatWhen(slot.startsAt, slot.durationMinutes)}
          </p>
          <p className="mt-1 text-sm text-muted">
            {slot.title} · {slot.durationMinutes} minutes
          </p>
          {!compact && booking.topic && <p className="mt-3 text-sm text-ink/90">“{booking.topic}”</p>}
        </div>
        {booking.status === "CANCELLED" && (
          <span className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-medium text-muted">Cancelled</span>
        )}
        {booking.status === "CONFIRMED" && !compact && (
          <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success">Confirmed</span>
        )}
      </div>

      {!compact && booking.status === "CONFIRMED" && (
        <div className="mt-5 border-t border-line pt-4">
          {slot.meetingUrl ? (
            <a
              href={slot.meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-medium",
                startsSoon ? "bg-brand text-white hover:bg-brand-strong" : "border border-line text-ink hover:bg-canvas",
              )}
            >
              Join the call <ArrowRight className="size-4" />
            </a>
          ) : (
            <p className="flex items-center gap-2 text-sm text-muted">
              <Clock className="size-4" /> The call link will appear here (and in your email) before the consultation.
            </p>
          )}
        </div>
      )}
      {booking.status === "NEEDS_ATTENTION" && (
        <Alert tone="warning" className="mt-4">
          Your payment came through just after this time was taken by someone else. We&apos;ll contact you to arrange a
          new time or a refund.
        </Alert>
      )}
    </li>
  );
}
