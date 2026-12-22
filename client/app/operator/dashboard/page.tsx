
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  PackageCheck,
  Recycle,
  Truck,
  UserRound,
  Weight,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

interface OperatorProfile {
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
  data: OperatorProfile;
}

interface DashboardStatistics {
  totalAssigned: number;
  newAssigned: number;
  scheduledPickups: number;
  collectedRequests: number;
  completedRequests: number;
  totalCollectedWeightKg: number;
}

interface MonthlyCollection {
  month: string;
  year: number;
  requestCount: number;
  collectedWeightKg: number;
}

interface CategoryDistribution {
  categoryName: string;
  requestCount: number;
  collectedWeightKg: number;
}

interface RecentRequest {
  id: string;
  requestNumber: string;
  status: string;
  preferredDate?: string | Date | null;
  preferredTimeSlot?: string | null;
  scheduledDate?: string | Date | null;
  collectionDate?: string | Date | null;
  address?: {
    street?: string;
    area?: string;
    city?: string;
    district?: string;
    fullAddress?: string;
  } | string;
  items?: {
    categoryName?: string;
    estimatedWeightKg?: number;
    actualWeightKg?: number;
  }[];
  categoryName?: string | null;
  estimatedWeightKg?: number | null;
  actualWeightKg?: number | null;
  createdAt?: string | Date;
}

interface DashboardResponse {
  success: boolean;
  message?: string;
  data: {
    statistics: DashboardStatistics;
    charts: {
      monthlyCollections: MonthlyCollection[];
      categoryDistribution: CategoryDistribution[];
    };
    recentRequests: RecentRequest[];
  };
}

const navigationItems = [
  {
    label: "Overview",
    href: "/operator/dashboard",
    icon: LayoutDashboard,
    active: true,
  },
  {
    label: "My Assigned Requests",
    href: "/operator/requests",
    icon: PackageCheck,
    active: false,
  },
  {
    label: "Recycling Management",
    href: "/operator/recycling",
    icon: Recycle,
    active: false,
  },
  {
    label: "My Profile",
    href: "/operator/profile",
    icon: UserRound,
    active: false,
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

function formatNumber(value: number) {
  return numberFormatter.format(value);
}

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

function formatDate(value?: string | Date | null) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not scheduled";

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getAddress(address?: RecentRequest["address"]) {
  if (!address) return "Address unavailable";

  if (typeof address === "string") return address;

  if (address.fullAddress) return address.fullAddress;

  return [
    address.street,
    address.area,
    address.city,
    address.district,
  ]
    .filter(Boolean)
    .join(", ") || "Address unavailable";
}

function getRequestWeight(request: RecentRequest) {
  if (typeof request.actualWeightKg === "number") {
    return request.actualWeightKg;
  }

  if (Array.isArray(request.items)) {
    return request.items.reduce(
      (total, item) =>
        total +
        (typeof item.actualWeightKg === "number"
          ? item.actualWeightKg
          : 0),
      0
    );
  }

  return 0;
}

function hasActualCollectedWeight(request: RecentRequest) {
  if (typeof request.actualWeightKg === "number") {
    return true;
  }

  return (
    Array.isArray(request.items) &&
    request.items.some(
      (item) => typeof item.actualWeightKg === "number"
    )
  );
}

function getRequestCategories(request: RecentRequest) {
  if (request.items?.length) {
    return request.items
      .map((item) => item.categoryName)
      .filter(Boolean)
      .join(", ");
  }

  return request.categoryName || "Not specified";
}

function getStatusStyle(status: string) {
  switch (status) {
    case "APPROVED":
      return "bg-blue-50 text-blue-700 border-blue-100";
    case "SCHEDULED":
      return "bg-amber-50 text-amber-700 border-amber-100";
    case "COLLECTED":
      return "bg-purple-50 text-purple-700 border-purple-100";
    case "AWAITING_PAYMENT":
      return "bg-orange-50 text-orange-700 border-orange-100";
    case "PAID":
      return "bg-emerald-50 text-emerald-700 border-emerald-100";
    case "COMPLETED":
      return "bg-[#EDF2E8] text-[#45652E] border-[#DCE7D3]";
    case "REJECTED":
    case "CANCELLED":
      return "bg-red-50 text-red-700 border-red-100";
    default:
      return "bg-[#F5F4EF] text-[#74796D] border-[#E8E6DC]";
  }
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function DashboardSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-[#FAF9F4] p-5 md:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="h-10 w-64 rounded-xl bg-[#E9E8DF]" />
        <div className="h-40 rounded-3xl bg-[#E9E8DF]" />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-36 rounded-2xl bg-[#E9E8DF]"
            />
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-80 rounded-3xl bg-[#E9E8DF]" />
          <div className="h-80 rounded-3xl bg-[#E9E8DF]" />
        </div>
      </div>
    </div>
  );
}

export default function OperatorDashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<OperatorProfile | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse["data"] | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const profileResponse = await authenticatedFetch("/api/users/me");

      if (profileResponse.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!profileResponse.ok) {
        throw new Error("Unable to retrieve your account information.");
      }

      const profileResult: ProfileResponse = await profileResponse.json();

      if (!profileResult.success || !profileResult.data) {
        throw new Error(
          profileResult.message || "Unable to retrieve your account information."
        );
      }

      if (profileResult.data.role === "admin") {
        router.replace("/admin/dashboard");
        return;
      }

      if (profileResult.data.role === "customer") {
        router.replace("/customer/dashboard");
        return;
      }

      if (profileResult.data.role !== "operator") {
        router.replace("/login");
        return;
      }

      setProfile(profileResult.data);

      const dashboardResponse = await authenticatedFetch(
        "/api/operators/dashboard"
      );

      if (dashboardResponse.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!dashboardResponse.ok) {
        throw new Error("Unable to retrieve operator dashboard information.");
      }

      const dashboardResult: DashboardResponse =
        await dashboardResponse.json();

      if (!dashboardResult.success || !dashboardResult.data) {
        throw new Error(
          dashboardResult.message ||
            "Unable to retrieve operator dashboard information."
        );
      }

      setDashboard(dashboardResult.data);
    } catch (err) {
      console.error("Operator dashboard error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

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

  if (error || !profile || !dashboard) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#FAF9F4] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8E6DC] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5F4EF] text-[#284615]">
            <Activity size={28} />
          </div>

          <h1 className="mt-6 text-2xl font-bold text-[#1B1C19]">
            Dashboard unavailable
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#74796D]">
            {error ||
              "We couldn't retrieve your dashboard information. Please try again."}
          </p>

          <button
            type="button"
            onClick={() => void loadDashboard()}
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

  const firstName = profile.name.trim().split(/\s+/)[0] || "there";
  const statistics = dashboard.statistics;
  const monthlyCollections = dashboard.charts.monthlyCollections || [];
  const categoryDistribution = dashboard.charts.categoryDistribution || [];
  const recentRequests = dashboard.recentRequests || [];

  const maxMonthlyRequests = Math.max(
    ...monthlyCollections.map((item) => item.requestCount),
    1
  );

  const maxMonthlyWeight = Math.max(
    ...monthlyCollections.map((item) => item.collectedWeightKg),
    1
  );

  const maxCategoryWeight = Math.max(
    ...categoryDistribution.map((item) => item.collectedWeightKg),
    1
  );

  const summaryCards = [
    {
      label: "Total Assigned",
      value: formatNumber(statistics.totalAssigned),
      description: "Requests assigned to you",
      icon: PackageCheck,
    },
    {
      label: "New Assigned",
      value: formatNumber(statistics.newAssigned),
      description: "Waiting for your action",
      icon: Clock3,
    },
    {
      label: "Scheduled Pickups",
      value: formatNumber(statistics.scheduledPickups),
      description: "Confirmed collection schedules",
      icon: CalendarDays,
    },
    {
      label: "Collected Requests",
      value: formatNumber(statistics.collectedRequests),
      description: "Waste collection recorded",
      icon: Truck,
    },
    {
      label: "Completed Requests",
      value: formatNumber(statistics.completedRequests),
      description: "Successfully processed",
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#1B1C19]">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col border-r border-[#E8E6DC] bg-white px-5 py-7 lg:flex">
          <Link href="/" className="flex items-center gap-3 px-2">
            <Image
              src="/images/ecocycle-logo.png"
              alt="EcoCycle logo"
              width={44}
              height={44}
              priority
              className="h-11 w-11 object-contain"
            />

            <span className="text-xl font-extrabold tracking-tight text-[#284615]">
              EcoCycle
            </span>
          </Link>

          <div className="mt-12 mb-3">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#929589]">
              Operator Workspace
            </p>

            <nav className="space-y-1.5">
              {navigationItems.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      item.active
                        ? "bg-[#284615] text-white shadow-sm"
                        : "text-[#62685A] hover:bg-[#F5F4EF] hover:text-[#284615]"
                    }`}
                  >
                    <Icon size={18} />
                    {item.label}

                    {item.active && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto">
            <div className="rounded-2xl bg-[#F5F4EF] p-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6EBDD] text-[#284615]">
                <Leaf size={19} />
              </div>

              <p className="mt-3 text-sm font-bold text-[#284615]">
                Every pickup makes a difference.
              </p>

              <p className="mt-1 text-xs leading-5 text-[#74796D]">
                Collect responsibly and help build cleaner communities.
              </p>
            </div>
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
                className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-white px-5 py-7 shadow-2xl lg:hidden"
              >
                <div className="flex items-center justify-between">
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3"
                  >
                    <Image
                      src="/images/ecocycle-logo.png"
                      alt="EcoCycle logo"
                      width={44}
                      height={44}
                      className="h-11 w-11 object-contain"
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

                <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#929589]">
                  Operator Workspace
                </p>

                <nav className="space-y-1.5">
                  {navigationItems.map((item) => {
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                          item.active
                            ? "bg-[#284615] text-white"
                            : "text-[#62685A] hover:bg-[#F5F4EF]"
                        }`}
                      >
                        <Icon size={18} />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          {/* Top header */}
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E8E6DC] bg-[#FAF9F4]/95 px-5 backdrop-blur-md md:px-8">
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
                <p className="text-lg font-bold text-[#1B1C19]">
                  Operator Dashboard
                </p>

                <p className="hidden text-xs text-[#74796D] sm:block">
                  Manage your assigned collections and daily activity
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(!notificationsOpen);
                    setProfileMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E6DC] bg-white text-[#556349] transition hover:border-[#C8D0BE] hover:text-[#284615]"
                >
                  <Bell size={19} />
                </button>

                <AnimatePresence>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-14 z-50 w-[min(320px,calc(100vw-40px))] rounded-2xl border border-[#E8E6DC] bg-white p-4 shadow-xl"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-[#1B1C19]">
                          Notifications
                        </h3>

                        <span className="rounded-full bg-[#F5F4EF] px-2.5 py-1 text-[10px] font-semibold text-[#74796D]">
                          Updates
                        </span>
                      </div>

                      <div className="py-8 text-center">
                        <Bell
                          size={25}
                          className="mx-auto text-[#A3A797]"
                        />

                        <p className="mt-3 text-sm font-semibold text-[#556349]">
                          No notifications available
                        </p>

                        <p className="mt-1 text-xs text-[#929589]">
                          New assignment updates will appear here.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Profile dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(!profileMenuOpen);
                    setNotificationsOpen(false);
                  }}
                  aria-expanded={profileMenuOpen}
                  aria-label="Open profile menu"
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

                    <p className="text-[10px] capitalize text-[#74796D]">
                      Operator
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
                      </div>

                      <Link
                        href="/operator/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#556349] hover:bg-[#F5F4EF]"
                      >
                        <UserRound size={16} />
                        My Profile
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#9A4B35] hover:bg-[#FBF0EC]"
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

          <div className="mx-auto max-w-[1500px] space-y-8 px-5 py-8 md:px-8 md:py-10">
            {/* Welcome banner */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45 }}
              className="relative isolate overflow-hidden rounded-[24px] bg-[#284615] px-6 py-6 text-white shadow-sm sm:px-8 sm:py-7 lg:px-10"
            >
              <div className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full border-[38px] border-white/[0.06]" />

              <div className="pointer-events-none absolute -bottom-32 right-44 -z-10 h-64 w-64 rounded-full bg-white/[0.04]" />

              <div className="relative max-w-2xl">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#E4EBD9]">
                  <Leaf size={13} />
                  OPERATOR WORKSPACE
                </div>

                <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[36px]">
                  {getGreeting()}, {firstName}!
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-white/75">
                  Welcome to your EcoCycle workspace. Review your assigned
                  collection requests, organize pickup schedules, record
                  collected waste, and help create a cleaner community.
                </p>

                <Link
                  href="/operator/requests"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F5F4EF] px-5 py-3 text-sm font-bold text-[#284615] shadow-sm transition hover:-translate-y-0.5 hover:bg-white"
                >
                  View Assigned Requests
                  <ArrowRight size={16} />
                </Link>
              </div>
            </motion.section>

            {/* Summary cards */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45, delay: 0.08 }}
            >
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7D856F]">
                    COLLECTION ACTIVITY
                  </p>

                  <h2 className="mt-1 text-xl font-bold text-[#1B1C19] sm:text-2xl">
                    Your work summary
                  </h2>
                </div>

                <p className="text-xs text-[#929589]">
                  Based on your assigned requests
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {summaryCards.map((card, index) => {
                  const Icon = card.icon;

                  return (
                    <motion.div
                      key={card.label}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.35,
                        delay: 0.12 + index * 0.06,
                      }}
                      className="group rounded-2xl border border-[#E8E6DC] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-[#C8D0BE] hover:shadow-lg hover:shadow-[#284615]/[0.05]"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615] transition group-hover:bg-[#284615] group-hover:text-white">
                          <Icon size={20} />
                        </div>

                        <span className="rounded-full bg-[#F5F4EF] px-2.5 py-1 text-[10px] font-semibold text-[#74796D]">
                          Live data
                        </span>
                      </div>

                      <p className="mt-5 text-sm font-medium text-[#74796D]">
                        {card.label}
                      </p>

                      <p className="mt-1 text-3xl font-extrabold tracking-tight text-[#1B1C19]">
                        {card.value}
                      </p>

                      <p className="mt-1 text-xs text-[#929589]">
                        {card.description}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </motion.section>

            {/* Total collected weight */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.4, delay: 0.15 }}
              className="relative overflow-hidden rounded-2xl border border-[#DCE2D5] bg-[#F0F2EB] p-6 sm:p-7"
            >
              <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[26px] border-[#284615]/[0.05]" />

              <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#68745D]">
                    YOUR COLLECTION CONTRIBUTION
                  </p>

                  <h2 className="mt-2 text-lg font-bold text-[#284615]">
                    Total waste collected
                  </h2>

                  <p className="mt-1 text-sm text-[#68745D]">
                    Actual recorded collection weight across your assignments.
                  </p>

                  <p className="mt-4 text-4xl font-extrabold tracking-tight text-[#284615] sm:text-5xl">
                    {formatNumber(statistics.totalCollectedWeightKg)}
                    <span className="ml-2 text-lg font-bold">kg</span>
                  </p>
                </div>

                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-[#45652E] shadow-sm">
                  <Weight size={30} />
                </div>
              </div>
            </motion.section>

            {/* Charts */}
            <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {/* Monthly collection chart */}
              <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                transition={{ duration: 0.4, delay: 0.18 }}
                className="rounded-2xl border border-[#E8E6DC] bg-white p-6"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                    <Activity size={19} />
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-[#1B1C19]">
                      Collection statistics
                    </h2>

                    <p className="text-xs text-[#929589]">
                      Monthly request activity and actual collected weight
                    </p>
                  </div>
                </div>

                {monthlyCollections.length > 0 ? (
                  <>
                    <div className="mt-8 flex h-56 items-end justify-between gap-2 border-b border-[#EEEDE6] px-1 sm:gap-3">
                      {monthlyCollections.map((item, index) => {
                        const requestHeight =
                          item.requestCount > 0
                            ? Math.max(
                                (item.requestCount / maxMonthlyRequests) * 100,
                                7
                              )
                            : 0;

                        const weightHeight =
                          item.collectedWeightKg > 0
                            ? Math.max(
                                (item.collectedWeightKg / maxMonthlyWeight) *
                                  100,
                                7
                              )
                            : 0;

                        return (
                          <div
                            key={`${item.year}-${item.month}-${index}`}
                            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                          >
                            <div className="flex h-[75%] w-full items-end justify-center gap-1">
                              <div className="flex h-full w-full max-w-12 items-end justify-center">
                                <div
                                  title={`${item.requestCount} collected requests`}
                                  className="w-full rounded-t-md bg-[#78945F] transition-all duration-500 hover:bg-[#284615]"
                                  style={{ height: `${requestHeight}%` }}
                                />
                              </div>

                              <div className="flex h-full w-full max-w-12 items-end justify-center">
                                <div
                                  title={`${formatNumber(item.collectedWeightKg)} kg collected`}
                                  className="w-full rounded-t-md bg-[#D5A64D] transition-all duration-500 hover:bg-[#B68A35]"
                                  style={{ height: `${weightHeight}%` }}
                                />
                              </div>
                            </div>

                            <span className="mb-2 text-[10px] font-semibold text-[#858A7D]">
                              {item.month}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#78945F]" />
                        <span className="text-xs text-[#74796D]">
                          Collected requests
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#D5A64D]" />
                        <span className="text-xs text-[#74796D]">
                          Collected weight
                        </span>
                      </div>

                      <span className="ml-auto text-xs font-semibold text-[#556349]">
                        Last 6 months
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-[#F7F7F2] p-3">
                        <p className="text-xs text-[#858A7D]">
                          Total requests
                        </p>

                        <p className="mt-1 text-lg font-bold text-[#284615]">
                          {formatNumber(
                            monthlyCollections.reduce(
                              (sum, item) => sum + item.requestCount,
                              0
                            )
                          )}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#F7F7F2] p-3">
                        <p className="text-xs text-[#858A7D]">
                          Collected weight
                        </p>

                        <p className="mt-1 text-lg font-bold text-[#284615]">
                          {formatNumber(
                            monthlyCollections.reduce(
                              (sum, item) =>
                                sum + item.collectedWeightKg,
                              0
                            )
                          )}{" "}
                          kg
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="mt-8 rounded-2xl bg-[#F7F7F2] px-5 py-12 text-center">
                    <Activity
                      size={27}
                      className="mx-auto text-[#929589]"
                    />

                    <p className="mt-3 text-sm font-bold text-[#556349]">
                      No collection statistics yet
                    </p>

                    <p className="mt-1 text-xs text-[#929589]">
                      Your monthly activity will appear here after collections.
                    </p>
                  </div>
                )}
              </motion.div>

              {/* Category distribution */}
              <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                transition={{ duration: 0.4, delay: 0.22 }}
                className="rounded-2xl border border-[#E8E6DC] bg-white p-6"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                    <Recycle size={19} />
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-[#1B1C19]">
                      Waste category distribution
                    </h2>

                    <p className="text-xs text-[#929589]">
                      Actual collected weight by category
                    </p>
                  </div>
                </div>

                {categoryDistribution.length > 0 ? (
                  <div className="mt-8 space-y-6">
                    {categoryDistribution.map((category, index) => {
                      const percentage =
                        (category.collectedWeightKg / maxCategoryWeight) *
                        100;

                      return (
                        <div key={`${category.categoryName}-${index}`}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[#3D4934]">
                                {category.categoryName}
                              </p>

                              <p className="mt-0.5 text-[11px] text-[#929589]">
                                {category.requestCount} collected item
                                {category.requestCount !== 1 ? "s" : ""}
                              </p>
                            </div>

                            <p className="shrink-0 text-sm font-bold text-[#284615]">
                              {formatNumber(category.collectedWeightKg)} kg
                            </p>
                          </div>

                          <div className="h-2.5 overflow-hidden rounded-full bg-[#F0F0E9]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${percentage}%` }}
                              transition={{
                                duration: 0.7,
                                delay: index * 0.08,
                              }}
                              className="h-full rounded-full bg-[#78945F]"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-8 rounded-2xl bg-[#F7F7F2] px-5 py-12 text-center">
                    <Recycle
                      size={27}
                      className="mx-auto text-[#929589]"
                    />

                    <p className="mt-3 text-sm font-bold text-[#556349]">
                      No category data available
                    </p>

                    <p className="mt-1 text-xs text-[#929589]">
                      Waste distribution will appear after recording collections.
                    </p>
                  </div>
                )}

                {categoryDistribution.length > 0 && (
                  <div className="mt-7 rounded-xl bg-[#F7F7F2] p-4">
                    <p className="text-xs text-[#858A7D]">
                      Categories collected
                    </p>

                    <p className="mt-1 text-xl font-extrabold text-[#284615]">
                      {categoryDistribution.length}
                    </p>
                  </div>
                )}
              </motion.div>
            </section>

            {/* Assigned request status overview */}
            <section className="grid grid-cols-1 gap-6 xl:grid-cols-5">
              <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                transition={{ duration: 0.4, delay: 0.15 }}
                className="rounded-2xl border border-[#E8E6DC] bg-white p-6 xl:col-span-2"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                    <Activity size={19} />
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-[#1B1C19]">
                      Assignment overview
                    </h2>

                    <p className="text-xs text-[#929589]">
                      Your current workload
                    </p>
                  </div>
                </div>

                <div className="mt-7 space-y-5">
                  {[
                    {
                      label: "New assigned",
                      value: statistics.newAssigned,
                      color: "bg-[#78945F]",
                    },
                    {
                      label: "Scheduled pickups",
                      value: statistics.scheduledPickups,
                      color: "bg-[#D5A64D]",
                    },
                    {
                      label: "Collected",
                      value: statistics.collectedRequests,
                      color: "bg-[#8D80B5]",
                    },
                    {
                      label: "Completed",
                      value: statistics.completedRequests,
                      color: "bg-[#4F875A]",
                    },
                  ].map((item) => {
                    const percentage =
                      statistics.totalAssigned > 0
                        ? (item.value / statistics.totalAssigned) * 100
                        : 0;

                    return (
                      <div key={item.label}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-[#62685A]">
                            {item.label}
                          </span>

                          <span className="text-xs font-bold text-[#284615]">
                            {item.value}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-[#F0F0E9]">
                          <div
                            className={`h-full rounded-full ${item.color}`}
                            style={{
                              width: `${Math.min(percentage, 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Link
                  href="/operator/requests"
                  className="mt-7 flex items-center justify-center gap-2 rounded-xl border border-[#DCE2D5] px-4 py-3 text-sm font-semibold text-[#284615] transition hover:bg-[#F0F2EB]"
                >
                  Manage assignments
                  <ArrowRight size={16} />
                </Link>
              </motion.div>

              {/* Recent requests */}
              <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                transition={{ duration: 0.4, delay: 0.22 }}
                className="rounded-2xl border border-[#E8E6DC] bg-white p-6 xl:col-span-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#1B1C19]">
                      Recent assigned requests
                    </h2>

                    <p className="mt-1 text-xs text-[#929589]">
                      Your latest assigned collection activities
                    </p>
                  </div>

                  <Link
                    href="/operator/requests"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#45652E] transition hover:text-[#284615]"
                  >
                    View all
                    <ArrowRight size={14} />
                  </Link>
                </div>

                {recentRequests.length > 0 ? (
                  <div className="mt-6 space-y-3">
                    {recentRequests.map((request) => (
                      <Link
                        key={request.id}
                        href={`/operator/requests/${request.id}`}
                        className="group block rounded-xl border border-[#EEEDE6] p-4 transition hover:border-[#C8D0BE] hover:bg-[#FAFAF6]"
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#35412E] transition group-hover:text-[#284615]">
                              {request.requestNumber}
                            </p>

                            <p className="mt-1 truncate text-xs text-[#858A7D]">
                              {getAddress(request.address)}
                            </p>

                            <p className="mt-2 truncate text-xs text-[#74796D]">
                              {getRequestCategories(request)}
                            </p>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${getStatusStyle(
                                request.status
                              )}`}
                            >
                              {formatStatus(request.status)}
                            </span>

                            <span className="text-[11px] font-semibold text-[#74796D]">
                              {hasActualCollectedWeight(request)
                                ? `${formatNumber(getRequestWeight(request))} kg collected`
                                : `Pickup: ${formatDate(
                                    request.scheduledDate ||
                                      request.preferredDate
                                  )}`}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-2xl bg-[#F7F7F2] px-5 py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#556349]">
                      <Truck size={22} />
                    </div>

                    <p className="mt-4 text-sm font-bold text-[#3D4934]">
                      No assigned requests yet
                    </p>

                    <p className="mx-auto mt-1 max-w-[260px] text-xs leading-5 text-[#929589]">
                      Collection requests assigned by the Admin will appear here.
                    </p>
                  </div>
                )}
              </motion.div>
            </section>

            {/* Operator account and quick links */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#E8E6DC] bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7D856F]">
                      ACCOUNT
                    </p>

                    <h2 className="mt-1 text-lg font-bold text-[#1B1C19]">
                      Your operator profile
                    </h2>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                    <UserRound size={19} />
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E6EBDD] text-sm font-bold text-[#284615]">
                    {profile.image ? (
                      <img
                        src={profile.image}
                        alt={`${profile.name}'s profile`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(profile.name)
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#1B1C19]">
                      {profile.name}
                    </p>

                    <p className="truncate text-xs text-[#74796D]">
                      {profile.email}
                    </p>

                    <span className="mt-1 inline-flex rounded-full bg-[#EDF2E8] px-2.5 py-1 text-[10px] font-bold capitalize text-[#45652E]">
                      {profile.role || "Operator"}
                    </span>
                  </div>
                </div>

                <div className="mt-5 space-y-3 border-t border-[#EEEDE6] pt-5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-[#858A7D]">Phone number</span>

                    <span className="font-medium text-[#3D4934]">
                      {profile.phone || "Not added"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-[#858A7D]">Account type</span>

                    <span className="font-medium capitalize text-[#3D4934]">
                      {profile.role || "Operator"}
                    </span>
                  </div>
                </div>

                <Link
                  href="/operator/profile"
                  className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-[#DCE2D5] px-4 py-3 text-sm font-semibold text-[#284615] transition hover:bg-[#F0F2EB]"
                >
                  Manage profile
                  <ArrowRight size={16} />
                </Link>
              </div>

              {/* Quick links */}
              <div className="rounded-2xl border border-[#E8E6DC] bg-white p-6">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7D856F]">
                  WORKSPACE
                </p>

                <h2 className="mt-1 text-lg font-bold text-[#1B1C19]">
                  Manage your work
                </h2>

                <p className="mt-2 text-sm leading-6 text-[#74796D]">
                  Access your assignments and record recycling information
                  to keep the collection process moving.
                </p>

                <div className="mt-6 space-y-3">
                  <Link
                    href="/operator/requests"
                    className="group flex items-center justify-between rounded-xl border border-[#EEEDE6] p-4 transition hover:border-[#C8D0BE] hover:bg-[#FAFAF6]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                        <Truck size={19} />
                      </div>

                      <div>
                        <p className="text-sm font-bold text-[#35412E]">
                          Assigned Requests
                        </p>

                        <p className="mt-0.5 text-xs text-[#929589]">
                          View and manage pickups
                        </p>
                      </div>
                    </div>

                    <ArrowRight
                      size={17}
                      className="text-[#929589] transition group-hover:translate-x-1 group-hover:text-[#284615]"
                    />
                  </Link>

                  <Link
                    href="/operator/recycling"
                    className="group flex items-center justify-between rounded-xl border border-[#EEEDE6] p-4 transition hover:border-[#C8D0BE] hover:bg-[#FAFAF6]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                        <Recycle size={19} />
                      </div>

                      <div>
                        <p className="text-sm font-bold text-[#35412E]">
                          Recycling Management
                        </p>

                        <p className="mt-0.5 text-xs text-[#929589]">
                          Manage waste processing
                        </p>
                      </div>
                    </div>

                    <ArrowRight
                      size={17}
                      className="text-[#929589] transition group-hover:translate-x-1 group-hover:text-[#284615]"
                    />
                  </Link>
                </div>
              </div>
            </section>

            
                        <footer className="grid grid-cols-1 items-center gap-3 border-t border-[#E8E6DC] pb-3 pt-5 text-center text-[11px] font-normal text-[#929589] sm:grid-cols-3">
              <div className="hidden sm:block" />
            
              <p className="text-center">
                © {new Date().getFullYear()} EcoCycle. Building a cleaner tomorrow,
                together.
              </p>
            
              <div className="flex justify-center sm:justify-end">
                <Link
                  href="/"
                  className="text-[11px] font-normal text-[#929589] transition-colors hover:text-[#556349]"
                >
                  Public Website
                </Link>
              </div>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
