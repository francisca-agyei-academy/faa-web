import type { Metadata } from "next";
import { ConsultationManager } from "@/components/admin/consultations/ConsultationManager";

export const metadata: Metadata = { title: "Consultations" };

export default function AdminConsultationsPage() {
  return <ConsultationManager />;
}
