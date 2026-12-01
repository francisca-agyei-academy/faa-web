import type { Metadata } from "next";
import { MyConsultations } from "@/components/client/MyConsultations";

export const metadata: Metadata = { title: "Consultations" };

export default function MyConsultationsPage() {
  return <MyConsultations />;
}
