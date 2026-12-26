
"use client";

import { usePathname } from "next/navigation";
import NotificationCenter from "@/components/dashboard/notification-center";

export default function DashboardNotificationAccess() {
  const pathname = usePathname();

  const dashboardPrefixes = ["/admin", "/customer", "/operator"];

  const isDashboard = dashboardPrefixes.some(
    (prefix) =>
      pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isDashboard) {
    return null;
  }

  return <NotificationCenter />;
}
