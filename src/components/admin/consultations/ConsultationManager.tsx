"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useApiQuery } from "@/hooks/useApiQuery";
import { api, ApiError } from "@/lib/api";
import { formatDay, formatTimeRange, groupByDay, viewerTimeZone } from "@/lib/consultations";
import { cn, formatPrice } from "@/lib/utils";
import type { AdminBooking, AdminSlot, BookingStatus } from "@/types/consultation";
import { Badge, ConfirmDialog, Dialog, inputToPesewas, pesewasToInput, QueryBoundary, Select, Switch } from "../ui";

const DURATIONS = [15, 30, 45, 60, 90, 120];

const bookingBadge: Record<BookingStatus, { tone: "success" | "warning" | "neutral" | "danger"; label: string }> = {
  CONFIRMED: { tone: "success", label: "Booked" },
  NEEDS_ATTENTION: { tone: "danger", label: "Needs attention" },
  CANCELLED: { tone: "neutral", label: "Cancelled" },
  PENDING: { tone: "warning", label: "Paying" },
};

/** Admin: consultation times and their bookings. */
export function ConsultationManager() {
  const [scope, setScope] = useState<"upcoming" | "past">("upcoming");
  const { data, loading, error, reload } = useApiQuery<{ slots: AdminSlot[] }>(`/admin/consultations/slots?scope=${scope}`);
  const [editing, setEditing] = useState<AdminSlot | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminSlot | null>(null);
  const [cancelling, setCancelling] = useState<AdminBooking | null>(null);
  const [reopen, setReopen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const slots = data?.slots ?? [];
  const attention = slots.flatMap((s) => s.bookings).filter((b) => b.status === "NEEDS_ATTENTION").length;

  async function run(action: () => Promise<unknown>, done: string, close: () => void) {
    setBusy(true);
    setDialogError(null);
    try {
      await action();
      toast.success(done);
      close();
      reload();
    } catch (err) {
      setDialogError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Consultations"
        description={`Times students can book for a one-to-one video call. Shown in your time zone (${viewerTimeZone()}).`}
        action={<Button onClick={() => setEditing("new")}>Add time slot</Button>}
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border border-line bg-surface p-0.5 text-sm" role="tablist">
          {(["upcoming", "past"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={scope === t}
              onClick={() => setScope(t)}
              className={cn(
                "rounded-md px-4 py-1.5 font-medium capitalize",
                scope === t ? "bg-brand text-white" : "text-muted hover:text-ink",
              )}
            >
              {t}
            </button>
          ))}
        </div>
        {attention > 0 && (
          <Badge tone="danger">
            {attention} booking{attention === 1 ? "" : "s"} need{attention === 1 ? "s" : ""} attention
          </Badge>
        )}
      </div>

      <QueryBoundary loading={loading} error={error} onRetry={reload}>
        {slots.length === 0 ? (
          <Card className="py-12 text-center text-sm text-muted">
            {scope === "upcoming" ? "No upcoming time slots. Add one so students can book." : "No past time slots."}
          </Card>
        ) : (
          <div className="flex flex-col gap-8">
            {groupByDay(slots, (s) => s.startsAt).map((day) => (
              <section key={day[0]!.id}>
                <h2 className="mb-3 font-display text-base font-semibold text-ink">{formatDay(day[0]!.startsAt)}</h2>
                <Card className="divide-y divide-line p-0">
                  {day.map((slot) => (
                    <SlotRow
                      key={slot.id}
                      slot={slot}
                      onEdit={() => setEditing(slot)}
                      onDelete={() => setDeleting(slot)}
                      onCancel={(b) => {
                        setReopen(true);
                        setCancelling(b);
                      }}
                    />
                  ))}
                </Card>
              </section>
            ))}
          </div>
        )}
      </QueryBoundary>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Add time slot" : "Edit time slot"} wide>
        {editing !== null && (
          <SlotForm
            slot={editing === "new" ? null : editing}
            onDone={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete time slot?"
        message="Students will no longer see this time. A slot someone has booked can't be deleted; unpublish it instead."
        confirmLabel="Delete slot"
        danger
        busy={busy}
        error={dialogError}
        onConfirm={() =>
          run(() => api(`/admin/consultations/slots/${deleting!.id}`, { method: "DELETE" }), "Time slot deleted.", () => setDeleting(null))
        }
        onClose={() => {
          setDeleting(null);
          setDialogError(null);
        }}
      />

      <ConfirmDialog
        open={cancelling !== null}
        title="Cancel this booking?"
        message={
          <div className="flex flex-col gap-4">
            <p>
              <strong className="text-ink">
                {cancelling?.user ? `${cancelling.user.firstName} ${cancelling.user.lastName}` : "The student"}
              </strong>{" "}
              will get an email saying the consultation is cancelled.
              {cancelling?.order?.status === "SUCCESS" && cancelling.order.amount > 0 && (
                <> They paid {formatPrice(cancelling.order.amount)}: refund them in your Paystack dashboard (reference {cancelling.order.reference}).</>
              )}
            </p>
            {cancelling?.status === "CONFIRMED" && (
              <Switch
                label="Offer this time to other students again"
                description="Turn off to keep the time closed."
                checked={reopen}
                onChange={setReopen}
              />
            )}
          </div>
        }
        confirmLabel="Cancel booking"
        danger
        busy={busy}
        error={dialogError}
        onConfirm={() =>
          run(
            () => api(`/admin/consultations/bookings/${cancelling!.id}/cancel`, { method: "POST", body: { reopen } }),
            "Booking cancelled. The student has been emailed.",
            () => setCancelling(null),
          )
        }
        onClose={() => {
          setCancelling(null);
          setDialogError(null);
        }}
      />
    </>
  );
}

function SlotRow({
  slot,
  onEdit,
  onDelete,
  onCancel,
}: {
  slot: AdminSlot;
  onEdit: () => void;
  onDelete: () => void;
  onCancel: (booking: AdminBooking) => void;
}) {
  const status = slot.bookedAt
    ? { tone: "success" as const, label: "Booked" }
    : slot.isHeld
      ? { tone: "warning" as const, label: "Being paid for" }
      : !slot.isPublished
        ? { tone: "neutral" as const, label: "Hidden" }
        : { tone: "brand" as const, label: "Open" };
  return (
    <div className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="w-32 shrink-0 font-display font-semibold text-ink">{formatTimeRange(slot.startsAt, slot.durationMinutes)}</p>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-ink">{slot.title}</p>
          <p className="text-xs text-subtle">
            {slot.durationMinutes} min · {slot.price === 0 ? "Free" : formatPrice(slot.price)} ·{" "}
            {slot.meetingUrl ? "Call link set" : <span className="text-warning">No call link yet</span>}
          </p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
        <div className="flex items-center gap-1">
          <Button variant="secondary" size="sm" onClick={onEdit}>
            Edit
          </Button>
          {slot.bookings.length === 0 && !slot.isHeld && (
            <Button variant="ghost-danger" size="sm" onClick={onDelete}>
              Delete
            </Button>
          )}
        </div>
      </div>
      {slot.bookings.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2 sm:ml-36">
          {slot.bookings.map((b) => (
            <li key={b.id} className="rounded-xl bg-canvas px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-ink">
                  {b.user ? `${b.user.firstName} ${b.user.lastName}` : "Deleted account"}
                  {b.user && (
                    <span className="font-normal text-muted">
                      {" "}
                      · <a href={`mailto:${b.user.email}`} className="hover:underline">{b.user.email}</a>
                      {b.user.phone && <> · {b.user.phone}</>}
                    </span>
                  )}
                </p>
                <div className="flex items-center gap-2">
                  <Badge tone={bookingBadge[b.status].tone}>{bookingBadge[b.status].label}</Badge>
                  {(b.status === "CONFIRMED" || b.status === "NEEDS_ATTENTION") && (
                    <Button variant="ghost-danger" size="sm" onClick={() => onCancel(b)}>
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
              {b.topic ? (
                <p className="mt-1.5 text-ink/90">“{b.topic}”</p>
              ) : (
                <p className="mt-1.5 text-subtle italic">No topic given</p>
              )}
              {b.order && (
                <p className="mt-1.5 text-xs text-subtle">
                  {b.order.amount > 0 ? formatPrice(b.order.amount) : "Free"} · {b.order.reference}
                </p>
              )}
              {b.status === "NEEDS_ATTENTION" && (
                <p className="mt-2 text-xs font-medium text-danger">
                  Paid after the time was taken by someone else. Arrange another time with them, or refund in Paystack,
                  then cancel this booking.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Local date and time inputs <-> the UTC instant the API stores. */
const toLocalInputs = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
};

function SlotForm({ slot, onDone }: { slot: AdminSlot | null; onDone: () => void }) {
  const initial = slot ? toLocalInputs(slot.startsAt) : { date: "", time: "10:00" };
  const [title, setTitle] = useState(slot?.title ?? "Consultation");
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [duration, setDuration] = useState(slot?.durationMinutes ?? 60);
  const [price, setPrice] = useState(pesewasToInput(slot?.price ?? null));
  const [meetingUrl, setMeetingUrl] = useState(slot?.meetingUrl ?? "");
  const [isPublished, setIsPublished] = useState(slot?.isPublished ?? true);
  const [repeatWeeks, setRepeatWeeks] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  // Time, length and price are fixed once someone has booked or is paying.
  const locked = Boolean(slot && (slot.bookedAt || slot.isHeld));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!date) next.date = "Pick a date.";
    if (!time) next.time = "Pick a start time.";
    const pesewas = inputToPesewas(price || "0");
    if (pesewas === "invalid" || pesewas === null) next.price = "Enter an amount like 150 or 150.50, or 0 for free.";
    const startsAt = date && time ? new Date(`${date}T${time}`) : null;
    if (startsAt && !slot && startsAt.getTime() <= Date.now()) next.date = "Pick a time in the future.";
    setErrors(next);
    if (Object.keys(next).length || !startsAt || typeof pesewas !== "number") return;

    setSaving(true);
    setError(null);
    const body = {
      title,
      meetingUrl,
      isPublished,
      ...(locked ? {} : { startsAt: startsAt.toISOString(), durationMinutes: duration, price: pesewas }),
    };
    try {
      if (slot) await api(`/admin/consultations/slots/${slot.id}`, { method: "PATCH", body });
      else await api("/admin/consultations/slots", { method: "POST", body: { ...body, repeatWeeks } });
      toast.success(slot ? "Time slot saved." : repeatWeeks ? `${repeatWeeks + 1} time slots added.` : "Time slot added.");
      onDone();
    } catch (err) {
      setSaving(false);
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        setError(err.code === "VALIDATION_FAILED" ? "Please fix the highlighted fields." : err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <Input
        label="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={errors.title}
        hint="Shown to students, e.g. “PhD application review” or “Scholarship strategy call”."
      />
      {locked && (
        <p className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning">
          A student has booked (or is paying for) this time, so its date, length and price can&apos;t change. Cancel the
          booking first to change them.
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-3">
        <Input label="Date" type="date" value={date} disabled={locked} onChange={(e) => setDate(e.target.value)} error={errors.date ?? errors.startsAt} />
        <Input label="Start time" type="time" value={time} disabled={locked} onChange={(e) => setTime(e.target.value)} error={errors.time} />
        <Select label="Length" value={String(duration)} disabled={locked} onChange={(e) => setDuration(Number(e.target.value))}>
          {DURATIONS.map((d) => (
            <option key={d} value={d}>
              {d} minutes
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label="Price (GH₵)"
          inputMode="decimal"
          value={price}
          disabled={locked}
          placeholder="0 for free"
          onChange={(e) => setPrice(e.target.value)}
          error={errors.price}
        />
        {!slot && (
          <Select label="Repeat weekly" value={String(repeatWeeks)} onChange={(e) => setRepeatWeeks(Number(e.target.value))}>
            <option value="0">Just this once</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                Also the next {n} week{n === 1 ? "" : "s"}
              </option>
            ))}
          </Select>
        )}
      </div>
      <Input
        label="Video call link (optional)"
        placeholder="https://meet.google.com/…"
        value={meetingUrl}
        onChange={(e) => setMeetingUrl(e.target.value)}
        error={errors.meetingUrl}
        hint="Google Meet, Zoom or Teams. Only the student who books sees it. You can add it later."
      />
      <Switch label="Published" description="Show this time to students on the Consultations page." checked={isPublished} onChange={setIsPublished} />
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-line pt-5">
        <Button type="submit" loading={saving}>
          {slot ? "Save" : repeatWeeks ? `Add ${repeatWeeks + 1} slots` : "Add slot"}
        </Button>
      </div>
    </form>
  );
}
