
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowDownRight,
  ArrowLeft,
  ArrowUp,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Eye,
  FileText,
  Filter,
  LayoutDashboard,
  Leaf,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  Package,
  PackageCheck,
  RefreshCw,
  Search,
  Truck,
  UserRound,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

type RequestStatus =
  | "REQUESTED"
  | "APPROVED"
  | "SCHEDULED"
  | "COLLECTED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED";

interface RequestItem {
  categoryId?: string;
  categoryName: string;
  estimatedWeightKg: number;
  unitPrice: number;
  estimatedFee: number;
  actualWeightKg?: number;
  finalFee?: number;
  recyclableWeightKg?: number;
  nonRecyclableWeightKg?: number;
  recyclingStatus?: "PENDING" | "PROCESSED";
  description?: string;
  imageUrl?: string;
}

interface RequestAddress {
  street: string;
  area: string;
  city: string;
  postalCode?: string;
  additionalDetails?: string;
}

interface WasteRequest {
  _id: string;
  requestNumber?: string;
  customerId: string;
  items?: RequestItem[];
  categoryName?: string;
  estimatedWeightKg?: number;
  estimatedFee?: number;
  actualWeightKg?: number;
  finalFee?: number;
  address: RequestAddress;
  preferredDate: string;
  preferredTimeSlot: string;
  description?: string;
  imageUrl?: string;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  operatorId?: string;
  scheduledDate?: string;
  collectionDate?: string;
  rejectionReason?: string;
  cancellationReason?: string;
  collectionNotes?: string;
  collectionProofImageUrl?: string;
  recyclingNotes?: string;
  createdAt: string;
  updatedAt: string;
}

interface CustomerProfile {
  id?: string;
  name?: string;
  email?: string;
  image?: string | null;
  role?: string;
}

const navigationItems = [
  {
    label: "Overview",
    href: "/customer/dashboard",
    icon: LayoutDashboard,
    active: false,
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
    active: true,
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

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

const statusConfig: Record<
  RequestStatus,
  { label: string; color: string; background: string }
> = {
  REQUESTED: {
    label: "Requested",
    color: "#946B20",
    background: "#FBF2DF",
  },
  APPROVED: {
    label: "Approved",
    color: "#376B9B",
    background: "#EAF2F9",
  },
  SCHEDULED: {
    label: "Scheduled",
    color: "#69549B",
    background: "#F0ECF8",
  },
  COLLECTED: {
    label: "Collected",
    color: "#397A58",
    background: "#EAF3EC",
  },
  AWAITING_PAYMENT: {
    label: "Awaiting Payment",
    color: "#946B20",
    background: "#FBF2DF",
  },
  PAID: {
    label: "Paid",
    color: "#397A58",
    background: "#EAF3EC",
  },
  COMPLETED: {
    label: "Completed",
    color: "#397A58",
    background: "#EAF3EC",
  },
  REJECTED: {
    label: "Rejected",
    color: "#B34B43",
    background: "#F9EAE8",
  },
  CANCELLED: {
    label: "Cancelled",
    color: "#74796D",
    background: "#EFEEE9",
  },
};

const paymentConfig: Record<
  PaymentStatus,
  { label: string; color: string; background: string }
> = {
  UNPAID: {
    label: "Unpaid",
    color: "#946B20",
    background: "#FBF2DF",
  },
  PENDING: {
    label: "Pending",
    color: "#69549B",
    background: "#F0ECF8",
  },
  PAID: {
    label: "Paid",
    color: "#397A58",
    background: "#EAF3EC",
  },
  FAILED: {
    label: "Failed",
    color: "#B34B43",
    background: "#F9EAE8",
  },
};

const statusFilters = [
  "ALL",
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
] as const;

type StatusFilter = (typeof statusFilters)[number];

function getInitials(name?: string) {
  if (!name) return "C";

  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "C"
  );
}

function formatDate(date?: string) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(amount?: number) {
  return `$${(amount ?? 0).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  })}`;
}

function getRequestItems(request: WasteRequest): RequestItem[] {
  if (request.items?.length) return request.items;

  if (request.categoryName) {
    return [
      {
        categoryName: request.categoryName,
        estimatedWeightKg: request.estimatedWeightKg ?? 0,
        unitPrice: 0,
        estimatedFee: request.estimatedFee ?? 0,
        actualWeightKg: request.actualWeightKg,
        finalFee: request.finalFee,
      },
    ];
  }

  return [];
}

function getTotalEstimatedWeight(request: WasteRequest) {
  return getRequestItems(request).reduce(
    (total, item) => total + (item.estimatedWeightKg ?? 0),
    0,
  );
}

function getTotalEstimatedFee(request: WasteRequest) {
  const items = getRequestItems(request);

  if (items.length) {
    return items.reduce((total, item) => total + (item.estimatedFee ?? 0), 0);
  }

  return request.estimatedFee ?? 0;
}

function getTotalFinalFee(request: WasteRequest) {
  const itemTotal = getRequestItems(request).reduce(
    (total, item) => total + (item.finalFee ?? 0),
    0,
  );

  return itemTotal || request.finalFee || 0;
}

export default function CustomerRequestsPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [requests, setRequests] = useState<WasteRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const [selectedRequest, setSelectedRequest] =
    useState<WasteRequest | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [checkoutLoadingId, setCheckoutLoadingId] = useState<string | null>(
    null,
  );

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const response = await authenticatedFetch("/api/waste-requests");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load your waste requests.");
      }

      const result = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || "Could not load your requests.");
      }

      setRequests(result.data);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading requests.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  const loadProfile = useCallback(async () => {
    try {
      const response = await authenticatedFetch("/api/users/me");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Could not load your profile.");
      }

      const result = await response.json();
      const user = result.data;

      if (user?.role === "admin") {
        router.replace("/admin/dashboard");
        return;
      }

      if (user?.role === "operator") {
        router.replace("/operator/dashboard");
        return;
      }

      setProfile(user);
    } catch {
      // Request list loading handles its own visible error state.
    }
  }, [router]);

  useEffect(() => {
    void loadProfile();
    void loadRequests();
  }, [loadProfile, loadRequests]);

  const filteredRequests = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const filtered = requests.filter((request) => {
      const matchesStatus =
        statusFilter === "ALL" || request.status === statusFilter;

      const categoryText = getRequestItems(request)
        .map((item) => item.categoryName)
        .join(" ");

      const searchableText = [
        request.requestNumber,
        request.status,
        request.paymentStatus,
        request.address?.street,
        request.address?.area,
        request.address?.city,
        categoryText,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !normalizedSearch || searchableText.includes(normalizedSearch);

      return matchesStatus && matchesSearch;
    });

    return filtered.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();

      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });
  }, [requests, search, statusFilter, sortOrder]);

  const requestCounts = useMemo(() => {
    return {
      total: requests.length,
      active: requests.filter((request) =>
        ["REQUESTED", "APPROVED", "SCHEDULED"].includes(request.status),
      ).length,
      completed: requests.filter((request) => request.status === "COMPLETED")
        .length,
      cancelled: requests.filter(
        (request) =>
          request.status === "CANCELLED" || request.status === "REJECTED",
      ).length,
    };
  }, [requests]);

  const openRequestDetails = async (request: WasteRequest) => {
    setSelectedRequest(request);
    setDetailLoading(true);

    try {
      const response = await authenticatedFetch(
        `/api/waste-requests/${request._id}`,
      );

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Could not load request details.");
      }

      const result = await response.json();

      if (!result.success || !result.data) {
        throw new Error(result.message || "Could not load request details.");
      }

      setSelectedRequest(result.data);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load request details.",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handlePayNow = async (request: WasteRequest) => {
    if (checkoutLoadingId) return;

    setCheckoutLoadingId(request._id);

    try {
      const response = await authenticatedFetch(
        "/api/payments/checkout-session",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            requestId: request._id,
          }),
        },
      );

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success || !result.checkoutUrl) {
        throw new Error(
          result.message || "Unable to start your payment. Please try again.",
        );
      }

      toast.success("Redirecting you to secure Stripe Checkout...");
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong while starting your payment.",
      );
    } finally {
      setCheckoutLoadingId(null);
    }
  };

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
                  My Requests
                </p>

                <p className="hidden text-xs text-[#74796D] sm:block">
                  Track and manage your waste collection requests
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
                        <Bell size={25} className="mx-auto text-[#A3A797]" />

                        <p className="mt-3 text-sm font-semibold text-[#556349]">
                          You&apos;re all caught up
                        </p>

                        <p className="mt-1 text-xs text-[#929589]">
                          Updates about your collection requests will appear
                          here.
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
                    {profile?.image ? (
                      <img
                        src={profile.image}
                        alt={profile.name || "Profile"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(profile?.name)
                    )}
                  </div>

                  <div className="hidden text-left sm:block">
                    <p className="max-w-[130px] truncate text-xs font-bold text-[#1B1C19]">
                      {profile?.name || "Customer"}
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
                          {profile?.name || "Customer"}
                        </p>

                        <p className="truncate text-xs text-[#74796D]">
                          {profile?.email}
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
            {/* Hero */}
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
                  YOUR COLLECTION ACTIVITY
                </div>

                <h1 className="font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[36px]">
                  Your requests, all in one place.
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-white/75">
                  Keep track of your pickups, check collection progress, and
                  review the details of every request you have submitted.
                </p>

                <Link
                  href="/customer/dashboard/request-pickup"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F5F4EF] px-5 py-3 text-sm font-bold text-[#284615] shadow-sm transition hover:-translate-y-0.5 hover:bg-white"
                >
                  <Package size={16} />
                  Request a Pickup
                </Link>
              </div>
            </motion.section>

            {/* Statistics */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45, delay: 0.08 }}
              className="grid grid-cols-2 gap-3 lg:grid-cols-4"
            >
              {[
                {
                  label: "Total Requests",
                  value: requestCounts.total,
                  icon: FileText,
                  color: "#284615",
                  bg: "#EFF2E9",
                },
                {
                  label: "Active Requests",
                  value: requestCounts.active,
                  icon: Truck,
                  color: "#376B9B",
                  bg: "#EAF2F9",
                },
                {
                  label: "Completed",
                  value: requestCounts.completed,
                  icon: CheckCircle2,
                  color: "#397A58",
                  bg: "#EAF3EC",
                },
                {
                  label: "Rejected / Cancelled",
                  value: requestCounts.cancelled,
                  icon: XCircle,
                  color: "#A65B50",
                  bg: "#F9EAE8",
                },
              ].map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-[#E8E6DC] bg-white p-4 transition duration-300 hover:-translate-y-1 hover:border-[#C8D0BE] hover:shadow-lg hover:shadow-[#284615]/[0.05] sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-semibold text-[#929589] sm:text-xs">
                        {stat.label}
                      </p>

                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: stat.bg,
                          color: stat.color,
                        }}
                      >
                        <Icon size={16} />
                      </span>
                    </div>

                    <p className="mt-3 text-[25px] font-extrabold tracking-tight text-[#284615] sm:text-[29px]">
                      {loading ? "—" : stat.value}
                    </p>
                  </div>
                );
              })}
            </motion.section>

            {/* Requests list */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45, delay: 0.14 }}
              className="overflow-hidden rounded-[20px] border border-[#E8E6DC] bg-white"
            >
              <div className="flex flex-col gap-4 border-b border-[#E8E6DC] p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-[16px] font-extrabold text-[#284615]">
                      All Collection Requests
                    </h3>

                    <p className="mt-1 text-[11px] text-[#929589]">
                      {loading
                        ? "Loading your requests..."
                        : `${filteredRequests.length} of ${requests.length} requests`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={loadRequests}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#E8E6DC] px-3.5 py-2.5 text-[11px] font-bold text-[#556D3B] transition hover:bg-[#FAF9F4] disabled:opacity-50 sm:self-auto"
                  >
                    <RefreshCw
                      size={14}
                      className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                  </button>
                </div>

                {/* Search and filters */}
                <div className="flex flex-col gap-3 md:flex-row">
                  <div className="relative flex-1">
                    <Search
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929589]"
                    />

                    <input
                      type="text"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search request number, category, or area..."
                      className="h-11 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] pl-10 pr-4 text-xs text-[#1B1C19] outline-none transition placeholder:text-[#A1A397] focus:border-[#82966D] focus:bg-white"
                    />
                  </div>

                  <div className="flex gap-2">
                    <div className="relative min-w-0 flex-1 md:w-[190px] md:flex-none">
                      <Filter
                        size={14}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#929589]"
                      />

                      <select
                        value={statusFilter}
                        onChange={(event) =>
                          setStatusFilter(event.target.value as StatusFilter)
                        }
                        className="h-11 w-full appearance-none rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] pl-9 pr-8 text-[11px] font-semibold text-[#556D3B] outline-none focus:border-[#82966D]"
                      >
                        {statusFilters.map((status) => (
                          <option key={status} value={status}>
                            {status === "ALL"
                              ? "All statuses"
                              : statusConfig[status].label}
                          </option>
                        ))}
                      </select>

                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#929589]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSortOrder((current) =>
                          current === "newest" ? "oldest" : "newest",
                        )
                      }
                      className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-3 text-[11px] font-semibold text-[#556D3B] transition hover:bg-[#EFF2E9]"
                    >
                      {sortOrder === "newest" ? (
                        <ArrowDown size={14} />
                      ) : (
                        <ArrowUp size={14} />
                      )}

                      <span className="hidden sm:inline">
                        {sortOrder === "newest" ? "Newest" : "Oldest"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {loading ? (
                /* Loading state */
                <div className="space-y-3 p-5 sm:p-6">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="animate-pulse rounded-xl border border-[#E8E6DC] p-5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="h-4 w-32 rounded bg-[#EFF2E9]" />
                        <div className="h-6 w-20 rounded-full bg-[#EFF2E9]" />
                      </div>

                      <div className="mt-5 h-3 w-48 rounded bg-[#F2F1EB]" />
                      <div className="mt-3 h-3 w-36 rounded bg-[#F2F1EB]" />
                    </div>
                  ))}
                </div>
              ) : pageError ? (
                /* Error state */
                <div className="flex flex-col items-center px-6 py-14 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F9EAE8] text-[#A65B50]">
                    <XCircle size={25} />
                  </div>

                  <h4 className="mt-4 text-sm font-bold text-[#284615]">
                    Could not load your requests
                  </h4>

                  <p className="mt-2 max-w-sm text-xs leading-5 text-[#929589]">
                    {pageError}
                  </p>

                  <button
                    type="button"
                    onClick={loadRequests}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                  >
                    <RefreshCw size={14} />
                    Try Again
                  </button>
                </div>
              ) : filteredRequests.length === 0 ? (
                /* Empty state */
                <div className="flex flex-col items-center px-6 py-14 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#EFF2E9] text-[#556D3B]">
                    {requests.length === 0 ? (
                      <Package size={28} />
                    ) : (
                      <Search size={27} />
                    )}
                  </div>

                  <h4 className="mt-4 text-sm font-bold text-[#284615]">
                    {requests.length === 0
                      ? "No collection requests yet"
                      : "No matching requests found"}
                  </h4>

                  <p className="mt-2 max-w-sm text-xs leading-5 text-[#929589]">
                    {requests.length === 0
                      ? "Your submitted pickup requests will appear here. Start by scheduling your first collection."
                      : "Try changing your search or status filter to find what you are looking for."}
                  </p>

                  {requests.length === 0 ? (
                    <Link
                      href="/customer/dashboard/request-pickup"
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                    >
                      <Package size={15} />
                      Request Your First Pickup
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("ALL");
                      }}
                      className="mt-5 rounded-xl border border-[#D8DACE] px-5 py-3 text-xs font-bold text-[#556D3B] hover:bg-[#FAF9F4]"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                /* Request cards */
                <div className="divide-y divide-[#EEEDE6]">
                  {filteredRequests.map((request, index) => {
                    const items = getRequestItems(request);
                    const status = statusConfig[request.status];
                    const payment = paymentConfig[request.paymentStatus];

                    return (
                      <motion.div
                        key={request._id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: Math.min(index * 0.035, 0.2),
                        }}
                        className="p-5 transition hover:bg-[#FDFCFA] sm:px-6"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[13px] font-extrabold text-[#284615]">
                                {request.requestNumber || "Collection Request"}
                              </span>

                              <span
                                className="rounded-full px-2.5 py-1 text-[9px] font-bold"
                                style={{
                                  color: status.color,
                                  backgroundColor: status.background,
                                }}
                              >
                                {status.label}
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[10px] text-[#929589]">
                              <span className="inline-flex items-center gap-1.5">
                                <CalendarDays size={13} />
                                Submitted {formatDate(request.createdAt)}
                              </span>

                              <span className="inline-flex items-center gap-1.5">
                                <Clock3 size={13} />
                                Pickup {formatDate(request.preferredDate)}
                              </span>

                              <span className="inline-flex items-center gap-1.5">
                                <MapPin size={13} />
                                {request.address?.area || "Area unavailable"}
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              {items.slice(0, 3).map((item, itemIndex) => (
                                <span
                                  key={`${item.categoryName}-${itemIndex}`}
                                  className="rounded-lg bg-[#EFF2E9] px-2.5 py-1.5 text-[10px] font-semibold text-[#556D3B]"
                                >
                                  {item.categoryName}
                                </span>
                              ))}

                              {items.length > 3 && (
                                <span className="rounded-lg bg-[#F2F1EB] px-2.5 py-1.5 text-[10px] font-semibold text-[#74796D]">
                                  +{items.length - 3} more
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-5 border-t border-[#EEEDE6] pt-3 lg:min-w-[250px] lg:justify-end lg:border-0 lg:pt-0">
                            <div className="flex gap-6">
                              <div>
                                <p className="text-[9px] font-semibold uppercase tracking-wider text-[#A1A397]">
                                  Est. Weight
                                </p>

                                <p className="mt-1 text-[13px] font-extrabold text-[#284615]">
                                  {getTotalEstimatedWeight(request)} kg
                                </p>
                              </div>

                              <div>
                                <p className="text-[9px] font-semibold uppercase tracking-wider text-[#A1A397]">
                                  Est. Amount
                                </p>

                                <p className="mt-1 text-[13px] font-extrabold text-[#284615]">
                                  {formatCurrency(getTotalEstimatedFee(request))}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => openRequestDetails(request)}
                              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#D8DACE] px-3.5 py-2.5 text-[10px] font-bold text-[#556D3B] transition hover:border-[#284615] hover:bg-[#EFF2E9]"
                            >
                              <Eye size={14} />
                              Details
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EFE9] pt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-semibold text-[#929589]">
                              Payment status
                            </span>

                            <span
                              className="rounded-full px-2.5 py-1 text-[9px] font-bold"
                              style={{
                                color: payment.color,
                                backgroundColor: payment.background,
                              }}
                            >
                              {payment.label}
                            </span>
                          </div>

                          {request.status === "AWAITING_PAYMENT" &&
                            request.paymentStatus !== "PAID" && (
                              <button
                                type="button"
                                onClick={() => handlePayNow(request)}
                                disabled={checkoutLoadingId !== null}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {checkoutLoadingId === request._id ? (
                                  <>
                                    <Loader2
                                      size={13}
                                      className="animate-spin"
                                    />
                                    Connecting to Stripe...
                                  </>
                                ) : (
                                  <>
                                    <Wallet size={13} />
                                    Pay Now
                                  </>
                                )}
                              </button>
                            )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.section>

            {/* Footer */}
            <footer className="pb-3 pt-1 text-center text-xs text-[#929589]">
              © {new Date().getFullYear()} EcoCycle. Building a cleaner
              tomorrow, together.
            </footer>
          </div>
        </main>
      </div>

      {/* Request details modal */}
      <AnimatePresence>
        {selectedRequest && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedRequest(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#172111]/50 p-3 backdrop-blur-[3px] sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[90vh] w-full max-w-[650px] overflow-hidden rounded-[22px] bg-white shadow-2xl"
            >
              {/* Modal header */}
              <div className="flex items-center justify-between border-b border-[#E8E6DC] px-5 py-4 sm:px-7">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#929589]">
                    Request Details
                  </p>

                  <h3 className="mt-1 text-[16px] font-extrabold text-[#284615]">
                    {selectedRequest.requestNumber || "Collection Request"}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                  className="rounded-xl p-2 text-[#74796D] transition hover:bg-[#EFF2E9]"
                  aria-label="Close request details"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="max-h-[calc(90vh-80px)] overflow-y-auto px-5 py-5 sm:px-7">
                {detailLoading ? (
                  <div className="flex flex-col items-center py-12">
                    <Loader2
                      size={27}
                      className="animate-spin text-[#556D3B]"
                    />

                    <p className="mt-3 text-xs text-[#929589]">
                      Loading request details...
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Status */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-full px-3 py-1.5 text-[10px] font-bold"
                        style={{
                          color: statusConfig[selectedRequest.status].color,
                          backgroundColor:
                            statusConfig[selectedRequest.status].background,
                        }}
                      >
                        {statusConfig[selectedRequest.status].label}
                      </span>

                      <span
                        className="rounded-full px-3 py-1.5 text-[10px] font-bold"
                        style={{
                          color:
                            paymentConfig[selectedRequest.paymentStatus].color,
                          backgroundColor:
                            paymentConfig[selectedRequest.paymentStatus]
                              .background,
                        }}
                      >
                        Payment:{" "}
                        {paymentConfig[selectedRequest.paymentStatus].label}
                      </span>
                    </div>

                    {/* Request information */}
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-[#FAF9F4] p-4">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-[#929589]">
                          Submitted On
                        </p>

                        <p className="mt-2 text-xs font-bold text-[#284615]">
                          {formatDate(selectedRequest.createdAt)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#FAF9F4] p-4">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-[#929589]">
                          Preferred Pickup
                        </p>

                        <p className="mt-2 text-xs font-bold text-[#284615]">
                          {formatDate(selectedRequest.preferredDate)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#FAF9F4] p-4">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-[#929589]">
                          Time Slot
                        </p>

                        <p className="mt-2 text-xs font-bold text-[#284615]">
                          {selectedRequest.preferredTimeSlot || "Not specified"}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#FAF9F4] p-4">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-[#929589]">
                          Estimated Weight
                        </p>

                        <p className="mt-2 text-xs font-bold text-[#284615]">
                          {getTotalEstimatedWeight(selectedRequest)} kg
                        </p>
                      </div>
                    </div>

                    {/* Waste categories */}
                    <div className="mt-6">
                      <h4 className="flex items-center gap-2 text-xs font-extrabold text-[#284615]">
                        <Package size={15} />
                        Waste Categories
                      </h4>

                      <div className="mt-3 space-y-2">
                        {getRequestItems(selectedRequest).map((item, index) => (
                          <div
                            key={`${item.categoryName}-${index}`}
                            className="rounded-xl border border-[#E8E6DC] p-4"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-xs font-bold text-[#284615]">
                                {item.categoryName}
                              </p>

                              <p className="text-xs font-extrabold text-[#284615]">
                                {formatCurrency(item.estimatedFee)}
                              </p>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-3 text-[10px]">
                              <div>
                                <p className="text-[#929589]">
                                  Estimated weight
                                </p>

                                <p className="mt-1 font-bold text-[#556D3B]">
                                  {item.estimatedWeightKg} kg
                                </p>
                              </div>

                              <div>
                                <p className="text-[#929589]">Price per kg</p>

                                <p className="mt-1 font-bold text-[#556D3B]">
                                  {formatCurrency(item.unitPrice)}
                                </p>
                              </div>

                              {item.actualWeightKg !== undefined && (
                                <div>
                                  <p className="text-[#929589]">
                                    Actual weight
                                  </p>

                                  <p className="mt-1 font-bold text-[#556D3B]">
                                    {item.actualWeightKg} kg
                                  </p>
                                </div>
                              )}

                              {item.finalFee !== undefined && (
                                <div>
                                  <p className="text-[#929589]">
                                    Final amount
                                  </p>

                                  <p className="mt-1 font-bold text-[#556D3B]">
                                    {formatCurrency(item.finalFee)}
                                  </p>
                                </div>
                              )}
                            </div>

                            {item.description && (
                              <p className="mt-3 border-t border-[#EEEDE6] pt-3 text-[10px] leading-5 text-[#74796D]">
                                {item.description}
                              </p>
                            )}

                            {item.imageUrl && (
                              <img
                                src={item.imageUrl}
                                alt={`${item.categoryName} waste`}
                                className="mt-3 max-h-40 w-full rounded-xl object-cover"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Pickup address */}
                    <div className="mt-6">
                      <h4 className="flex items-center gap-2 text-xs font-extrabold text-[#284615]">
                        <MapPin size={15} />
                        Pickup Address
                      </h4>

                      <div className="mt-3 rounded-xl bg-[#FAF9F4] p-4">
                        <p className="text-xs font-bold leading-6 text-[#284615]">
                          {selectedRequest.address?.street}
                          <br />
                          {selectedRequest.address?.area},{" "}
                          {selectedRequest.address?.city}
                          {selectedRequest.address?.postalCode
                            ? ` - ${selectedRequest.address.postalCode}`
                            : ""}
                        </p>

                        {selectedRequest.address?.additionalDetails && (
                          <p className="mt-2 text-[10px] leading-5 text-[#74796D]">
                            {selectedRequest.address.additionalDetails}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Additional information */}
                    {(selectedRequest.description ||
                      selectedRequest.collectionNotes ||
                      selectedRequest.rejectionReason ||
                      selectedRequest.cancellationReason ||
                      selectedRequest.recyclingNotes) && (
                      <div className="mt-6">
                        <h4 className="text-xs font-extrabold text-[#284615]">
                          Additional Information
                        </h4>

                        <div className="mt-3 space-y-3 rounded-xl bg-[#FAF9F4] p-4">
                          {selectedRequest.description && (
                            <div>
                              <p className="text-[9px] font-bold uppercase tracking-wider text-[#929589]">
                                Customer Instructions
                              </p>

                              <p className="mt-1 text-[11px] leading-5 text-[#556D3B]">
                                {selectedRequest.description}
                              </p>
                            </div>
                          )}

                          {selectedRequest.collectionNotes && (
                            <div>
                              <p className="text-[9px] font-bold uppercase tracking-wider text-[#929589]">
                                Collection Notes
                              </p>

                              <p className="mt-1 text-[11px] leading-5 text-[#556D3B]">
                                {selectedRequest.collectionNotes}
                              </p>
                            </div>
                          )}

                          {selectedRequest.rejectionReason && (
                            <div>
                              <p className="text-[9px] font-bold uppercase tracking-wider text-[#A65B50]">
                                Rejection Reason
                              </p>

                              <p className="mt-1 text-[11px] leading-5 text-[#A65B50]">
                                {selectedRequest.rejectionReason}
                              </p>
                            </div>
                          )}

                          {selectedRequest.cancellationReason && (
                            <div>
                              <p className="text-[9px] font-bold uppercase tracking-wider text-[#929589]">
                                Cancellation Reason
                              </p>

                              <p className="mt-1 text-[11px] leading-5 text-[#74796D]">
                                {selectedRequest.cancellationReason}
                              </p>
                            </div>
                          )}

                          {selectedRequest.recyclingNotes && (
                            <div>
                              <p className="text-[9px] font-bold uppercase tracking-wider text-[#929589]">
                                Recycling Notes
                              </p>

                              <p className="mt-1 text-[11px] leading-5 text-[#556D3B]">
                                {selectedRequest.recyclingNotes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Collection proof */}
                    {selectedRequest.collectionProofImageUrl && (
                      <div className="mt-6">
                        <h4 className="text-xs font-extrabold text-[#284615]">
                          Collection Proof
                        </h4>

                        <img
                          src={selectedRequest.collectionProofImageUrl}
                          alt="Collection proof"
                          className="mt-3 max-h-56 w-full rounded-xl object-cover"
                        />
                      </div>
                    )}

                    {/* Amount summary */}
                    <div className="mt-6 rounded-xl border border-[#D8DACE] bg-[#EFF2E9] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-wider text-[#74796D]">
                            Estimated Amount
                          </p>

                          <p className="mt-1 text-lg font-extrabold text-[#284615]">
                            {formatCurrency(
                              getTotalEstimatedFee(selectedRequest),
                            )}
                          </p>
                        </div>

                        {selectedRequest.finalFee !== undefined ||
                        getRequestItems(selectedRequest).some(
                          (item) => item.finalFee !== undefined,
                        ) ? (
                          <div className="text-right">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-[#74796D]">
                              Final Amount
                            </p>

                            <p className="mt-1 text-lg font-extrabold text-[#284615]">
                              {formatCurrency(
                                getTotalFinalFee(selectedRequest),
                              )}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {selectedRequest.status === "AWAITING_PAYMENT" &&
                      selectedRequest.paymentStatus !== "PAID" && (
                        <button
                          type="button"
                          onClick={() => handlePayNow(selectedRequest)}
                          disabled={checkoutLoadingId !== null}
                          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#284615] py-3.5 text-xs font-bold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {checkoutLoadingId === selectedRequest._id ? (
                            <>
                              <Loader2 size={15} className="animate-spin" />
                              Connecting to Stripe...
                            </>
                          ) : (
                            <>
                              <Wallet size={15} />
                              Pay Now
                            </>
                          )}
                        </button>
                      )}

                    <button
                      type="button"
                      onClick={() => setSelectedRequest(null)}
                      className="mt-3 w-full rounded-xl border border-[#D8DACE] bg-white py-3.5 text-xs font-bold text-[#556D3B] transition hover:bg-[#FAF9F4]"
                    >
                      Close Details
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
