"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";

export default function SiteChrome() {
  const pathname = usePathname();

  const isDashboard =
    pathname.startsWith("/customer/dashboard") ||
    pathname.startsWith("/operator/dashboard") ||
    pathname.startsWith("/admin/dashboard");

  if (isDashboard) {
    return null;
  }

  return (
    <>
      <Navbar />
      <Footer />
    </>
  );
}