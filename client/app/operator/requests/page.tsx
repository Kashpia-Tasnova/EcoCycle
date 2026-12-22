
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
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
  Search,
  SlidersHorizontal,
  Truck,
  UserRound,
  Weight,
  X,
  MapPin,
  Phone,
  Mail,
  RefreshCw,
  ClipboardList,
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

interface RequestItem {
  categoryId?: string;
  categoryName?: string;
  estimatedWeightKg?: number;
  actualWeightKg?: number;
  unitPrice?: number;
  estimatedFee?: number;
  description?: string;
  imageUrl?: string;
}

interface RequestCustomer {
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
  image?: string | null;
}

interface RequestAddress {
  street?: string;
  area?: string;
  city?: string;
  postalCode?: string;
  additionalDetails?: string;
}

interface AssignedRequest {
  _id: string;
  requestNumber: string;
  customerId: string;
  customer?: RequestCustomer | null;
  operatorId: string;
  items?: RequestItem[];
  categoryName?: string;
  estimatedWeightKg?: number;
  actualWeightKg?: number;
  estimatedFee?: number;
  finalFee?: number;
  address?: RequestAddress;
  preferredDate?: string | Date;
  preferredTimeSlot?: string;
  scheduledDate?: string | Date;
  collectionDate?: string | Date;
  status: string;
  paymentStatus?: string;
  description?: string;
  imageUrl?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

interface RequestsResponse {
  success: boolean;
  message?: string;
  data: AssignedRequest[];
  total: number;
}

const navigationItems = [
  {
    label: "Overview",
    href: "/operator/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "My Assigned Requests",
    href: "/operator/requests",
    icon: PackageCheck,
    active: true,
  },
  {
    label: "Recycling Management",
    href: "/operator/recycling",
    icon: Recycle,
  },
  {
    label: "My Profile",
    href: "/operator/profile",
    icon: UserRound,
  },
];

const statusOptions = [
  { label: "All statuses", value: "ALL" },
  { label: "Approved", value: "APPROVED" },
  { label: "Scheduled", value: "SCHEDULED" },
  { label: "Collected", value: "COLLECTED" },
  { label: "Awaiting payment", value: "AWAITING_PAYMENT" },
  { label: "Paid", value: "PAID" },
  { label: "Completed", value: "COMPLETED" },
];

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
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

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function getStatusStyle(status: string) {
  switch (status) {
    case "APPROVED":
      return "border-blue-100 bg-blue-50 text-blue-700";
    case "SCHEDULED":
      return "border-amber-100 bg-amber-50 text-amber-700";
    case "COLLECTED":
      return "border-purple-100 bg-purple-50 text-purple-700";
    case "AWAITING_PAYMENT":
      return "border-orange-100 bg-orange-50 text-orange-700";
    case "PAID":
      return "border-emerald-100 bg-emerald-50 text-emerald-700";
    case "COMPLETED":
      return "border-[#DCE7D3] bg-[#EDF2E8] text-[#45652E]";
    case "REJECTED":
    case "CANCELLED":
      return "border-red-100 bg-red-50 text-red-700";
    default:
      return "border-[#E8E6DC] bg-[#F5F4EF] text-[#74796D]";
  }
}

function getEstimatedWeight(request: AssignedRequest) {
  if (request.items?.length) {
    return request.items.reduce(
      (total, item) =>
        total +
        (typeof item.estimatedWeightKg === "number"
          ? item.estimatedWeightKg
          : 0),
      0
    );
  }

  return request.estimatedWeightKg ?? 0;
}

function getActualWeight(request: AssignedRequest) {
  if (typeof request.actualWeightKg === "number") {
    return request.actualWeightKg;
  }

  if (request.items?.length) {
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

function getCategories(request: AssignedRequest) {
  if (request.items?.length) {
    return request.items
      .map((item) => item.categoryName)
      .filter(Boolean)
      .join(", ");
  }

  return request.categoryName || "Not specified";
}

function getAddress(address?: RequestAddress) {
  if (!address) return "Address unavailable";

  return [
    address.street,
    address.area,
    address.city,
    address.postalCode,
  ]
    .filter(Boolean)
    .join(", ") || "Address unavailable";
}

function RequestsSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-[#FAF9F4] p-5 md:p-8">
      <div className="mx-auto max-w-7xl space-y-7">
        <div className="h-9 w-64 rounded-xl bg-[#E9E8DF]" />
        <div className="h-32 rounded-3xl bg-[#E9E8DF]" />
        <div className="h-20 rounded-2xl bg-[#E9E8DF]" />

        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-52 rounded-2xl bg-[#E9E8DF]"
          />
        ))}
      </div>
    </div>
  );
}

export default function OperatorAssignedRequestsPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<OperatorProfile | null>(null);
  const [requests, setRequests] = useState<AssignedRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const loadRequests = useCallback(async () => {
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
        router.replace("/dashboard");
        return;
      }

      if (profileResult.data.role !== "operator") {
        router.replace("/login");
        return;
      }

      setProfile(profileResult.data);

      const params = new URLSearchParams();

      params.set("status", selectedStatus);

      if (appliedSearch.trim()) {
        params.set("search", appliedSearch.trim());
      }

      const response = await authenticatedFetch(
        `/api/operators/requests?${params.toString()}`
      );

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to retrieve your assigned requests.");
      }

      const result: RequestsResponse = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error(
          result.message || "Unable to retrieve your assigned requests."
        );
      }

      setRequests(result.data);
    } catch (err) {
      console.error("Operator assigned requests error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading assigned requests."
      );
    } finally {
      setLoading(false);
    }
  }, [router, selectedStatus, appliedSearch]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedSearch(searchInput.trim());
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

  const totalRequests = requests.length;

  const scheduledCount = requests.filter(
    (request) => request.status === "SCHEDULED"
  ).length;

  const activeCount = requests.filter((request) =>
    ["APPROVED", "SCHEDULED"].includes(request.status)
  ).length;

  const collectedCount = requests.filter((request) =>
    ["COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED"].includes(
      request.status
    )
  ).length;

  if (loading && !profile) {
    return <RequestsSkeleton />;
  }

  if (error && !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F4] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8E6DC] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5F4EF] text-[#284615]">
            <Activity size={28} />
          </div>

          <h1 className="mt-6 text-2xl font-bold text-[#1B1C19]">
            Requests unavailable
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#74796D]">
            {error}
          </p>

          <button
            type="button"
            onClick={() => void loadRequests()}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <RequestsSkeleton />;
  }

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

          <div className="mb-3 mt-12">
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

          <div className="mt-auto rounded-2xl bg-[#F5F4EF] p-4">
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
          {/* Header */}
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
                  My Assigned Requests
                </p>

                <p className="hidden text-xs text-[#74796D] sm:block">
                  View and manage your assigned waste collections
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
                      <h3 className="font-bold text-[#1B1C19]">
                        Notifications
                      </h3>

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

          <div className="mx-auto max-w-[1500px] space-y-7 px-5 py-8 md:px-8 md:py-10">
            {/* Page introduction */}
            <section className="relative isolate overflow-hidden rounded-[24px] bg-[#284615] px-6 py-7 text-white shadow-sm sm:px-8 lg:px-10">
              <div className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full border-[38px] border-white/[0.06]" />

              <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
                <div className="max-w-2xl">
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#E4EBD9]">
                    <PackageCheck size={13} />
                    COLLECTION MANAGEMENT
                  </div>

                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Your assigned collections
                  </h1>

                  <p className="mt-3 text-sm leading-6 text-white/75">
                    Review customer pickup requests, check collection
                    information, and manage the progress of your assignments.
                  </p>
                </div>

                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#E4EBD9]">
                  <Truck size={30} />
                </div>
              </div>
            </section>

            {/* Summary */}
            <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              {[
                {
                  label: "Total Requests",
                  value: totalRequests,
                  icon: ClipboardList,
                  color: "bg-[#F0F2EB] text-[#284615]",
                },
                {
                  label: "Active Assignments",
                  value: activeCount,
                  icon: Activity,
                  color: "bg-blue-50 text-blue-700",
                },
                {
                  label: "Scheduled Pickups",
                  value: scheduledCount,
                  icon: CalendarDays,
                  color: "bg-amber-50 text-amber-700",
                },
                {
                  label: "Collected Requests",
                  value: collectedCount,
                  icon: CheckCircle2,
                  color: "bg-purple-50 text-purple-700",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-[#E8E6DC] bg-white p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}
                      >
                        <Icon size={19} />
                      </div>

                      <span className="text-2xl font-extrabold text-[#1B1C19]">
                        {formatNumber(item.value)}
                      </span>
                    </div>

                    <p className="mt-4 text-xs font-semibold text-[#74796D]">
                      {item.label}
                    </p>
                  </div>
                );
              })}
            </section>

            {/* Search and filters */}
            <section className="rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                  <SlidersHorizontal size={19} />
                </div>

                <div>
                  <h2 className="text-base font-bold text-[#1B1C19]">
                    Find your assignments
                  </h2>

                  <p className="text-xs text-[#929589]">
                    Search and filter your assigned collection requests.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleSearch}
                className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px_auto]"
              >
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#929589]"
                  />

                  <input
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search request number, customer or address..."
                    className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] pl-11 pr-4 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A0A395] focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                  />
                </div>

                <select
                  value={selectedStatus}
                  onChange={(event) => setSelectedStatus(event.target.value)}
                  className="h-12 rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 text-sm text-[#3D4934] outline-none transition focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#284615] px-6 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
                >
                  <Search size={16} />
                  Search
                </button>
              </form>

              {(appliedSearch || selectedStatus !== "ALL") && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#929589]">
                    Active filters:
                  </span>

                  {appliedSearch && (
                    <span className="rounded-full bg-[#F0F2EB] px-3 py-1.5 text-[11px] font-semibold text-[#45652E]">
                      Search: {appliedSearch}
                    </span>
                  )}

                  {selectedStatus !== "ALL" && (
                    <span className="rounded-full bg-[#F0F2EB] px-3 py-1.5 text-[11px] font-semibold text-[#45652E]">
                      {formatStatus(selectedStatus)}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setAppliedSearch("");
                      setSelectedStatus("ALL");
                    }}
                    className="ml-1 text-xs font-semibold text-[#9A4B35] transition hover:text-[#783723]"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </section>

            {/* Request list */}
            <section>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7D856F]">
                    YOUR WORKLOAD
                  </p>

                  <h2 className="mt-1 text-xl font-bold text-[#1B1C19] sm:text-2xl">
                    Assigned requests
                  </h2>

                  <p className="mt-1 text-xs text-[#929589]">
                    {requests.length} request{requests.length !== 1 ? "s" : ""} found
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void loadRequests()}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#DCE2D5] bg-white px-4 py-2.5 text-xs font-semibold text-[#45652E] transition hover:bg-[#F0F2EB] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={loading ? "animate-spin" : ""}
                  />
                  Refresh
                </button>
              </div>

              {error && (
                <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4">
                  <p className="text-sm text-red-700">{error}</p>

                  <button
                    type="button"
                    onClick={() => void loadRequests()}
                    className="shrink-0 text-xs font-bold text-red-700 underline"
                  >
                    Retry
                  </button>
                </div>
              )}

              {loading ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-56 animate-pulse rounded-2xl border border-[#E8E6DC] bg-white"
                    />
                  ))}
                </div>
              ) : requests.length > 0 ? (
                <div className="space-y-5">
                  {requests.map((request, index) => (
                    <motion.article
                      key={request._id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: Math.min(index * 0.04, 0.2),
                      }}
                      className="overflow-hidden rounded-2xl border border-[#E8E6DC] bg-white transition hover:border-[#C8D0BE] hover:shadow-lg hover:shadow-[#284615]/[0.04]"
                    >
                      <div className="flex flex-col gap-4 border-b border-[#EEEDE6] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-[#284615]">
                              {request.requestNumber}
                            </span>

                            <span
                              className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${getStatusStyle(
                                request.status
                              )}`}
                            >
                              {formatStatus(request.status)}
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-[#929589]">
                            Submitted {formatDate(request.createdAt)}
                          </p>
                        </div>

                        <Link
                          href={`/operator/requests/${request._id}`}
                          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#284615] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                        >
                          View Details
                          <span aria-hidden="true">→</span>
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 gap-6 p-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
                        {/* Customer */}
                        <div className="min-w-0">
                          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#929589]">
                            CUSTOMER
                          </p>

                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E6EBDD] text-xs font-bold text-[#284615]">
                              {request.customer?.image ? (
                                <img
                                  src={request.customer.image}
                                  alt={request.customer.name || "Customer"}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                getInitials(request.customer?.name || "Customer")
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[#35412E]">
                                {request.customer?.name || "Customer"}
                              </p>

                              <p className="truncate text-xs text-[#929589]">
                                {request.customer?.email || "Email unavailable"}
                              </p>
                            </div>
                          </div>

                          {request.customer?.phone && (
                            <div className="mt-3 flex items-center gap-2 text-xs text-[#74796D]">
                              <Phone size={13} />
                              {request.customer.phone}
                            </div>
                          )}

                          {request.customer?.email && (
                            <div className="mt-2 flex items-center gap-2 text-xs text-[#74796D]">
                              <Mail size={13} />
                              <span className="truncate">
                                {request.customer.email}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Pickup information */}
                        <div className="min-w-0">
                          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#929589]">
                            PICKUP INFORMATION
                          </p>

                          <div className="flex items-start gap-2.5">
                            <MapPin
                              size={16}
                              className="mt-0.5 shrink-0 text-[#78945F]"
                            />

                            <p className="text-xs leading-5 text-[#62685A]">
                              {getAddress(request.address)}
                            </p>
                          </div>

                          <div className="mt-3 flex items-center gap-2.5">
                            <CalendarDays
                              size={15}
                              className="shrink-0 text-[#78945F]"
                            />

                            <p className="text-xs text-[#62685A]">
                              {formatDate(
                                request.scheduledDate || request.preferredDate
                              )}
                            </p>
                          </div>

                          {request.preferredTimeSlot && (
                            <div className="mt-2 flex items-center gap-2.5">
                              <Clock3
                                size={15}
                                className="shrink-0 text-[#78945F]"
                              />

                              <p className="text-xs text-[#62685A]">
                                {request.preferredTimeSlot}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Waste information */}
                        <div className="min-w-0">
                          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#929589]">
                            WASTE DETAILS
                          </p>

                          <p className="text-xs leading-5 text-[#62685A]">
                            {getCategories(request)}
                          </p>

                          <div className="mt-3 grid grid-cols-2 gap-2">
                            <div className="rounded-xl bg-[#F7F7F2] p-3">
                              <p className="text-[10px] text-[#929589]">
                                Estimated
                              </p>

                              <p className="mt-1 text-sm font-bold text-[#284615]">
                                {formatNumber(getEstimatedWeight(request))} kg
                              </p>
                            </div>

                            <div className="rounded-xl bg-[#F0F2EB] p-3">
                              <p className="text-[10px] text-[#68745D]">
                                Actual
                              </p>

                              <p className="mt-1 text-sm font-bold text-[#284615]">
                                {getActualWeight(request) > 0
                                  ? `${formatNumber(getActualWeight(request))} kg`
                                  : "Not recorded"}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {request.description && (
                        <div className="border-t border-[#EEEDE6] bg-[#FAFAF6] px-5 py-3 sm:px-6">
                          <p className="text-xs leading-5 text-[#74796D]">
                            <span className="font-bold text-[#556349]">
                              Customer instructions:{" "}
                            </span>
                            {request.description}
                          </p>
                        </div>
                      )}
                    </motion.article>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-[#E8E6DC] bg-white px-5 py-16 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F0F2EB] text-[#556349]">
                    <PackageCheck size={29} />
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-[#35412E]">
                    No assigned requests found
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#929589]">
                    {appliedSearch || selectedStatus !== "ALL"
                      ? "No requests match your current search or status filter. Try changing your filters."
                      : "Collection requests assigned to you by the Admin will appear here."}
                  </p>

                  {(appliedSearch || selectedStatus !== "ALL") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput("");
                        setAppliedSearch("");
                        setSelectedStatus("ALL");
                      }}
                      className="mt-6 rounded-xl bg-[#284615] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              )}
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
