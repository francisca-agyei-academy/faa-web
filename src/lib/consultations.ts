// Consultation times are stored in UTC and shown in the viewer's own time zone.

/** e.g. "Tuesday 9 December" */
export const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** e.g. "14:00 – 15:00" */
export function formatTimeRange(iso: string, minutes: number) {
  const start = new Date(iso);
  const end = new Date(start.getTime() + minutes * 60_000);
  const t = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${t(start)} – ${t(end)}`;
}

/** e.g. "Tue 9 Dec 2026, 14:00 – 15:00" */
export const formatWhen = (iso: string, minutes: number) =>
  `${new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, ${formatTimeRange(iso, minutes)}`;

/** The viewer's time zone, e.g. "Africa/Accra", for "times are in your time zone" notes. */
export const viewerTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "your local time";
  }
};

/** Groups items by their local calendar day, in order. */
export function groupByDay<T>(items: T[], startsAt: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const d = new Date(startsAt(item));
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.values()];
}

export const endsAt = (iso: string, minutes: number) => new Date(new Date(iso).getTime() + minutes * 60_000);
