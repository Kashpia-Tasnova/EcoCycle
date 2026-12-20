
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  Bell,
  ChevronDown,
  ClipboardList,
  Globe,
  Leaf,
  LogOut,
  Menu,
  Recycle,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

interface AdminProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  image?: string | null;
}

interface ProfileResponse {
  success: boolean;
  message?: string;
  data: AdminProfile;
}

interface ChartItem {
  label: string;
  value: number;
}

interface ChartData {
  available: boolean;
  data: ChartItem[];
  message?: string;
}

interface DashboardSummary {
  totalCustomers: number;
  totalOperators: number;
  totalRequests: number;
  pendingRequests: number;
  scheduledPickups: number;
  completedRequests: number;
  totalWasteCollected: number;
  totalRecycledWaste: number | null;
  totalRevenue: number | null;
}

interface DashboardAvailability {
  totalCustomers: boolean;
  totalOperators: boolean;
  totalRequests: boolean;
  pendingRequests: boolean;
  scheduledPickups: boolean;
  completedRequests: boolean;
  totalWasteCollected: boolean;
  totalRecycledWaste: boolean;
  totalRevenue: boolean;
}

interface AdminDashboardData {
  summary: DashboardSummary;
  availability: DashboardAvailability;
  charts: {
    monthlyRequests: ChartData;
    monthlyRevenue: ChartData;
    categoryDistribution: ChartData;
    recycledVsNonRecycled: ChartData;
    requestStatusDistribution: ChartData;
  };
}

interface DashboardResponse {
  success: boolean;
  message?: string;
  data: AdminDashboardData;
}

interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const navigationItems: NavigationItem[] = [
  {
    label: "Overview",
    href: "/admin/dashboard",
    icon: Globe,
  },
  {
    label: "Collection Requests",
    href: "/admin/requests",
    icon: ClipboardList,
  },
  {
    label: "Waste Categories",
    href: "/admin/categories",
    icon: Recycle,
  },
  {
    label: "Pricing",
    href: "/admin/pricing",
    icon: Wallet,
  },
  {
    label: "Operators",
    href: "/admin/operators",
    icon: Users,
  },
  {
    label: "Service Areas",
    href: "/admin/areas",
    icon: Globe,
  },
  {
    label: "Recycling Centers",
    href: "/admin/recycling-centers",
    icon: Leaf,
  },
];

const summaryItems: {
  key: keyof DashboardSummary;
  label: string;
  icon: LucideIcon;
  description: string;
  suffix?: string;
  format?: "currency";
}[] = [
  {
    key: "totalCustomers",
    label: "Total Customers",
    icon: Users,
    description: "Registered accounts",
  },
  {
    key: "totalOperators",
    label: "Total Operators",
    icon: ShieldCheck,
    description: "Registered operators",
  },
  {
    key: "totalRequests",
    label: "Collection Requests",
    icon: ClipboardList,
    description: "All submitted requests",
  },
  {
    key: "pendingRequests",
    label: "Pending Requests",
    icon: Activity,
    description: "Awaiting approval",
  },
  {
    key: "scheduledPickups",
    label: "Scheduled Pickups",
    icon: Wallet,
    description: "Approved pickup schedules",
  },
  {
    key: "completedRequests",
    label: "Completed Requests",
    icon: ShieldCheck,
    description: "Successfully completed",
  },
  {
    key: "totalWasteCollected",
    label: "Waste Collected",
    icon: Recycle,
    description: "Actual recorded weight",
    suffix: "kg",
  },
  {
    key: "totalRecycledWaste",
    label: "Recycled Waste",
    icon: Leaf,
    description: "Recorded recycled weight",
    suffix: "kg",
  },
  {
    key: "totalRevenue",
    label: "Total Revenue",
    icon: Wallet,
    description: "Verified payment revenue",
    format: "currency",
  },
];

const requestStatuses = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0 },
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatMonth(label: string) {
  const date = new Date(`${label}-01T00:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return label;
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

function DashboardSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-[#FAF9F4]">
      <div className="flex min-h-screen">
        <div className="hidden w-64 shrink-0 border-r border-[#E8E6DC] bg-white p-5 lg:block">
          <div className="h-10 w-36 rounded-lg bg-[#E9E8DF]" />

          <div className="mt-12 h-3 w-20 rounded bg-[#E9E8DF]" />

          <div className="mt-5 space-y-3">
            {Array.from({ length: 7 }).map((_, index) => (
              <div
                key={index}
                className="h-10 rounded-lg bg-[#E9E8DF]"
              />
            ))}
          </div>

          <div className="mt-20 h-32 rounded-xl bg-[#E9E8DF]" />
        </div>

        <div className="min-w-0 flex-1 p-5 md:p-9">
          <div className="h-12 w-full rounded-xl bg-[#E9E8DF]" />
          <div className="mt-10 h-40 rounded-2xl bg-[#E9E8DF]" />
          <div className="mt-8 h-64 rounded-2xl bg-[#E9E8DF]" />

          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <div className="h-72 rounded-2xl bg-[#E9E8DF]" />
            <div className="h-72 rounded-2xl bg-[#E9E8DF]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SidebarNavigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-1">
      {navigationItems.map((item) => {
        const Icon = item.icon;

        const active =
          pathname === item.href ||
          (item.href !== "/admin/dashboard" &&
            pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all ${
              active
                ? "bg-[#EDF2E8] text-[#284615]"
                : "text-[#74796D] hover:bg-[#F7F7F2] hover:text-[#284615]"
            }`}
          >
            <Icon
              size={17}
              strokeWidth={active ? 2.3 : 1.8}
              className="shrink-0"
            />

            <span className="min-w-0 flex-1">{item.label}</span>

            {active && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#556F3E]" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function UnavailableState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="flex min-h-[185px] flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE2D5] bg-[#FAF9F4] px-5 py-8 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2E8] text-[#556349]">
        <Activity size={19} />
      </div>

      <p className="mt-3 text-sm font-semibold text-[#556349]">
        Data not available yet
      </p>

      <p className="mt-1 max-w-sm text-xs leading-5 text-[#929589]">
        {message}
      </p>
    </div>
  );
}

function ChartPanel({
  title,
  description,
  chart,
  type = "bars",
  format = "number",
}: {
  title: string;
  description: string;
  chart: ChartData;
  type?: "bars" | "horizontal";
  format?: "number" | "currency";
}) {
  const chartItems = Array.isArray(chart?.data) ? chart.data : [];

  const maxValue = Math.max(
    ...chartItems.map((item) =>
      Number.isFinite(item.value) ? item.value : 0
    ),
    0
  );

  const formatValue = (value: number) =>
    format === "currency"
      ? formatCurrency(value)
      : formatNumber(value);

  return (
    <section className="min-w-0 rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-6">
      <div className="mb-6">
        <h3 className="font-[family-name:var(--font-plus-jakarta-sans)] text-[14px] font-bold text-[#1B1C19]">
          {title}
        </h3>

        <p className="mt-1.5 text-xs leading-5 text-[#929589]">
          {description}
        </p>
      </div>

      {!chart?.available ? (
        <UnavailableState
          message={
            chart?.message ||
            "This chart will be available when the required records are implemented."
          }
        />
      ) : chartItems.length === 0 ? (
        <UnavailableState message="No records are available for this chart yet." />
      ) : type === "bars" ? (
        <div className="flex h-[225px] items-end gap-2 border-b border-[#E8E6DC] px-1 pb-2 sm:gap-4">
          {chartItems.map((item) => {
            const value = Number.isFinite(item.value) ? item.value : 0;
            const height =
              maxValue > 0 ? (value / maxValue) * 100 : 0;

            return (
              <div
                key={item.label}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="max-w-full truncate text-[9px] font-bold text-[#556349] sm:text-[11px]">
                  {formatValue(value)}
                </span>

                <div className="flex h-[155px] w-full items-end justify-center">
                  <div
                    className="w-full max-w-12 rounded-t-md bg-[#789064] transition-all duration-500 hover:bg-[#284615]"
                    style={{
                      height: `${height}%`,
                      minHeight: value > 0 ? "5px" : "0px",
                    }}
                    title={`${item.label}: ${formatValue(value)}`}
                  />
                </div>

                <span className="text-[10px] font-medium text-[#74796D] sm:text-xs">
                  {formatMonth(item.label)}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-5">
          {chartItems.map((item) => {
            const value = Number.isFinite(item.value) ? item.value : 0;
            const percentage =
              maxValue > 0 ? (value / maxValue) * 100 : 0;

            return (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-xs font-semibold text-[#556349]">
                    {item.label}
                  </span>

                  <span className="shrink-0 text-xs font-bold tabular-nums text-[#284615]">
                    {formatValue(value)}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[#F0F0E9]">
                  <div
                    className="h-full rounded-full bg-[#789064] transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* Compact statistics cards */
function StatisticOverview({
  dashboardData,
  statsLoading,
}: {
  dashboardData: AdminDashboardData | null;
  statsLoading: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {summaryItems.map((item) => {
        const Icon = item.icon;

        const value =
          dashboardData?.summary?.[item.key] ?? null;

        const available =
          dashboardData?.availability?.[item.key] ?? false;

        let displayValue = "—";

        if (available && value !== null) {
          if (item.format === "currency") {
            displayValue = formatCurrency(value as number);
          } else {
            displayValue = formatNumber(value as number);

            if (item.suffix) {
              displayValue += ` ${item.suffix}`;
            }
          }
        }

        return (
          <div
            key={item.key}
            className="group relative rounded-xl border border-[#E8E6DC] bg-white p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5DDCA] hover:shadow-[0_5px_18px_rgba(40,70,21,0.06)]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F1F3EC] text-[#45652E] transition-colors group-hover:bg-[#E6EBDD]">
                <Icon size={17} strokeWidth={1.9} />
              </div>

              <span
                className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                  available && value !== null
                    ? "bg-[#789064]"
                    : "bg-[#D5D5CB]"
                }`}
                title={
                  available && value !== null
                    ? "Live data available"
                    : "Data unavailable"
                }
              />
            </div>

            <div className="mt-3">
              <p className="text-[11px] font-semibold text-[#74796D]">
                {item.label}
              </p>

              <p className="mt-1 break-words font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-extrabold tracking-tight text-[#284615]">
                {statsLoading && !dashboardData
                  ? "..."
                  : displayValue}
              </p>

              <p className="mt-1 text-[10px] leading-4 text-[#A0A496]">
                {item.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* Unique collection request status visualization */
function RequestStatusOverview({
  chart,
}: {
  chart: ChartData;
}) {
  if (!chart?.available) {
    return (
      <UnavailableState
        message={
          chart?.message ||
          "Request status statistics will appear when the required records are available."
        }
      />
    );
  }

  const chartItems = Array.isArray(chart.data) ? chart.data : [];

  const statusValues = new Map(
    chartItems.map((item) => [
      item.label.trim().toUpperCase().replace(/[\s-]+/g, "_"),
      Number.isFinite(item.value) ? item.value : 0,
    ])
  );

  const statuses = requestStatuses.map((status) => ({
    label: status,
    value: statusValues.get(status) ?? 0,
  }));

  const total = statuses.reduce(
    (sum, item) => sum + item.value,
    0
  );

  const maxValue = Math.max(
    ...statuses.map((item) => item.value),
    1
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-[family-name:var(--font-plus-jakarta-sans)] text-sm font-bold text-[#1B1C19]">
            Collection Request Status
          </h3>

          <p className="mt-1.5 text-xs leading-5 text-[#929589]">
            A complete overview of requests across every workflow stage.
          </p>
        </div>

        <div className="rounded-xl bg-[#F1F3EC] px-3.5 py-2.5 text-right">
          <p className="text-[9px] font-bold uppercase tracking-wider text-[#89917C]">
            Total requests
          </p>

          <p className="mt-0.5 text-xl font-extrabold tabular-nums text-[#284615]">
            {formatNumber(total)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {statuses.map((item, index) => {
          const percentage =
            total > 0 ? (item.value / total) * 100 : 0;

          const barWidth =
            maxValue > 0 ? (item.value / maxValue) * 100 : 0;

          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.3,
                delay: index * 0.035,
              }}
              className="group relative overflow-hidden rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C8D0BE] hover:bg-white hover:shadow-[0_6px_20px_rgba(40,70,21,0.06)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.11em] text-[#74796D]">
                    Stage {String(index + 1).padStart(2, "0")}
                  </p>

                  <h4 className="mt-1.5 break-words text-[11px] font-extrabold tracking-wide text-[#284615] sm:text-xs">
                    {item.label}
                  </h4>
                </div>

                <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg bg-[#E6EBDD] px-2 text-sm font-extrabold tabular-nums text-[#284615]">
                  {formatNumber(item.value)}
                </span>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-medium text-[#929589]">
                    Share of requests
                  </span>

                  <span className="text-[10px] font-bold tabular-nums text-[#556349]">
                    {percentage.toFixed(1)}%
                  </span>
                </div>

                <div className="h-1.5 overflow-hidden rounded-full bg-[#E8E9E0]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${barWidth}%` }}
                    transition={{
                      duration: 0.65,
                      delay: index * 0.04,
                    }}
                    className="h-full rounded-full bg-[#789064]"
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#E8E6DC] pt-4">
        <p className="text-[10px] text-[#929589]">
          Live distribution from platform records
        </p>

        <Link
          href="/admin/requests"
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#45652E] transition hover:gap-2.5 hover:text-[#284615]"
        >
          View requests
          <ArrowRight size={13} />
        </Link>
      </div>
    </section>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const pathname = usePathname();

  const [profile, setProfile] = useState<AdminProfile | null>(null);

  const [dashboardData, setDashboardData] =
    useState<AdminDashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState("");
  const [statsError, setStatsError] = useState("");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await authenticatedFetch("/api/users/me");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to retrieve your account information.");
      }

      const result: ProfileResponse = await response.json();

      if (!result.success || !result.data) {
        throw new Error(
          result.message || "Unable to retrieve your account information."
        );
      }

      if (result.data.role !== "admin") {
        toast.error(
          "You do not have permission to access the Admin Dashboard."
        );

        if (result.data.role === "operator") {
          router.replace("/operator/dashboard");
        } else {
          router.replace("/dashboard");
        }

        return;
      }

      setProfile(result.data);
    } catch (err) {
      console.error("Admin dashboard profile error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading the Admin Dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  const loadDashboardStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      setStatsError("");

      const response = await authenticatedFetch(
        "/api/admin/dashboard/stats"
      );

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        throw new Error("You do not have Admin permission.");
      }

      if (!response.ok) {
        throw new Error("Unable to load dashboard statistics.");
      }

      const result: DashboardResponse = await response.json();

      if (!result.success || !result.data) {
        throw new Error(
          result.message || "Unable to retrieve dashboard statistics."
        );
      }

      setDashboardData(result.data);
    } catch (err) {
      console.error("Admin dashboard statistics error:", err);

      setStatsError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading statistics."
      );
    } finally {
      setStatsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (profile?.role === "admin") {
      void loadDashboardStats();
    }
  }, [profile, loadDashboardStats]);

  const handleLogout = async () => {
    try {
      await authClient.signOut();

      toast.success("You have been logged out.");
      router.replace("/login");
    } catch {
      toast.error("Unable to log out. Please try again.");
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F4] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8E6DC] bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F3EC] text-[#284615]">
            <ShieldCheck size={27} />
          </div>

          <h1 className="mt-6 font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-bold text-[#1B1C19]">
            Unable to load dashboard
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#74796D]">
            {error ||
              "We couldn't retrieve your account information. Please try again."}
          </p>

          <button
            type="button"
            onClick={() => void loadProfile()}
            className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
          >
            Try again
            <ArrowRight size={16} />
          </button>

          <button
            type="button"
            onClick={() => router.replace("/login")}
            className="mt-4 block w-full text-sm font-medium text-[#556349] transition hover:text-[#284615]"
          >
            Back to login
          </button>
        </div>
      </div>
    );
  }

  const firstName =
    profile.name.trim().split(/\s+/)[0] || "Admin";

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#1B1C19]">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[#E8E6DC] bg-white px-4 py-5 lg:flex">
          <Link href="/" className="flex items-center gap-2.5 px-2">
            <Image
              src="/images/ecocycle-logo.png"
              alt="EcoCycle logo"
              width={38}
              height={38}
              priority
              className="h-9 w-9 shrink-0 object-contain"
            />

            <span className="font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-extrabold tracking-tight text-[#284615]">
              EcoCycle
            </span>
          </Link>

          <div className="mb-3 mt-10">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A0A496]">
              ADMIN WORKSPACE
            </p>

            <SidebarNavigation pathname={pathname} />
          </div>

          <div className="mt-auto">
            <div className="w-full min-w-0 rounded-xl bg-[#F5F4EF] p-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6EBDD] text-[#284615]">
                <Leaf size={17} />
              </div>

              <p className="mt-2.5 whitespace-normal break-words text-[13px] font-bold leading-5 text-[#284615]">
                Managing a greener future.
              </p>

              <p className="mt-1 whitespace-normal break-words text-[11px] leading-[18px] text-[#74796D]">
                Keep EcoCycle operations organized and running smoothly.
              </p>
            </div>

            <Link
              href="/"
              className="mt-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#62685A] transition hover:bg-[#F5F4EF] hover:text-[#284615]"
            >
              <ArrowDownRight size={17} />
              Public Website
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#9A4B35] transition hover:bg-[#FBF0EC]"
            >
              <LogOut size={17} />
              Log out
            </button>
          </div>
        </aside>

        {/* Mobile sidebar */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.button
                type="button"
                aria-label="Close navigation menu"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 z-40 bg-black/40 lg:hidden"
              />

              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ duration: 0.25 }}
                className="fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col overflow-y-auto bg-white px-4 py-5 shadow-2xl lg:hidden"
              >
                <div className="flex items-center justify-between">
                  <Link
                    href="/"
                    className="flex items-center gap-3"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Image
                      src="/images/ecocycle-logo.png"
                      alt="EcoCycle logo"
                      width={38}
                      height={38}
                      priority
                      className="h-9 w-9 object-contain"
                    />

                    <span className="text-xl font-extrabold text-[#284615]">
                      EcoCycle
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="rounded-lg p-2 text-[#62685A] hover:bg-[#F5F4EF]"
                  >
                    <X size={21} />
                  </button>
                </div>

                <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A0A496]">
                  ADMIN WORKSPACE
                </p>

                <SidebarNavigation
                  pathname={pathname}
                  onNavigate={() => setMobileMenuOpen(false)}
                />

                <div className="mt-auto space-y-2 pt-8">
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#62685A] hover:bg-[#F5F4EF]"
                  >
                    <ArrowDownRight size={17} />
                    Public Website
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#9A4B35] hover:bg-[#FBF0EC]"
                  >
                    <LogOut size={17} />
                    Log out
                  </button>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          {/* Header */}
          <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-[#E8E6DC] bg-[#FAF9F4]/95 px-5 backdrop-blur-md md:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-xl p-2 text-[#284615] transition hover:bg-[#EDEFE8] lg:hidden"
              >
                <Menu size={22} />
              </button>

              <div>
                <p className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                  Platform Overview
                </p>

                <p className="hidden text-xs text-[#929589] sm:block">
                  Your EcoCycle administration workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(!notificationsOpen);
                    setProfileMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  aria-expanded={notificationsOpen}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E6DC] bg-white text-[#556349] transition hover:border-[#C8D0BE] hover:text-[#284615]"
                >
                  <Bell size={18} />
                </button>

                <AnimatePresence>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-14 z-50 w-[min(320px,calc(100vw-40px))] rounded-2xl border border-[#E8E6DC] bg-white p-4 shadow-xl"
                    >
                      <h3 className="font-bold text-[#1B1C19]">
                        Notifications
                      </h3>

                      <div className="py-8 text-center">
                        <Bell
                          size={25}
                          className="mx-auto text-[#A3A797]"
                        />

                        <p className="mt-3 text-sm font-semibold text-[#556349]">
                          Notification center
                        </p>

                        <p className="mt-1 text-xs leading-5 text-[#929589]">
                          Notifications will appear here once the notification
                          service is connected.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Admin profile */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(!profileMenuOpen);
                    setNotificationsOpen(false);
                  }}
                  aria-expanded={profileMenuOpen}
                  aria-label="Open admin profile menu"
                  className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-[#F0EFE8] sm:gap-3"
                >
                  <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#E6EBDD] text-xs font-bold text-[#284615]">
                    {profile.image ? (
                      <img
                        src={profile.image}
                        alt={profile.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(profile.name)
                    )}
                  </div>

                  <div className="hidden text-left sm:block">
                    <p className="max-w-[130px] truncate text-xs font-bold text-[#1B1C19]">
                      {profile.name}
                    </p>

                    <p className="text-[10px] text-[#74796D]">
                      Administrator
                    </p>
                  </div>

                  <ChevronDown
                    size={15}
                    className="hidden text-[#74796D] sm:block"
                  />
                </button>

                <AnimatePresence>
                  {profileMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-14 z-50 w-56 rounded-2xl border border-[#E8E6DC] bg-white p-2 shadow-xl"
                    >
                      <div className="border-b border-[#F0EFE8] px-3 py-3">
                        <p className="truncate text-sm font-bold text-[#1B1C19]">
                          {profile.name}
                        </p>

                        <p className="truncate text-xs text-[#74796D]">
                          {profile.email}
                        </p>

                        <span className="mt-2 inline-flex rounded-full bg-[#EDF2E8] px-2.5 py-1 text-[10px] font-bold text-[#45652E]">
                          Administrator
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#9A4B35] hover:bg-[#FBF0EC]"
                      >
                        <LogOut size={16} />
                        Log out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] space-y-8 px-5 py-7 md:px-8 md:py-9">
            {/* Welcome section */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45 }}
              className="relative isolate overflow-hidden rounded-[24px] bg-[#284615] px-6 py-7 text-white sm:px-9 sm:py-9"
            >
              <div className="pointer-events-none absolute -right-16 -top-28 -z-10 h-80 w-80 rounded-full border-[42px] border-white/[0.055]" />

              <div className="pointer-events-none absolute -bottom-40 right-[25%] -z-10 h-72 w-72 rounded-full bg-white/[0.035]" />

              <div className="relative">
                <div className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D8E5CC]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B7CE9E]" />
                  EcoCycle administration
                </div>

                <h1 className="font-[family-name:var(--font-plus-jakarta-sans)] text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[40px]">
                  {getGreeting()}, {firstName}.
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-7 text-white/75">
                  A clearer view of your operations. Manage collection
                  requests, coordinate your team, and keep your recycling
                  platform moving forward.
                </p>
              </div>

              <div className="relative mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/15 pt-5 text-[11px] font-medium text-white/65">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={14} />
                  Administrator workspace
                </span>

                <span className="flex items-center gap-2">
                  <Leaf size={14} />
                  Smarter waste management
                </span>
              </div>
            </motion.section>

            {/* Statistics overview */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45, delay: 0.06 }}
            >
              <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-[#89917C]">
                    AT A GLANCE
                  </p>

                  <h2 className="mt-1.5 font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-bold tracking-tight text-[#1B1C19] sm:text-2xl">
                    Platform statistics
                  </h2>

                  <p className="mt-1.5 text-sm text-[#74796D]">
                    The key numbers behind your operations.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void loadDashboardStats()}
                  disabled={statsLoading}
                  className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-bold text-[#45652E] transition hover:bg-[#EDF2E8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Activity
                    size={15}
                    className={statsLoading ? "animate-spin" : ""}
                  />

                  {statsLoading ? "Updating..." : "Refresh data"}
                </button>
              </div>

              {statsError && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-l-2 border-[#B45309] bg-[#F7F1E9] px-4 py-3">
                  <p className="text-sm text-[#8A4A18]">
                    {statsError}
                  </p>

                  <button
                    type="button"
                    onClick={() => void loadDashboardStats()}
                    className="text-xs font-bold text-[#8A4A18] underline"
                  >
                    Try again
                  </button>
                </div>
              )}

              <StatisticOverview
                dashboardData={dashboardData}
                statsLoading={statsLoading}
              />
            </motion.section>

            {/* Analytics */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45, delay: 0.12 }}
            >
              <div className="mb-6">
                <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-[#89917C]">
                  PERFORMANCE INSIGHTS
                </p>

                <h2 className="mt-1.5 font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-bold tracking-tight text-[#1B1C19] sm:text-2xl">
                  Collection analytics
                </h2>

                <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#74796D]">
                  Understand collection activity, revenue, and recycling
                  performance through your platform records.
                </p>
              </div>

              {statsLoading && !dashboardData ? (
                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="h-72 animate-pulse rounded-2xl bg-[#E9E8DF]" />
                  <div className="h-72 animate-pulse rounded-2xl bg-[#E9E8DF]" />
                </div>
              ) : dashboardData ? (
                <div className="grid items-start gap-5 lg:grid-cols-2">
                  <ChartPanel
                    title="Monthly Collection Requests"
                    description="Requests created during the last six months."
                    chart={dashboardData.charts.monthlyRequests}
                  />

                  <ChartPanel
                    title="Monthly Revenue"
                    description="Revenue from verified platform payments."
                    chart={dashboardData.charts.monthlyRevenue}
                    format="currency"
                  />

                  <ChartPanel
                    title="Recycled vs Non-Recycled Waste"
                    description="Comparison of recorded recycling weights."
                    chart={dashboardData.charts.recycledVsNonRecycled}
                    type="horizontal"
                  />

                  <ChartPanel
                    title="Waste Category Distribution"
                    description="Collection requests grouped by waste category."
                    chart={dashboardData.charts.categoryDistribution}
                    type="horizontal"
                  />

                  <div className="lg:col-span-2">
                    <RequestStatusOverview
                      chart={dashboardData.charts.requestStatusDistribution}
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#E8E6DC] bg-white px-6 py-12 text-center">
                  <Activity
                    size={27}
                    className="mx-auto text-[#929589]"
                  />

                  <p className="mt-3 text-sm font-semibold text-[#556349]">
                    Analytics are currently unavailable
                  </p>

                  <p className="mt-1 text-xs text-[#929589]">
                    Refresh the statistics to try again.
                  </p>

                  <button
                    type="button"
                    onClick={() => void loadDashboardStats()}
                    className="mt-4 text-xs font-bold text-[#45652E] underline"
                  >
                    Reload analytics
                  </button>
                </div>
              )}
            </motion.section>

            {/* Admin information */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.4, delay: 0.22 }}
              className="flex flex-col justify-between gap-5 border-t border-[#E4E5DA] py-7 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6EBDD] text-[#45652E]">
                  <ShieldCheck size={20} />
                </div>

                <div>
                  <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-sm font-bold text-[#284615]">
                    Administrator workspace
                  </h2>

                  <p className="mt-1 max-w-xl text-xs leading-5 text-[#74796D]">
                    You are signed in with an Admin account and can manage
                    EcoCycle platform operations.
                  </p>
                </div>
              </div>

              <Link
                href="/"
                className="inline-flex shrink-0 items-center gap-2 text-xs font-bold text-[#45652E] transition hover:gap-3 hover:text-[#284615]"
              >
                Visit public website
                <ArrowRight size={15} />
              </Link>
            </motion.section>

            <footer className="border-t border-[#E8E6DC] pb-3 pt-5 text-center text-[11px] text-[#929589]">
              © {new Date().getFullYear()} EcoCycle. Building a cleaner
              tomorrow, together.
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
