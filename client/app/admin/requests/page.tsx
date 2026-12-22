"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowDownUp,
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Eye,
  FileText,
  Filter,
  Globe,
  Leaf,
  LoaderCircle,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Phone,
  Recycle,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  UserRound,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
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

interface Customer {
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
  image?: string | null;
}

interface Operator {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  phone?: string;
  image?: string | null;
  isActive: boolean;
  serviceAreas?: {
    id: string;
    name: string;
    city?: string;
    district?: string;
  }[];
}

interface WasteRequest {
  _id: string;
  requestNumber?: string;
  customerId: string;
  customer?: Customer | null;
  operatorId?: string;
  operator?: Operator | null;
  items?: RequestItem[];
  categoryId?: string;
  categoryName?: string;
  estimatedWeightKg?: number;
  estimatedFee?: number;
  actualWeightKg?: number;
  finalFee?: number;
  address: RequestAddress;
  preferredDate: string;
  preferredTimeSlot: string;
  scheduledDate?: string;
  collectionDate?: string;
  description?: string;
  imageUrl?: string;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  rejectionReason?: string;
  cancellationReason?: string;
  collectionNotes?: string;
  collectionProofImageUrl?: string;
  recyclingNotes?: string;
  createdAt: string;
  updatedAt: string;
}

interface AdminProfile {
  name?: string;
  email?: string;
  image?: string | null;
  role?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  total?: number;
}

interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const API_BASE = "/api/waste-requests";

const navigationItems: NavigationItem[] = [
  { label: "Overview", href: "/admin/dashboard", icon: Globe },
  { label: "Collection Requests", href: "/admin/requests", icon: ClipboardList },
  { label: "Waste Categories", href: "/admin/categories", icon: Recycle },
  { label: "Pricing", href: "/admin/pricing", icon: Wallet },
  { label: "Operators", href: "/admin/operators", icon: Users },
  { label: "Service Areas", href: "/admin/areas", icon: Globe },
  { label: "Recycling Centers", href: "/admin/recycling-centers", icon: Leaf },
  { label: "My Profile", href: "/admin/profile", icon: UserRound },
];

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0 },
};

const statusOptions = [
  "ALL",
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

const paymentOptions = ["ALL", "UNPAID", "PENDING", "PAID", "FAILED"];

const formatDate = (value?: string) => {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value?: string) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatCurrency = (value?: number) =>
  `$${Number(value ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const formatStatus = (value: string) =>
  value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getInitials = (name?: string) => {
  if (!name) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

const getRequestItems = (request: WasteRequest): RequestItem[] => {
  if (request.items?.length) return request.items;

  if (request.categoryName) {
    return [
      {
        categoryName: request.categoryName,
        estimatedWeightKg: request.estimatedWeightKg ?? 0,
        unitPrice: 0,
        estimatedFee: request.estimatedFee ?? 0,
      },
    ];
  }

  return [];
};

const getRequestWeight = (request: WasteRequest) => {
  const items = getRequestItems(request);

  if (items.length) {
    return items.reduce(
      (total, item) => total + Number(item.estimatedWeightKg || 0),
      0
    );
  }

  return Number(request.estimatedWeightKg ?? 0);
};

const getRequestFee = (request: WasteRequest) => {
  if (typeof request.estimatedFee === "number") {
    return request.estimatedFee;
  }

  return getRequestItems(request).reduce(
    (total, item) => total + Number(item.estimatedFee || 0),
    0
  );
};

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    REQUESTED: "bg-amber-50 text-amber-800 border-amber-200",
    APPROVED: "bg-blue-50 text-blue-800 border-blue-200",
    SCHEDULED: "bg-indigo-50 text-indigo-800 border-indigo-200",
    COLLECTED: "bg-purple-50 text-purple-800 border-purple-200",
    AWAITING_PAYMENT: "bg-orange-50 text-orange-800 border-orange-200",
    PAID: "bg-emerald-50 text-emerald-800 border-emerald-200",
    COMPLETED: "bg-green-50 text-green-800 border-green-200",
    REJECTED: "bg-red-50 text-red-800 border-red-200",
    CANCELLED: "bg-stone-100 text-stone-700 border-stone-200",
    UNPAID: "bg-amber-50 text-amber-800 border-amber-200",
    PENDING: "bg-orange-50 text-orange-800 border-orange-200",
    FAILED: "bg-red-50 text-red-800 border-red-200",
  };

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wide ${
        styles[status] ?? "border-stone-200 bg-stone-50 text-stone-700"
      }`}
    >
      {formatStatus(status)}
    </span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[#929589]">
      {children}
    </p>
  );
}

function PageSkeleton() {
  return (
    <div className="min-h-screen bg-[#FAF9F4]">
      <div className="flex">
        <div className="hidden w-[270px] shrink-0 border-r border-[#E8E6DC] bg-white lg:block" />
        <div className="flex-1 p-6 md:p-9">
          <div className="mb-8 h-8 w-52 animate-pulse rounded-lg bg-[#E8E6DC]" />
          <div className="mb-7 h-48 animate-pulse rounded-[24px] bg-[#E8E6DC]" />
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-28 animate-pulse rounded-2xl bg-[#E8E6DC]"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-2xl bg-[#E8E6DC]" />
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
                : "text-[#74796D] hover:bg-[#F5F4EF] hover:text-[#284615]"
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

function SidebarPromotion() {
  return (
    <div className="w-full min-w-0 shrink-0 rounded-xl bg-[#F5F4EF] p-4">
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
  );
}

function ModalShell({
  children,
  onClose,
  wide = false,
}: {
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#14210F]/50 p-3 backdrop-blur-[3px] sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-[22px] bg-[#FAF9F4] shadow-2xl ${
          wide ? "max-w-[820px]" : "max-w-[540px]"
        }`}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export default function AdminRequestsPage() {
  const pathname = usePathname();
  const router = useRouter();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [requests, setRequests] = useState<WasteRequest[]>([]);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");

  const [selectedRequest, setSelectedRequest] =
    useState<WasteRequest | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [actionType, setActionType] = useState<
    "approve" | "reassign" | "reject" | null
  >(null);
  const [actionRequest, setActionRequest] =
    useState<WasteRequest | null>(null);
  const [selectedOperatorId, setSelectedOperatorId] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const loadProfile = useCallback(async () => {
    try {
      const response = await authenticatedFetch("/api/users/me");
      const result = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          toast.error("Please log in to continue.");
          router.replace("/login");
          return;
        }

        throw new Error(result.message || "Could not load admin profile.");
      }

      const user = result.data ?? result.user ?? result;
      setProfile(user);

      if (user.role !== "admin") {
        toast.error("You do not have permission to access this page.");
        router.replace(
          user.role === "operator" ? "/operator/dashboard" : "/dashboard"
        );
        return;
      }
    } catch (err) {
      console.error("Admin profile error:", err);
      toast.error(
        err instanceof Error ? err.message : "Could not load admin profile."
      );
    } finally {
      setProfileLoading(false);
    }
  }, [router]);

  const loadOperators = useCallback(async () => {
    try {
      const response = await authenticatedFetch("/api/operators");
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load operators.");
      }

      const available = Array.isArray(result.data)
        ? result.data.filter(
            (operator: Operator) => operator.isActive === true
          )
        : [];

      setOperators(available);
    } catch (err) {
      console.error("Load operators error:", err);
      setOperators([]);
    }
  }, []);

  const loadRequests = useCallback(
    async (showLoader = true) => {
      if (showLoader) setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();

        if (statusFilter !== "ALL") {
          params.set("status", statusFilter);
        }

        if (paymentFilter !== "ALL") {
          params.set("paymentStatus", paymentFilter);
        }

        if (search.trim()) {
          params.set("search", search.trim());
        }

        const query = params.toString();
        const endpoint = `${API_BASE}/admin/all${query ? `?${query}` : ""}`;

        const response = await authenticatedFetch(endpoint);
        const result: ApiResponse<WasteRequest[]> = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to retrieve collection requests."
          );
        }

        setRequests(Array.isArray(result.data) ? result.data : []);
        setCurrentPage(1);
      } catch (err) {
        console.error("Load requests error:", err);
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load collection requests.";

        setError(message);

        if (showLoader) {
          setRequests([]);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [paymentFilter, search, statusFilter]
  );

  useEffect(() => {
    void loadProfile();
    void loadOperators();
  }, [loadProfile, loadOperators]);

  useEffect(() => {
    if (profile?.role !== "admin") return;

    const timeout = window.setTimeout(() => {
      void loadRequests();
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [profile, loadRequests]);

  const refreshAll = async () => {
    setRefreshing(true);
    await Promise.all([loadRequests(false), loadOperators()]);
  };

  const openDetails = async (request: WasteRequest) => {
    setSelectedRequest(request);
    setDetailLoading(true);

    try {
      const response = await authenticatedFetch(
        `${API_BASE}/admin/${request._id}`
      );
      const result: ApiResponse<WasteRequest> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load request details.");
      }

      setSelectedRequest(result.data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load request details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const openAction = (
    type: "approve" | "reassign" | "reject",
    request: WasteRequest
  ) => {
    setActionRequest(request);
    setActionType(type);
    setSelectedOperatorId(request.operatorId ?? "");
    setScheduledDate(
      request.scheduledDate
        ? new Date(request.scheduledDate).toISOString().slice(0, 10)
        : ""
    );
    setRejectionReason("");
  };

  const closeAction = () => {
    if (submitting) return;

    setActionType(null);
    setActionRequest(null);
    setSelectedOperatorId("");
    setScheduledDate("");
    setRejectionReason("");
  };

  const submitAction = async () => {
    if (!actionRequest || !actionType) return;

    if (actionType === "approve" || actionType === "reassign") {
      if (!selectedOperatorId) {
        toast.error("Please select an active operator.");
        return;
      }
    }

    if (actionType === "reject") {
      if (rejectionReason.trim().length < 5) {
        toast.error("Please enter a reason of at least 5 characters.");
        return;
      }

      if (rejectionReason.trim().length > 500) {
        toast.error("The rejection reason cannot exceed 500 characters.");
        return;
      }
    }

    setSubmitting(true);

    try {
      let endpoint = "";
      let body: Record<string, string> = {};

      if (actionType === "approve") {
        endpoint = `${API_BASE}/admin/${actionRequest._id}/approve`;
        body = {
          operatorId: selectedOperatorId,
          ...(scheduledDate ? { scheduledDate } : {}),
        };
      } else if (actionType === "reassign") {
        endpoint = `${API_BASE}/admin/${actionRequest._id}/reassign`;
        body = { operatorId: selectedOperatorId };
      } else {
        endpoint = `${API_BASE}/admin/${actionRequest._id}/reject`;
        body = { rejectionReason: rejectionReason.trim() };
      }

      const response = await authenticatedFetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "The request could not be updated.");
      }

      toast.success(result.message || "Request updated successfully.");

      setActionType(null);
      setActionRequest(null);
      setSelectedOperatorId("");
      setScheduledDate("");
      setRejectionReason("");

      if (selectedRequest?._id === actionRequest._id) {
        setSelectedRequest(null);
      }

      await loadRequests(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const stats = useMemo(() => {
    return {
      total: requests.length,
      requested: requests.filter((r) => r.status === "REQUESTED").length,
      inProgress: requests.filter(
        (r) =>
          r.status === "APPROVED" ||
          r.status === "SCHEDULED" ||
          r.status === "COLLECTED" ||
          r.status === "AWAITING_PAYMENT"
      ).length,
      completed: requests.filter((r) => r.status === "COMPLETED").length,
    };
  }, [requests]);

  const totalPages = Math.max(1, Math.ceil(requests.length / pageSize));

  const paginatedRequests = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return requests.slice(start, start + pageSize);
  }, [requests, currentPage]);

  const canApprove = (request: WasteRequest) =>
    request.status === "REQUESTED";

  const canReassign = (request: WasteRequest) =>
    (request.status === "APPROVED" ||
      request.status === "SCHEDULED") &&
    !request.collectionDate &&
    request.paymentStatus !== "PAID";

  const canReject = (request: WasteRequest) =>
    request.status === "REQUESTED";

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      toast.success("You have been logged out.");
      router.replace("/login");
    } catch {
      toast.error("Unable to log out. Please try again.");
    }
  };

  if (profileLoading || (profile && profile.role !== "admin")) {
    return <PageSkeleton />;
  }

  const selectedItems = selectedRequest
    ? getRequestItems(selectedRequest)
    : [];

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#1B1C19]">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[270px] shrink-0 flex-col overflow-hidden border-r border-[#E8E6DC] bg-white px-5 py-5 lg:flex">
          {/* Fixed logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 px-1">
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

          {/* Fixed workspace heading */}
          <div className="mt-8 shrink-0">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A0A496]">
              ADMIN WORKSPACE
            </p>
          </div>

          {/* Only navigation menu scrolls */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
            <SidebarNavigation pathname={pathname} />
          </div>

          {/* Fixed promotion panel */}
          <div className="mt-auto shrink-0 pt-4">
            <SidebarPromotion />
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
                className="fixed inset-y-0 left-0 z-50 flex w-[270px] max-w-[85vw] flex-col overflow-hidden border-r border-[#E8E6DC] bg-white px-5 py-5 shadow-2xl lg:hidden"
              >
                {/* Fixed logo and close button */}
                <div className="flex shrink-0 items-center justify-between">
                  <Link
                    href="/"
                    className="flex items-center gap-2.5"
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
                    <span className="font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-extrabold tracking-tight text-[#284615]">
                      EcoCycle
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="rounded-lg p-2 text-[#62685A] transition hover:bg-[#F5F4EF]"
                  >
                    <X size={21} />
                  </button>
                </div>

                {/* Fixed workspace heading */}
                <div className="mt-8 shrink-0">
                  <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A0A496]">
                    ADMIN WORKSPACE
                  </p>
                </div>

                {/* Only navigation menu scrolls */}
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
                  <SidebarNavigation
                    pathname={pathname}
                    onNavigate={() => setMobileMenuOpen(false)}
                  />
                </div>

                {/* Fixed promotion panel */}
                <div className="mt-auto shrink-0 pt-4">
                  <SidebarPromotion />
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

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
                <h1 className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                  Collection Requests
                </h1>
                <p className="hidden text-xs text-[#929589] sm:block">
                  Your EcoCycle administration workspace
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
                        <Bell size={25} className="mx-auto text-[#A3A797]" />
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
                    {profile?.image ? (
                      <img
                        src={profile.image}
                        alt={profile.name || "Admin"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(profile?.name)
                    )}
                  </div>
                  <div className="hidden text-left sm:block">
                    <p className="max-w-[130px] truncate text-xs font-bold text-[#1B1C19]">
                      {profile?.name || "Administrator"}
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
                          {profile?.name || "Administrator"}
                        </p>
                        <p className="truncate text-xs text-[#74796D]">
                          {profile?.email}
                        </p>
                        <span className="mt-2 inline-flex rounded-full bg-[#EDF2E8] px-2.5 py-1 text-[10px] font-bold text-[#45652E]">
                          Administrator
                        </span>
                      </div>

                      <Link
                        href="/admin/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#556349] transition hover:bg-[#F5F4EF] hover:text-[#284615]"
                      >
                        <UserRound size={16} />
                        My Profile
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#9A4B35] transition hover:bg-[#FBF0EC]"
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

          <div className="mx-auto max-w-[1500px] px-5 py-7 md:px-8 md:py-9">
            {/* Hero */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45 }}
              className="relative mb-7 overflow-hidden rounded-[24px] bg-[#284615] px-6 py-7 text-white md:px-9 md:py-9"
            >
              <div className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full border-[35px] border-white/[0.06]" />
              <div className="pointer-events-none absolute -bottom-24 right-[22%] h-48 w-48 rounded-full bg-white/[0.045]" />

              <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <div className="max-w-[620px]">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#E5EEDC]">
                    <Leaf size={12} />
                    Collection management
                  </div>

                  <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-[27px] font-extrabold leading-[1.18] tracking-tight md:text-[34px]">
                    Keep every collection
                    <br className="hidden sm:block" /> moving forward.
                  </h2>

                  <p className="mt-3 max-w-[470px] text-[12px] leading-[1.8] text-white/75">
                    Review incoming requests, coordinate active operators,
                    and keep track of every collection from approval to
                    completion.
                  </p>
                </div>

                <button
                  onClick={refreshAll}
                  disabled={refreshing}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-4 text-[11px] font-bold text-white transition hover:bg-white/20 disabled:opacity-60 md:self-end"
                >
                  <RefreshCw
                    size={14}
                    className={refreshing ? "animate-spin" : ""}
                  />
                  Refresh requests
                </button>
              </div>
            </motion.section>

            {/* Statistics */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ delay: 0.08, duration: 0.4 }}
              className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4"
            >
              {[
                {
                  label: "Total requests",
                  value: stats.total,
                  icon: FileText,
                  color: "bg-[#EDF2E8] text-[#45652E]",
                },
                {
                  label: "Awaiting review",
                  value: stats.requested,
                  icon: Clock3,
                  color: "bg-[#FFF3DF] text-[#98621D]",
                },
                {
                  label: "In progress",
                  value: stats.inProgress,
                  icon: Truck,
                  color: "bg-[#EAF0F8] text-[#496A91]",
                },
                {
                  label: "Completed",
                  value: stats.completed,
                  icon: CheckCircle2,
                  color: "bg-[#E8F3EA] text-[#387347]",
                },
              ].map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-[#E8E6DC] bg-white p-4 md:p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-semibold text-[#929589] md:text-[11px]">
                          {stat.label}
                        </p>
                        <p className="mt-2 font-[family-name:var(--font-plus-jakarta-sans)] text-[25px] font-extrabold tracking-tight text-[#284615] md:text-[29px]">
                          {stat.value}
                        </p>
                      </div>
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.color}`}
                      >
                        <Icon size={17} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.div>

            {/* Filters */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ delay: 0.13, duration: 0.4 }}
              className="mb-5 rounded-2xl border border-[#E8E6DC] bg-white p-4 md:p-5"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDF2E8] text-[#45652E]">
                    <Filter size={15} />
                  </div>
                  <div>
                    <h3 className="text-[12px] font-bold text-[#284615]">
                      Find requests
                    </h3>
                    <p className="text-[10px] text-[#929589]">
                      Search and filter collection records
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("ALL");
                    setPaymentFilter("ALL");
                  }}
                  className="text-[10px] font-bold text-[#45652E] transition hover:text-[#284615]"
                >
                  Clear filters
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.5fr_1fr_1fr]">
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A496]"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search request number or customer..."
                    className="h-11 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] pl-10 pr-3 text-[11px] text-[#284615] outline-none transition placeholder:text-[#A0A496] focus:border-[#789267] focus:bg-white"
                  />
                </div>

                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="h-11 w-full appearance-none rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-3.5 pr-9 text-[11px] font-semibold text-[#45652E] outline-none transition focus:border-[#789267] focus:bg-white"
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status === "ALL"
                          ? "All request statuses"
                          : formatStatus(status)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#929589]"
                  />
                </div>

                <div className="relative">
                  <select
                    value={paymentFilter}
                    onChange={(event) => setPaymentFilter(event.target.value)}
                    className="h-11 w-full appearance-none rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-3.5 pr-9 text-[11px] font-semibold text-[#45652E] outline-none transition focus:border-[#789267] focus:bg-white"
                  >
                    {paymentOptions.map((status) => (
                      <option key={status} value={status}>
                        {status === "ALL"
                          ? "All payment statuses"
                          : formatStatus(status)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#929589]"
                  />
                </div>
              </div>
            </motion.section>

            {/* Request list */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ delay: 0.18, duration: 0.4 }}
              className="overflow-hidden rounded-2xl border border-[#E8E6DC] bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EFE8] px-5 py-4 md:px-6">
                <div>
                  <h3 className="text-[13px] font-bold text-[#284615]">
                    All collection requests
                  </h3>
                  <p className="mt-1 text-[10px] text-[#929589]">
                    {requests.length}{" "}
                    {requests.length === 1 ? "record" : "records"} found
                  </p>
                </div>

                <div className="flex items-center gap-2 text-[10px] font-medium text-[#929589]">
                  <ArrowDownUp size={13} />
                  Newest first
                </div>
              </div>

              {error && (
                <div className="m-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      size={16}
                      className="mt-0.5 shrink-0 text-[#A34F38]"
                    />
                    <p className="text-[11px] leading-relaxed text-[#93442F]">
                      {error}
                    </p>
                  </div>
                  <button
                    onClick={() => void loadRequests()}
                    className="shrink-0 rounded-lg bg-white px-3 py-2 text-[10px] font-bold text-[#A34F38] transition hover:bg-red-100"
                  >
                    Try again
                  </button>
                </div>
              )}

              {loading ? (
                <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
                  <LoaderCircle
                    size={26}
                    className="animate-spin text-[#45652E]"
                  />
                  <p className="text-[11px] font-medium text-[#929589]">
                    Loading collection requests...
                  </p>
                </div>
              ) : requests.length === 0 ? (
                <div className="flex min-h-[300px] flex-col items-center justify-center px-6 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDF2E8] text-[#45652E]">
                    <FileText size={24} />
                  </div>
                  <h4 className="text-[14px] font-bold text-[#284615]">
                    No requests found
                  </h4>
                  <p className="mt-1 max-w-[300px] text-[11px] leading-relaxed text-[#929589]">
                    No collection requests match your current search or
                    filters.
                  </p>
                  <button
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("ALL");
                      setPaymentFilter("ALL");
                    }}
                    className="mt-4 rounded-xl bg-[#284615] px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#3F5E2A]"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto lg:block">
                    <table className="w-full min-w-[900px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-[#F0EFE8] bg-[#FCFCF9]">
                          {[
                            "Request",
                            "Customer",
                            "Pickup",
                            "Estimated fee",
                            "Request status",
                            "Payment",
                            "Actions",
                          ].map((heading) => (
                            <th
                              key={heading}
                              className="px-5 py-3.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#929589]"
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {paginatedRequests.map((request) => (
                          <tr
                            key={request._id}
                            className="border-b border-[#F3F2EC] transition hover:bg-[#FCFCF9]"
                          >
                            <td className="px-5 py-4">
                              <p className="text-[11px] font-extrabold text-[#284615]">
                                {request.requestNumber || "Request"}
                              </p>
                              <p className="mt-1 text-[9px] text-[#A0A496]">
                                {formatDate(request.createdAt)}
                              </p>
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center gap-2.5">
                                {request.customer?.image ? (
                                  <Image
                                    src={request.customer.image}
                                    alt={request.customer.name || "Customer"}
                                    width={32}
                                    height={32}
                                    className="h-8 w-8 rounded-full object-cover"
                                    unoptimized
                                  />
                                ) : (
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EDF2E8] text-[9px] font-bold text-[#45652E]">
                                    {getInitials(request.customer?.name)}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="max-w-[145px] truncate text-[10px] font-bold text-[#284615]">
                                    {request.customer?.name || "Unknown customer"}
                                  </p>
                                  <p className="max-w-[145px] truncate text-[9px] text-[#929589]">
                                    {request.customer?.email || "—"}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <p className="max-w-[150px] truncate text-[10px] font-semibold text-[#454A3F]">
                                {request.address?.area || "—"}
                              </p>
                              <p className="mt-1 text-[9px] text-[#929589]">
                                {formatDate(request.preferredDate)}
                              </p>
                            </td>

                            <td className="px-5 py-4">
                              <p className="text-[11px] font-bold text-[#284615]">
                                {formatCurrency(getRequestFee(request))}
                              </p>
                              <p className="mt-1 text-[9px] text-[#929589]">
                                {getRequestWeight(request)} kg estimated
                              </p>
                            </td>

                            <td className="px-5 py-4">
                              <StatusBadge status={request.status} />
                            </td>

                            <td className="px-5 py-4">
                              <StatusBadge status={request.paymentStatus} />
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => void openDetails(request)}
                                  title="View details"
                                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E6DC] text-[#45652E] transition hover:border-[#B9C7AC] hover:bg-[#EDF2E8]"
                                >
                                  <Eye size={14} />
                                </button>

                                {canApprove(request) && (
                                  <button
                                    onClick={() =>
                                      openAction("approve", request)
                                    }
                                    title="Approve request"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#284615] text-white transition hover:bg-[#3F5E2A]"
                                  >
                                    <Check size={14} />
                                  </button>
                                )}

                                {canReassign(request) && (
                                  <button
                                    onClick={() =>
                                      openAction("reassign", request)
                                    }
                                    title="Reassign operator"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E6DC] text-[#45652E] transition hover:bg-[#EDF2E8]"
                                  >
                                    <Truck size={14} />
                                  </button>
                                )}

                                {canReject(request) && (
                                  <button
                                    onClick={() =>
                                      openAction("reject", request)
                                    }
                                    title="Reject request"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F0DDD7] text-[#A34F38] transition hover:bg-red-50"
                                  >
                                    <X size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile and tablet cards */}
                  <div className="space-y-3 p-4 lg:hidden">
                    {paginatedRequests.map((request) => (
                      <div
                        key={request._id}
                        className="rounded-xl border border-[#E8E6DC] bg-[#FCFCF9] p-4"
                      >
                        <div className="mb-3 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-extrabold text-[#284615]">
                              {request.requestNumber || "Collection request"}
                            </p>
                            <p className="mt-1 text-[9px] text-[#929589]">
                              Submitted {formatDate(request.createdAt)}
                            </p>
                          </div>
                          <StatusBadge status={request.status} />
                        </div>

                        <div className="mb-3 flex items-center gap-2.5">
                          {request.customer?.image ? (
                            <Image
                              src={request.customer.image}
                              alt={request.customer.name || "Customer"}
                              width={34}
                              height={34}
                              className="h-[34px] w-[34px] rounded-full object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#EDF2E8] text-[10px] font-bold text-[#45652E]">
                              {getInitials(request.customer?.name)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-bold text-[#284615]">
                              {request.customer?.name || "Unknown customer"}
                            </p>
                            <p className="truncate text-[9px] text-[#929589]">
                              {request.customer?.email || "—"}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 border-y border-[#EDECE5] py-3">
                          <div>
                            <p className="text-[9px] text-[#929589]">Pickup area</p>
                            <p className="mt-1 truncate text-[10px] font-semibold text-[#454A3F]">
                              {request.address?.area || "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-[9px] text-[#929589]">Pickup date</p>
                            <p className="mt-1 text-[10px] font-semibold text-[#454A3F]">
                              {formatDate(request.preferredDate)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[9px] text-[#929589]">Estimated fee</p>
                            <p className="mt-1 text-[11px] font-bold text-[#284615]">
                              {formatCurrency(getRequestFee(request))}
                            </p>
                          </div>
                          <div>
                            <p className="text-[9px] text-[#929589]">Payment</p>
                            <div className="mt-1">
                              <StatusBadge status={request.paymentStatus} />
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            onClick={() => void openDetails(request)}
                            className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#DDE3D6] bg-white text-[10px] font-bold text-[#45652E] transition hover:bg-[#EDF2E8]"
                          >
                            <Eye size={13} />
                            Details
                          </button>

                          {canApprove(request) && (
                            <button
                              onClick={() => openAction("approve", request)}
                              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#284615] text-[10px] font-bold text-white transition hover:bg-[#3F5E2A]"
                            >
                              <Check size={13} />
                              Approve
                            </button>
                          )}

                          {canReassign(request) && (
                            <button
                              onClick={() => openAction("reassign", request)}
                              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#DDE3D6] bg-white text-[10px] font-bold text-[#45652E] transition hover:bg-[#EDF2E8]"
                            >
                              <Truck size={13} />
                              Reassign
                            </button>
                          )}

                          {canReject(request) && (
                            <button
                              onClick={() => openAction("reject", request)}
                              className="flex h-9 w-10 shrink-0 items-center justify-center rounded-lg border border-[#F0DDD7] bg-white text-[#A34F38] transition hover:bg-red-50"
                              title="Reject request"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pagination */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EFE8] px-5 py-4 md:px-6">
                    <p className="text-[10px] text-[#929589]">
                      Showing{" "}
                      <span className="font-bold text-[#45652E]">
                        {(currentPage - 1) * pageSize + 1}
                      </span>
                      {"–"}
                      <span className="font-bold text-[#45652E]">
                        {Math.min(currentPage * pageSize, requests.length)}
                      </span>{" "}
                      of{" "}
                      <span className="font-bold text-[#45652E]">
                        {requests.length}
                      </span>{" "}
                      requests
                    </p>

                    <div className="flex items-center gap-1.5">
                      <button
                        disabled={currentPage === 1}
                        onClick={() =>
                          setCurrentPage((page) => Math.max(1, page - 1))
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E6DC] text-[#45652E] transition hover:bg-[#EDF2E8] disabled:cursor-not-allowed disabled:opacity-35"
                        aria-label="Previous page"
                      >
                        <ChevronLeft size={15} />
                      </button>

                      <span className="min-w-[72px] text-center text-[10px] font-bold text-[#45652E]">
                        {currentPage} / {totalPages}
                      </span>

                      <button
                        disabled={currentPage >= totalPages}
                        onClick={() =>
                          setCurrentPage((page) =>
                            Math.min(totalPages, page + 1)
                          )
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E6DC] text-[#45652E] transition hover:bg-[#EDF2E8] disabled:cursor-not-allowed disabled:opacity-35"
                        aria-label="Next page"
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.section>

           {/* Footer */}
<footer className="mx-4 mt-5 grid grid-cols-1 items-center gap-3 border-t border-[#E8E6DC] bg-[#FAF9F4] pb-3 pt-5 text-center text-[11px] font-normal text-[#929589] sm:mx-6 sm:grid-cols-[1fr_auto_1fr] lg:mx-8">
  <div className="hidden sm:block" />

  <p className="text-center sm:whitespace-nowrap">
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

      {/* Request details modal */}
      <AnimatePresence>
        {selectedRequest && (
          <ModalShell
            wide
            onClose={() => {
              if (!detailLoading) setSelectedRequest(null);
            }}
          >
            <div className="flex items-start justify-between border-b border-[#E8E6DC] bg-white px-5 py-4 md:px-7">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#929589]">
                  Collection record
                </p>
                <h3 className="mt-1 font-[family-name:var(--font-plus-jakarta-sans)] text-[17px] font-extrabold text-[#284615]">
                  Request details
                </h3>
                <p className="mt-1 text-[10px] text-[#929589]">
                  {selectedRequest.requestNumber || "Collection request"}
                </p>
              </div>
              <button
                onClick={() => setSelectedRequest(null)}
                disabled={detailLoading}
                className="rounded-lg border border-[#E8E6DC] p-2 text-[#74796D] transition hover:bg-[#FAF9F4]"
                aria-label="Close details"
              >
                <X size={17} />
              </button>
            </div>

            <div className="overflow-y-auto p-5 md:p-7">
              {detailLoading ? (
                <div className="flex min-h-[250px] items-center justify-center">
                  <LoaderCircle
                    size={26}
                    className="animate-spin text-[#45652E]"
                  />
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selectedRequest.status} />
                    <StatusBadge status={selectedRequest.paymentStatus} />
                    <span className="text-[10px] text-[#929589]">
                      Created {formatDateTime(selectedRequest.createdAt)}
                    </span>
                  </div>

                  {/* Customer */}
                  <section>
                    <SectionLabel>Customer information</SectionLabel>
                    <div className="rounded-xl border border-[#E8E6DC] bg-white p-4">
                      <div className="flex items-center gap-3">
                        {selectedRequest.customer?.image ? (
                          <Image
                            src={selectedRequest.customer.image}
                            alt={selectedRequest.customer.name || "Customer"}
                            width={45}
                            height={45}
                            className="h-[45px] w-[45px] rounded-full object-cover"
                            unoptimized
                          />
                        ) : (
                          <div className="flex h-[45px] w-[45px] items-center justify-center rounded-full bg-[#EDF2E8] text-[13px] font-bold text-[#45652E]">
                            {getInitials(selectedRequest.customer?.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[12px] font-bold text-[#284615]">
                            {selectedRequest.customer?.name || "Unknown customer"}
                          </p>
                          <p className="mt-0.5 break-all text-[10px] text-[#929589]">
                            {selectedRequest.customer?.email || "No email"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#F0EFE8] pt-3 sm:grid-cols-2">
                        <div className="flex items-center gap-2 text-[10px] text-[#74796D]">
                          <Mail size={13} className="shrink-0 text-[#929589]" />
                          <span className="break-all">
                            {selectedRequest.customer?.email || "No email provided"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-[#74796D]">
                          <Phone size={13} className="shrink-0 text-[#929589]" />
                          {selectedRequest.customer?.phone || "No phone provided"}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Waste items */}
                  <section>
                    <div className="mb-2 flex items-center justify-between">
                      <SectionLabel>Waste categories</SectionLabel>
                      <span className="text-[9px] font-semibold text-[#929589]">
                        {selectedItems.length}{" "}
                        {selectedItems.length === 1 ? "category" : "categories"}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {selectedItems.map((item, index) => (
                        <div
                          key={`${item.categoryName}-${index}`}
                          className="rounded-xl border border-[#E8E6DC] bg-white p-3.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDF2E8] text-[#45652E]">
                                <Leaf size={15} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[11px] font-bold text-[#284615]">
                                  {item.categoryName}
                                </p>
                                <p className="mt-1 text-[9px] text-[#929589]">
                                  {formatCurrency(item.unitPrice)} / kg
                                </p>
                              </div>
                            </div>
                            <p className="shrink-0 text-[11px] font-extrabold text-[#284615]">
                              {formatCurrency(item.estimatedFee)}
                            </p>
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#F0EFE8] pt-3 sm:grid-cols-3">
                            <div>
                              <p className="text-[9px] text-[#929589]">
                                Estimated weight
                              </p>
                              <p className="mt-1 text-[10px] font-bold text-[#454A3F]">
                                {item.estimatedWeightKg} kg
                              </p>
                            </div>
                            {typeof item.actualWeightKg === "number" && (
                              <div>
                                <p className="text-[9px] text-[#929589]">
                                  Actual weight
                                </p>
                                <p className="mt-1 text-[10px] font-bold text-[#454A3F]">
                                  {item.actualWeightKg} kg
                                </p>
                              </div>
                            )}
                            {typeof item.finalFee === "number" && (
                              <div>
                                <p className="text-[9px] text-[#929589]">
                                  Final fee
                                </p>
                                <p className="mt-1 text-[10px] font-bold text-[#284615]">
                                  {formatCurrency(item.finalFee)}
                                </p>
                              </div>
                            )}
                          </div>

                          {item.description && (
                            <p className="mt-3 border-t border-[#F0EFE8] pt-3 text-[10px] leading-relaxed text-[#74796D]">
                              {item.description}
                            </p>
                          )}

                          {item.imageUrl && (
                            <a
                              href={item.imageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-bold text-[#45652E] hover:underline"
                            >
                              <Eye size={12} />
                              View category image
                              <ArrowRight size={11} />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-2 flex items-center justify-between rounded-xl bg-[#EDF2E8] px-4 py-3">
                      <div>
                        <p className="text-[9px] font-semibold text-[#45652E]">
                          Total estimated weight
                        </p>
                        <p className="mt-0.5 text-[13px] font-extrabold text-[#284615]">
                          {getRequestWeight(selectedRequest)} kg
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] font-semibold text-[#45652E]">
                          Estimated total fee
                        </p>
                        <p className="mt-0.5 text-[16px] font-extrabold text-[#284615]">
                          {formatCurrency(getRequestFee(selectedRequest))}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Pickup address */}
                  <section>
                    <SectionLabel>Pickup information</SectionLabel>
                    <div className="rounded-xl border border-[#E8E6DC] bg-white p-4">
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDF2E8] text-[#45652E]">
                          <MapPin size={15} />
                        </div>
                        <div>
                          <p className="text-[11px] font-bold text-[#284615]">
                            {selectedRequest.address?.street}
                          </p>
                          <p className="mt-1 text-[10px] text-[#74796D]">
                            {[
                              selectedRequest.address?.area,
                              selectedRequest.address?.city,
                              selectedRequest.address?.postalCode,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                          {selectedRequest.address?.additionalDetails && (
                            <p className="mt-2 text-[10px] leading-relaxed text-[#929589]">
                              {selectedRequest.address.additionalDetails}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#F0EFE8] pt-3">
                        <div>
                          <p className="text-[9px] text-[#929589]">
                            Preferred date
                          </p>
                          <p className="mt-1 text-[10px] font-bold text-[#454A3F]">
                            {formatDate(selectedRequest.preferredDate)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] text-[#929589]">
                            Preferred time
                          </p>
                          <p className="mt-1 text-[10px] font-bold text-[#454A3F]">
                            {selectedRequest.preferredTimeSlot || "—"}
                          </p>
                        </div>
                        {selectedRequest.scheduledDate && (
                          <div>
                            <p className="text-[9px] text-[#929589]">
                              Scheduled date
                            </p>
                            <p className="mt-1 text-[10px] font-bold text-[#454A3F]">
                              {formatDate(selectedRequest.scheduledDate)}
                            </p>
                          </div>
                        )}
                        {selectedRequest.collectionDate && (
                          <div>
                            <p className="text-[9px] text-[#929589]">
                              Collection date
                            </p>
                            <p className="mt-1 text-[10px] font-bold text-[#454A3F]">
                              {formatDateTime(selectedRequest.collectionDate)}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Operator */}
                  <section>
                    <SectionLabel>Assigned operator</SectionLabel>
                    <div className="rounded-xl border border-[#E8E6DC] bg-white p-4">
                      {selectedRequest.operator ? (
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EDF2E8] text-[11px] font-bold text-[#45652E]">
                            {getInitials(selectedRequest.operator.name)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold text-[#284615]">
                              {selectedRequest.operator.name}
                            </p>
                            <p className="mt-1 break-all text-[10px] text-[#929589]">
                              {selectedRequest.operator.email}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2 py-1 text-[9px] font-bold ${
                              selectedRequest.operator.isActive
                                ? "bg-green-50 text-green-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {selectedRequest.operator.isActive
                              ? "Active"
                              : "Inactive"}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-[10px] text-[#929589]">
                          <UserRound size={15} />
                          No operator assigned yet.
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Additional information */}
                  {(selectedRequest.description ||
                    selectedRequest.rejectionReason ||
                    selectedRequest.cancellationReason ||
                    selectedRequest.collectionNotes ||
                    selectedRequest.recyclingNotes ||
                    selectedRequest.collectionProofImageUrl) && (
                    <section>
                      <SectionLabel>Additional information</SectionLabel>
                      <div className="space-y-3 rounded-xl border border-[#E8E6DC] bg-white p-4">
                        {selectedRequest.description && (
                          <div>
                            <p className="text-[9px] font-bold text-[#929589]">
                              Customer description
                            </p>
                            <p className="mt-1 text-[10px] leading-relaxed text-[#454A3F]">
                              {selectedRequest.description}
                            </p>
                          </div>
                        )}

                        {selectedRequest.rejectionReason && (
                          <div>
                            <p className="text-[9px] font-bold text-[#A34F38]">
                              Rejection reason
                            </p>
                            <p className="mt-1 text-[10px] leading-relaxed text-[#454A3F]">
                              {selectedRequest.rejectionReason}
                            </p>
                          </div>
                        )}

                        {selectedRequest.cancellationReason && (
                          <div>
                            <p className="text-[9px] font-bold text-[#A34F38]">
                              Cancellation reason
                            </p>
                            <p className="mt-1 text-[10px] leading-relaxed text-[#454A3F]">
                              {selectedRequest.cancellationReason}
                            </p>
                          </div>
                        )}

                        {selectedRequest.collectionNotes && (
                          <div>
                            <p className="text-[9px] font-bold text-[#929589]">
                              Collection notes
                            </p>
                            <p className="mt-1 text-[10px] leading-relaxed text-[#454A3F]">
                              {selectedRequest.collectionNotes}
                            </p>
                          </div>
                        )}

                        {selectedRequest.recyclingNotes && (
                          <div>
                            <p className="text-[9px] font-bold text-[#929589]">
                              Recycling notes
                            </p>
                            <p className="mt-1 text-[10px] leading-relaxed text-[#454A3F]">
                              {selectedRequest.recyclingNotes}
                            </p>
                          </div>
                        )}

                        {selectedRequest.collectionProofImageUrl && (
                          <a
                            href={selectedRequest.collectionProofImageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#45652E] hover:underline"
                          >
                            <Eye size={12} />
                            View collection proof
                            <ArrowRight size={11} />
                          </a>
                        )}
                      </div>
                    </section>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 border-t border-[#E8E6DC] pt-4">
                    {canApprove(selectedRequest) && (
                      <>
                        <button
                          onClick={() => {
                            const request = selectedRequest;
                            setSelectedRequest(null);
                            openAction("approve", request);
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#284615] px-4 py-3 text-[10px] font-bold text-white transition hover:bg-[#3F5E2A]"
                        >
                          <Check size={14} />
                          Approve request
                        </button>
                        <button
                          onClick={() => {
                            const request = selectedRequest;
                            setSelectedRequest(null);
                            openAction("reject", request);
                          }}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#F0DDD7] bg-white px-4 py-3 text-[10px] font-bold text-[#A34F38] transition hover:bg-red-50"
                        >
                          <X size={14} />
                          Reject
                        </button>
                      </>
                    )}

                    {canReassign(selectedRequest) && (
                      <button
                        onClick={() => {
                          const request = selectedRequest;
                          setSelectedRequest(null);
                          openAction("reassign", request);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#284615] px-4 py-3 text-[10px] font-bold text-white transition hover:bg-[#3F5E2A]"
                      >
                        <Truck size={14} />
                        Reassign operator
                      </button>
                    )}

                    {!canApprove(selectedRequest) &&
                      !canReassign(selectedRequest) && (
                        <p className="w-full rounded-xl bg-[#F4F5EF] px-4 py-3 text-center text-[10px] leading-relaxed text-[#74796D]">
                          No administrative actions are currently available
                          for this request status.
                        </p>
                      )}
                  </div>
                </div>
              )}
            </div>
          </ModalShell>
        )}
      </AnimatePresence>

      {/* Approve / reassign / reject modal */}
      <AnimatePresence>
        {actionType && actionRequest && (
          <ModalShell onClose={closeAction}>
            <div className="flex items-start justify-between border-b border-[#E8E6DC] bg-white px-5 py-4">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#929589]">
                  {actionType === "approve"
                    ? "Review request"
                    : actionType === "reassign"
                      ? "Operator management"
                      : "Request decision"}
                </p>
                <h3 className="mt-1 font-[family-name:var(--font-plus-jakarta-sans)] text-[16px] font-extrabold text-[#284615]">
                  {actionType === "approve"
                    ? "Approve collection request"
                    : actionType === "reassign"
                      ? "Reassign operator"
                      : "Reject collection request"}
                </h3>
                <p className="mt-1 text-[10px] text-[#929589]">
                  {actionRequest.requestNumber || "Collection request"}
                </p>
              </div>
              <button
                onClick={closeAction}
                disabled={submitting}
                className="rounded-lg border border-[#E8E6DC] p-2 text-[#74796D] transition hover:bg-[#FAF9F4]"
                aria-label="Close action dialog"
              >
                <X size={17} />
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto p-5">
              {actionType === "approve" && (
                <div className="rounded-xl border border-[#DDE7D5] bg-[#EDF2E8] p-3.5">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      size={17}
                      className="mt-0.5 shrink-0 text-[#45652E]"
                    />
                    <p className="text-[10px] leading-relaxed text-[#45652E]">
                      Approving this request will assign the selected active
                      operator. You can also set a scheduled pickup date.
                    </p>
                  </div>
                </div>
              )}

              {actionType === "reassign" && (
                <div className="rounded-xl border border-[#E8E6DC] bg-white p-3.5">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      size={16}
                      className="mt-0.5 shrink-0 text-[#8A4A18]"
                    />
                    <p className="text-[10px] leading-relaxed text-[#74796D]">
                      Operator reassignment is available only before
                      collection begins and before payment is completed.
                    </p>
                  </div>
                </div>
              )}

              {actionType === "reject" && (
                <div className="rounded-xl border border-red-100 bg-red-50 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      size={16}
                      className="mt-0.5 shrink-0 text-[#A34F38]"
                    />
                    <p className="text-[10px] leading-relaxed text-[#93442F]">
                      This action will reject the newly requested collection.
                      A rejection reason is required.
                    </p>
                  </div>
                </div>
              )}

              {actionType !== "reject" ? (
                <>
                  <div>
                    <label className="mb-2 block text-[10px] font-bold text-[#454A3F]">
                      Select active operator
                      <span className="ml-1 text-[#A34F38]">*</span>
                    </label>

                    <div className="relative">
                      <select
                        value={selectedOperatorId}
                        onChange={(event) =>
                          setSelectedOperatorId(event.target.value)
                        }
                        className="h-12 w-full appearance-none rounded-xl border border-[#E8E6DC] bg-white px-3.5 pr-10 text-[11px] font-semibold text-[#284615] outline-none transition focus:border-[#789267]"
                      >
                        <option value="">Choose an operator</option>
                        {operators.map((operator) => {
                          const id = operator.id || operator._id || "";

                          const areaNames = operator.serviceAreas?.length
                            ? operator.serviceAreas
                                .map((area) =>
                                  [area.name, area.district, area.city]
                                    .filter(Boolean)
                                    .join(", ")
                                )
                                .join(" / ")
                            : "No area assigned";

                          return (
                            <option key={id} value={id}>
                              {operator.name} — {areaNames} — {operator.email}
                            </option>
                          );
                        })}
                      </select>
                      <ChevronDown
                        size={15}
                        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#929589]"
                      />
                    </div>

                    {operators.length === 0 && (
                      <p className="mt-2 text-[10px] leading-relaxed text-[#A34F38]">
                        No active operators are available. Please activate an
                        operator before continuing.
                      </p>
                    )}
                  </div>

                  {actionType === "approve" && (
                    <div>
                      <label className="mb-2 block text-[10px] font-bold text-[#454A3F]">
                        Scheduled pickup date{" "}
                        <span className="font-normal text-[#929589]">
                          (Optional)
                        </span>
                      </label>
                      <div className="relative">
                        <CalendarDays
                          size={15}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929589]"
                        />
                        <input
                          type="date"
                          value={scheduledDate}
                          min={new Date().toISOString().slice(0, 10)}
                          onChange={(event) =>
                            setScheduledDate(event.target.value)
                          }
                          className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-white pl-10 pr-3 text-[11px] font-semibold text-[#284615] outline-none transition focus:border-[#789267]"
                        />
                      </div>
                      <p className="mt-2 text-[9px] leading-relaxed text-[#929589]">
                        If you leave this empty, the request will be approved
                        without a scheduled date. The customer&apos;s preferred
                        pickup date remains unchanged.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <label className="mb-2 block text-[10px] font-bold text-[#454A3F]">
                    Reason for rejection
                    <span className="ml-1 text-[#A34F38]">*</span>
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(event) =>
                      setRejectionReason(event.target.value.slice(0, 500))
                    }
                    rows={4}
                    placeholder="Explain why this collection request cannot be accepted..."
                    className="w-full resize-none rounded-xl border border-[#E8E6DC] bg-white px-3.5 py-3 text-[11px] leading-relaxed text-[#284615] outline-none transition placeholder:text-[#A0A496] focus:border-[#789267]"
                  />
                  <div className="mt-1.5 flex justify-between text-[9px] text-[#929589]">
                    <span>Minimum 5 characters</span>
                    <span>{rejectionReason.length}/500</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-[#E8E6DC] bg-white px-5 py-4 sm:flex-row sm:justify-end">
              <button
                onClick={closeAction}
                disabled={submitting}
                className="h-10 rounded-xl border border-[#E8E6DC] px-5 text-[10px] font-bold text-[#74796D] transition hover:bg-[#FAF9F4] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={submitAction}
                disabled={
                  submitting ||
                  (actionType !== "reject" &&
                    (!selectedOperatorId || operators.length === 0)) ||
                  (actionType === "reject" &&
                    rejectionReason.trim().length < 5)
                }
                className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-[10px] font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  actionType === "reject"
                    ? "bg-[#A34F38] hover:bg-[#8D412E]"
                    : "bg-[#284615] hover:bg-[#3F5E2A]"
                }`}
              >
                {submitting ? (
                  <>
                    <LoaderCircle size={14} className="animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    {actionType === "approve" ? (
                      <Check size={14} />
                    ) : actionType === "reassign" ? (
                      <Truck size={14} />
                    ) : (
                      <XCircle size={14} />
                    )}
                    {actionType === "approve"
                      ? "Approve request"
                      : actionType === "reassign"
                        ? "Confirm reassignment"
                        : "Reject request"}
                  </>
                )}
              </button>
            </div>
          </ModalShell>
        )}
      </AnimatePresence>
    </div>
  );
}