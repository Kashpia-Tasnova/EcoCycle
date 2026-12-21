"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/footer";

export default function SiteFooter() {
  const pathname = usePathname();

  const dashboardPrefixes = [
    "/admin",
    "/customer",
    "/operator",
  ];

  const isDashboard = dashboardPrefixes.some(
    (prefix) =>
      pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isDashboard) {
    return null;
  }

  return <Footer />;
}