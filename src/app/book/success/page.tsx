import type { Metadata } from "next";
import { Suspense } from "react";
import { Confirmation } from "./confirmation";

export const metadata: Metadata = { title: "Booking confirmed | Pineapple Autospa", robots: { index: false } };

export default function SuccessPage() {
  return <Suspense><Confirmation /></Suspense>;
}
