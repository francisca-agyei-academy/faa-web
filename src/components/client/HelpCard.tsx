import { Chat, Mail, Phone } from "@/components/ui/Icons";
import { support } from "@/lib/site";

const link =
  "flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-ink transition-colors hover:bg-surface hover:text-brand";

/** "Need help?" in the student sidebar: email, phone and WhatsApp, whichever are set in site.ts. */
export function HelpCard() {
  const { email, phone, whatsapp, hours } = support;
  if (!email && !phone && !whatsapp) return null;
  return (
    <div className="mx-3 mb-3 rounded-xl bg-canvas p-3">
      <p className="px-2 text-sm font-semibold text-ink">Need help?</p>
      <p className="mt-0.5 px-2 text-xs text-muted">Questions about a course, payment or your account? Get in touch.</p>
      <ul className="mt-2 flex flex-col">
        {email && (
          <li>
            <a href={`mailto:${email}`} className={link}>
              <Mail className="size-4 shrink-0 text-accent" />
              <span className="truncate">{email}</span>
            </a>
          </li>
        )}
        {phone && (
          <li>
            <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={link}>
              <Phone className="size-4 shrink-0 text-accent" />
              {phone}
            </a>
          </li>
        )}
        {whatsapp && (
          <li>
            <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className={link}>
              <Chat className="size-4 shrink-0 text-accent" />
              Chat on WhatsApp
            </a>
          </li>
        )}
      </ul>
      {hours && <p className="mt-1.5 px-2 text-xs text-subtle">{hours}</p>}
    </div>
  );
}
