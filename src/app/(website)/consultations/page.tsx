import type { Metadata } from "next";
import { Check } from "@/components/ui/Icons";
import { ConsultationSlots } from "@/components/website/consultations/ConsultationSlots";

export const metadata: Metadata = {
  title: "Book a consultation",
  description:
    "One-to-one video consultations on scholarships, funded Master's and PhD applications, supervisors and studying abroad.",
};

const points = [
  "Personal advice on your scholarship, Master's or PhD plans",
  "Feedback on your CV, statement of purpose or research proposal",
  "Help choosing universities, supervisors and funding to target",
];

export default function ConsultationsPage() {
  return (
    <>
      <section className="relative w-full overflow-hidden bg-brand-strong text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-48 size-[520px] rounded-full bg-accent/20 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <h1 className="max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Book a one-to-one consultation
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            A private video call about your next academic step. Pick a time below, tell us what you&apos;d like to
            discuss, and you&apos;ll get the call link by email.
          </p>
          <ul className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-8">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-2 text-sm text-white/85">
                <Check className="mt-0.5 size-4 shrink-0 text-accent" /> {p}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-semibold text-ink">Available times</h2>
        <div className="mt-2">
          <ConsultationSlots />
        </div>
      </section>
    </>
  );
}
