"use client";
import { usePathname } from "next/navigation";

/** True on the staff admin panel, which has its own layout (src/app/admin/layout.tsx). */
export const isAdminPath = (path: string | null) => path === "/admin" || !!path?.startsWith("/admin/");

/** Renders the public site's chrome (header, footer, analytics) everywhere except the admin panel. */
export function PublicOnly({ children }: { children: React.ReactNode }) {
  return isAdminPath(usePathname()) ? null : <>{children}</>;
}
