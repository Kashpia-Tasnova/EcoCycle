
"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/footer";

export default function SiteFooter() {
  const pathname = usePathname();

  const isDashboard =
    pathname.startsWith("/customer/dashboard") ||
    pathname.startsWith("/operator/dashboard") ||
    pathname.startsWith("/admin/dashboard");

  if (isDashboard) {
    return null;
  }

  return <Footer />;
}
