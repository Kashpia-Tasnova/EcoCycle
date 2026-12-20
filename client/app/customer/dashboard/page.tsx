
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  CreditCard,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  PackageCheck,
  Recycle,
  Truck,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

interface CustomerProfile {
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
  data: CustomerProfile;
}

const navigationItems = [
  {
    label: "Overview",
    href: "/customer/dashboard",
    icon: LayoutDashboard,
    active: true,
  },
  {
    label: "Request Pickup",
    href: "/customer/dashboard/request-pickup",
    icon: Truck,
    active: false,
  },
  {
    label: "My Requests",
    href: "/customer/dashboard/requests",
    icon: PackageCheck,
    active: false,
  },
  {
    label: "Payment History",
    href: "/customer/dashboard/payments",
    icon: Wallet,
    active: false,
  },
  {
    label: "My Profile",
    href: "/customer/dashboard/profile",
    icon: UserRound,
    active: false,
  },
];

const summaryCards = [
  {
    label: "Total Requests",
    value: "—",
    description: "Your collection requests",
    icon: PackageCheck,
  },
  {
    label: "Pending Requests",
    value: "—",
    description: "Waiting for processing",
    icon: Clock3,
  },
  {
    label: "Scheduled Pickups",
    value: "—",
    description: "Upcoming collections",
    icon: CalendarDays,
  },
  {
    label: "Completed",
    value: "—",
    description: "Successfully collected",
    icon: CheckCircle2,
  },
  {
    label: "Waste Collected",
    value: "—",
    description: "Total collected weight",
    icon: Recycle,
  },
  {
    label: "Total Paid",
    value: "—",
    description: "Your payment summary",
    icon: CreditCard,
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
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

function DashboardSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-[#FAF9F4] p-5 md:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="h-10 w-64 rounded-xl bg-[#E9E8DF]" />
        <div className="h-40 rounded-3xl bg-[#E9E8DF]" />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-36 rounded-2xl bg-[#E9E8DF]"
            />
          ))}
        </div>

        <div className="h-72 rounded-3xl bg-[#E9E8DF]" />
      </div>
    </div>
  );
}

export default function CustomerDashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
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

      if (result.data.role === "admin") {
        router.replace("/admin/dashboard");
        return;
      }

      if (result.data.role === "operator") {
        router.replace("/operator/dashboard");
        return;
      }

      setProfile(result.data);
    } catch (err) {
      console.error("Customer dashboard profile error:", err);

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
    void loadProfile();
  }, [loadProfile]);

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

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
      <div className="flex min-h-[70vh] items-center justify-center bg-[#FAF9F4] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8E6DC] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5F4EF] text-[#284615]">
            <Activity size={28} />
          </div>

          <h1 className="mt-6 font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-bold text-[#1B1C19]">
            Dashboard unavailable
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

  const firstName = profile.name.trim().split(/\s+/)[0] || "there";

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

            <span className="font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-extrabold tracking-tight text-[#284615]">
              EcoCycle
            </span>
          </Link>

          <div className="mt-12 mb-3">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#929589]">
              Workspace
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
                Small actions, greener communities.
              </p>

              <p className="mt-1 text-xs leading-5 text-[#74796D]">
                Manage your waste responsibly with EcoCycle.
              </p>
            </div>

            {/* Back button */}
            <button
              type="button"
              onClick={handleBack}
              className="mb-2 mt-5 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#556349] transition hover:bg-[#F0F2EB] hover:text-[#284615]"
            >
              <ArrowLeft size={18} />
              Back
            </button>

            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#62685A] transition hover:bg-[#F5F4EF] hover:text-[#284615]"
            >
              <ArrowDownRight size={18} />
              Public Website
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#9A4B35] transition hover:bg-[#FBF0EC]"
            >
              <LogOut size={18} />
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
                className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-white px-5 py-7 shadow-2xl lg:hidden"
              >
                <div className="flex items-center justify-between">
                  <Link href="/" className="flex items-center gap-3">
                    <Image
                      src="/images/ecocycle-logo.png"
                      alt="EcoCycle logo"
                      width={44}
                      height={44}
                      priority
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
                  Workspace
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

                <div className="mt-auto space-y-2">
                  {/* Back button */}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleBack();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#556349] transition hover:bg-[#F0F2EB] hover:text-[#284615]"
                  >
                    <ArrowLeft size={18} />
                    Back
                  </button>

                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#62685A] hover:bg-[#F5F4EF]"
                  >
                    <ArrowDownRight size={18} />
                    Public Website
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#9A4B35] hover:bg-[#FBF0EC]"
                  >
                    <LogOut size={18} />
                    Log out
                  </button>
                </div>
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
                <p className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                  Dashboard Overview
                </p>

                <p className="hidden text-xs text-[#74796D] sm:block">
                  Your personal EcoCycle workspace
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
                          0 new
                        </span>
                      </div>

                      <div className="py-8 text-center">
                        <Bell
                          size={25}
                          className="mx-auto text-[#A3A797]"
                        />

                        <p className="mt-3 text-sm font-semibold text-[#556349]">
                          You're all caught up
                        </p>

                        <p className="mt-1 text-xs text-[#929589]">
                          New updates will appear here.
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
                      Customer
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
                        href="/customer/dashboard/profile"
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
                  YOUR SUSTAINABLE JOURNEY
                </div>

                <h1 className="font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[36px]">
                  {getGreeting()}, {firstName}!
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-white/75">
                  Welcome to your EcoCycle dashboard. Keep track of your
                  collection requests, manage your pickups, and make every
                  contribution count toward a cleaner community.
                </p>

                <Link
                  href="/customer/dashboard/request-pickup"
                  className="mt-5 inline-flex items-center rounded-xl bg-[#F5F4EF] px-5 py-3 text-sm font-bold text-[#284615] shadow-sm transition hover:-translate-y-0.5 hover:bg-white"
                >
                  Request Waste Pickup
                </Link>
              </div>
            </motion.section>

            {/* Summary */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45, delay: 0.08 }}
            >
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7D856F]">
                    YOUR ACTIVITY
                  </p>

                  <h2 className="mt-1 font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-bold text-[#1B1C19] sm:text-2xl">
                    Your collection summary
                  </h2>
                </div>

                <p className="text-xs text-[#929589]">
                  Your activity overview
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

                        <span className="rounded-full bg-[#F5F4EF] px-2.5 py-1 text-[10px] font-semibold text-[#929589]">
                          Coming soon
                        </span>
                      </div>

                      <p className="mt-5 text-sm font-medium text-[#74796D]">
                        {card.label}
                      </p>

                      <p className="mt-1 font-[family-name:var(--font-plus-jakarta-sans)] text-3xl font-extrabold tracking-tight text-[#1B1C19]">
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

            {/* Request status and recent activity */}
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
                    <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-base font-bold text-[#1B1C19]">
                      Request status
                    </h2>

                    <p className="text-xs text-[#929589]">
                      Overview of your pickups
                    </p>
                  </div>
                </div>

                <div className="mt-8 rounded-2xl bg-[#F7F7F2] px-5 py-8 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E6EBDD] text-[#284615]">
                    <PackageCheck size={25} />
                  </div>

                  <p className="mt-4 text-sm font-bold text-[#3D4934]">
                    No request activity yet
                  </p>

                  <p className="mx-auto mt-2 max-w-[240px] text-xs leading-5 text-[#858A7D]">
                    Once you submit a waste collection request, its status
                    and progress will appear here.
                  </p>
                </div>

                <Link
                  href="/customer/dashboard/request-pickup"
                  className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-[#DCE2D5] px-4 py-3 text-sm font-semibold text-[#284615] transition hover:bg-[#F0F2EB]"
                >
                  Create your first request
                  <ArrowRight size={16} />
                </Link>
              </motion.div>

              <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                transition={{ duration: 0.4, delay: 0.22 }}
                className="rounded-2xl border border-[#E8E6DC] bg-white p-6 xl:col-span-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-base font-bold text-[#1B1C19]">
                      Recent collection requests
                    </h2>

                    <p className="mt-1 text-xs text-[#929589]">
                      Track your latest waste collection activity
                    </p>
                  </div>

                  <Link
                    href="/customer/dashboard/requests"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#45652E] transition hover:text-[#284615]"
                  >
                    View all
                    <ArrowRight size={14} />
                  </Link>
                </div>

                <div className="mt-6 overflow-hidden rounded-xl border border-[#EEEDE6]">
                  <div className="hidden grid-cols-5 gap-3 bg-[#F7F7F2] px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-[#858A7D] md:grid">
                    <span>Request</span>
                    <span>Category</span>
                    <span>Weight</span>
                    <span>Payment</span>
                    <span>Status</span>
                  </div>

                  <div className="px-5 py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#556349]">
                      <Truck size={22} />
                    </div>

                    <p className="mt-4 text-sm font-bold text-[#3D4934]">
                      No collection requests found
                    </p>

                    <p className="mt-1 text-xs text-[#929589]">
                      Your submitted requests will appear here.
                    </p>
                  </div>
                </div>
              </motion.div>
            </section>

            {/* Account and quick links */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#E8E6DC] bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7D856F]">
                      ACCOUNT
                    </p>

                    <h2 className="mt-1 font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                      Your account
                    </h2>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                    <UserRound size={19} />
                  </div>
                </div>

                {/* Smaller account profile image */}
                <div className="mt-6 flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E6EBDD] text-sm font-bold text-[#284615]">
                    {profile.image ? (
                      <img
                        src={profile.image}
                        alt={`${profile.name}'s profile`}
                        className="h-full w-full object-cover"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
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
                      {profile.role || "Customer"}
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
                      {profile.role || "Customer"}
                    </span>
                  </div>
                </div>

                <Link
                  href="/customer/dashboard/profile"
                  className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-[#DCE2D5] px-4 py-3 text-sm font-semibold text-[#284615] transition hover:bg-[#F0F2EB]"
                >
                  Manage profile
                  <ArrowRight size={16} />
                </Link>
              </div>

              {/* Explore EcoCycle */}
              <div className="rounded-2xl border border-[#E8E6DC] bg-white p-6">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7D856F]">
                  GET STARTED
                </p>

                <h2 className="mt-1 font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                  Explore EcoCycle
                </h2>

                <p className="mt-2 text-sm leading-6 text-[#74796D]">
                  Discover how our services make responsible waste
                  management easier for your home and community.
                </p>

                <div className="mt-6 space-y-3">
                  <Link
                    href="/services"
                    className="group flex items-center justify-between rounded-xl border border-[#EEEDE6] p-4 transition hover:border-[#C8D0BE] hover:bg-[#FAFAF6]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                        <Truck size={19} />
                      </div>

                      <div>
                        <p className="text-sm font-bold text-[#35412E]">
                          Our Services
                        </p>

                        <p className="mt-0.5 text-xs text-[#929589]">
                          Explore collection services
                        </p>
                      </div>
                    </div>

                    <ArrowRight
                      size={17}
                      className="text-[#929589] transition group-hover:translate-x-1 group-hover:text-[#284615]"
                    />
                  </Link>

                  <Link
                    href="/waste-categories"
                    className="group flex items-center justify-between rounded-xl border border-[#EEEDE6] p-4 transition hover:border-[#C8D0BE] hover:bg-[#FAFAF6]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                        <Recycle size={19} />
                      </div>

                      <div>
                        <p className="text-sm font-bold text-[#35412E]">
                          Waste Categories
                        </p>

                        <p className="mt-0.5 text-xs text-[#929589]">
                          Learn how to sort your waste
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

            {/* Closing message */}
            <section className="overflow-hidden rounded-2xl border border-[#DCE2D5] bg-[#F0F2EB] px-6 py-7 sm:px-8">
              <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#45652E]">
                    <Leaf size={21} />
                  </div>

                  <div>
                    <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-base font-bold text-[#284615]">
                      Every responsible action makes a difference.
                    </h2>

                    <p className="mt-1 max-w-xl text-sm leading-6 text-[#68745D]">
                      Thank you for being part of a cleaner, more
                      sustainable community. Let's make every pickup count.
                    </p>
                  </div>
                </div>

                <Link
                  href="/about-us"
                  className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-[#284615] transition hover:gap-3"
                >
                  About EcoCycle
                  <ArrowRight size={16} />
                </Link>
              </div>
            </section>

            <footer className="pb-3 pt-1 text-center text-xs text-[#929589]">
              © {new Date().getFullYear()} EcoCycle. Building a cleaner
              tomorrow, together.
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
