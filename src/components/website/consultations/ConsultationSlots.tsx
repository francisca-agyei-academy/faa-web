"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Dialog, Textarea } from "@/components/admin/ui";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Calendar, Clock } from "@/components/ui/Icons";
import { PageSpinner } from "@/components/ui/Spinner";
import { useApiQuery } from "@/hooks/useApiQuery";
import { useAuth } from "@/hooks/useAuth";
import { api, ApiError } from "@/lib/api";
import { formatDay, formatTimeRange, formatWhen, groupByDay, viewerTimeZone } from "@/lib/consultations";
import { formatPrice } from "@/lib/utils";
import type { BookResponse, ConsultationSlot } from "@/types/consultation";

const priceLabel = (pesewas: number) => (pesewas === 0 ? "Free" : formatPrice(pesewas));

/** Open consultation times, by day, each bookable in a couple of clicks. */
export function ConsultationSlots() {
  const { data, loading, error, reload } = useApiQuery<{ slots: ConsultationSlot[] }>("/consultations/slots", {
    // Public page; a logged-in student also sees a time they're part-way through paying for.
    auth: "optional",
  });
  const [booking, setBooking] = useState<ConsultationSlot | null>(null);

  if (loading) return <PageSpinner label="Loading available times…" />;
  if (error) {
    return (
      <Alert tone="error" className="flex items-center justify-between gap-4">
        Couldn&apos;t load consultation times.
        <button type="button" onClick={reload} className="font-medium underline">
          Try again
        </button>
      </Alert>
    );
  }

  const slots = data?.slots ?? [];
  if (!slots.length) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
        <Calendar className="mx-auto size-8 text-subtle" />
        <p className="mt-4 font-display text-lg font-semibold text-ink">No times are open right now</p>
        <p className="mt-1 text-sm text-muted">New consultation times are added regularly. Please check back soon.</p>
      </div>
    );
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted">Times are shown in your time zone ({viewerTimeZone()}).</p>
      <div className="flex flex-col gap-10">
        {groupByDay(slots, (s) => s.startsAt).map((day) => (
          <section key={day[0]!.id}>
            <h3 className="font-display text-lg font-semibold text-ink">{formatDay(day[0]!.startsAt)}</h3>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {day.map((slot) => (
                <li
                  key={slot.id}
                  className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <p className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
                    <Clock className="size-5 text-accent" />
                    {formatTimeRange(slot.startsAt, slot.durationMinutes)}
                  </p>
                  <p className="mt-2 text-sm font-medium text-ink">{slot.title}</p>
                  <p className="mt-1 text-sm text-muted">
                    {slot.durationMinutes} minutes · Video call · {priceLabel(slot.price)}
                  </p>
                  <Button className="mt-5" onClick={() => setBooking(slot)}>
                    Book this time
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Dialog open={booking !== null} onClose={() => setBooking(null)} title="Book a consultation">
        {booking && (
          <BookingForm
            slot={booking}
            onTaken={() => {
              setBooking(null);
              reload();
            }}
          />
        )}
      </Dialog>
    </>
  );
}

function BookingForm({ slot, onTaken }: { slot: ConsultationSlot; onTaken: () => void }) {
  const { status, user } = useAuth();
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();

  const summary = (
    <div className="rounded-xl bg-canvas px-4 py-3 text-sm">
      <p className="font-semibold text-ink">{slot.title}</p>
      <p className="mt-1 text-muted">{formatWhen(slot.startsAt, slot.durationMinutes)}</p>
      <p className="mt-1 text-muted">
        {slot.durationMinutes} minutes · Video call · <span className="font-medium text-ink">{priceLabel(slot.price)}</span>
      </p>
    </div>
  );

  if (status === "loading") return <PageSpinner />;

  if (!user) {
    return (
      <div className="flex flex-col gap-5">
        {summary}
        <p className="text-sm text-muted">Log in or create a free account to book this time.</p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/login?next=${encodeURIComponent("/consultations")}`}>Log in to book</ButtonLink>
          <ButtonLink href="/register" variant="secondary">
            Create an account
          </ButtonLink>
        </div>
      </div>
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldError(undefined);
    try {
      const res = await api<BookResponse>("/consultations/book", { method: "POST", body: { slotId: slot.id, topic } });
      if (res.status === "PAYMENT_REQUIRED") {
        // Paystack's page; it comes back to /checkout/callback, which confirms the booking.
        window.location.href = res.authorizationUrl;
        return;
      }
      toast.success("Your consultation is booked. Check your email for the details.");
      router.push("/my-consultations");
    } catch (err) {
      setSubmitting(false);
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_FAILED") {
          setFieldError(err.fieldErrors.topic);
          return;
        }
        if (err.code === "CONFLICT" || err.code === "TOO_LATE" || err.code === "NOT_FOUND") {
          toast.error(err.message);
          onTaken();
          return;
        }
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      {summary}
      <Textarea
        label="What would you like to discuss? (optional)"
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        rows={5}
        maxLength={2000}
        placeholder="e.g. I'm applying for funded PhDs in the UK and would like feedback on my research proposal and supervisor emails."
        hint="Sharing your goals or documents you'd like reviewed helps us prepare, so you get more from the call."
        error={fieldError}
      />
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-subtle">
          {slot.price > 0
            ? "You'll pay securely with Paystack. The time is held for you for 30 minutes while you pay."
            : "Free. The time is booked straight away."}
        </p>
        <Button type="submit" loading={submitting} className="shrink-0">
          {slot.price > 0 ? `Continue to payment · ${formatPrice(slot.price)}` : "Book for free"}
        </Button>
      </div>
    </form>
  );
}
