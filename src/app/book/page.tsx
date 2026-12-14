import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingFlow } from "./booking-flow";

export const metadata: Metadata = {
  title: "Book Online | Pineapple Autospa Houston",
  description: "Book a hand car wash, detail, ceramic coating or tint at Pineapple Autospa Montrose or North Houston. Pick a time and pay a small deposit online.",
  alternates: { canonical: "/book/" },
  robots: { index: false },
};

export default function BookPage() {
  return <Suspense><BookingFlow /></Suspense>;
}
