export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "NEEDS_ATTENTION";

/** A time students can book. */
export interface ConsultationSlot {
  id: string;
  title: string;
  startsAt: string;
  durationMinutes: number;
  /** Pesewas; 0 = free */
  price: number;
}

export interface MyBooking {
  id: string;
  status: BookingStatus;
  topic: string;
  confirmedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  /** meetingUrl is only sent once the booking is confirmed */
  slot: (ConsultationSlot & { meetingUrl: string | null }) | null;
}

export interface AdminBooking {
  id: string;
  status: BookingStatus;
  topic: string;
  confirmedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  user: { id: string; firstName: string; lastName: string; email: string; phone: string | null } | null;
  order: { reference: string; amount: number; status: string } | null;
}

export interface AdminSlot extends ConsultationSlot {
  meetingUrl: string | null;
  isPublished: boolean;
  bookedAt: string | null;
  isHeld: boolean;
  bookings: AdminBooking[];
}

export type BookResponse =
  | { status: "PAYMENT_REQUIRED"; bookingId: string; authorizationUrl: string; reference: string }
  | { status: "CONFIRMED" | "PENDING" | "NEEDS_ATTENTION"; bookingId: string };
