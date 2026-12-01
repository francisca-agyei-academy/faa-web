// Site-wide names and navigation. Change the brand here.

/**
 * How students reach support. Shown in the dashboard sidebar's "Need help?" box; leave a field
 * empty to hide that option. The email is also the contact address on the legal pages.
 */
// SAMPLE DETAILS: replace with the real support email, phone and WhatsApp before launch.
export const support = {
  email: "support@example.com",
  /** As people should dial it, e.g. "+233 24 123 4567" */
  phone: "+233 00 000 0000",
  /** WhatsApp number with country code, digits only, e.g. "233241234567"; empty to hide */
  whatsapp: "233000000000",
  /** e.g. "Mon–Fri, 9am–5pm GMT" */
  hours: "Mon–Fri, 9am–5pm GMT",
};

export const site = {
  name: "Gradvane Global",
  shortName: "Gradvane",
  tagline: ["Learn", "Prepare", "Progress"] as const,
  description:
    "Online courses and guidance for scholarships, funded Master's and PhDs, research, academic publishing and international opportunities.",
  /** Shown on the Privacy Policy and Terms pages. Leave empty until there is a public contact address. */
  contactEmail: support.email,
  copyrightYear: 2026,
};

export const legalNav = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms and Conditions" },
];

export const websiteNav = [
  { href: "/courses", label: "Courses" },
  { href: "/toolkit", label: "Student Toolkit" },
  { href: "/consultations", label: "Consultations" },
  { href: "/#about", label: "About us" },
];

/** Icon names map to components in the dashboard sidebar. */
export type NavIcon = "home" | "book" | "layers" | "users" | "receipt" | "settings" | "globe" | "calendar";

export const studentNav: { href: string; label: string; icon: NavIcon }[] = [
  { href: "/dashboard", label: "Overview", icon: "home" },
  { href: "/my-courses", label: "My courses", icon: "book" },
  { href: "/my-consultations", label: "Consultations", icon: "calendar" },
  { href: "/courses", label: "Browse courses", icon: "globe" },
  { href: "/account", label: "Account settings", icon: "settings" },
];

export const adminNav: { href: string; label: string; icon: NavIcon }[] = [
  { href: "/admin", label: "Dashboard", icon: "home" },
  { href: "/admin/courses", label: "Courses", icon: "layers" },
  { href: "/admin/students", label: "Students", icon: "users" },
  { href: "/admin/orders", label: "Orders", icon: "receipt" },
  { href: "/admin/consultations", label: "Consultations", icon: "calendar" },
];
