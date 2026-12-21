"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/navbar";

export default function SiteChrome() {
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

  return <Navbar />;
}