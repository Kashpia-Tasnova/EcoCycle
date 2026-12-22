
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  AlertCircle,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  Recycle,
  RefreshCw,
  Search,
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

interface RequestItem {
  categoryId?: string;
  categoryName?: string;
  estimatedWeightKg?: number;
  actualWeightKg?: number;
  unitPrice?: number;
  estimatedFee?: number;
  recyclableWeightKg?: number;
  nonRecyclableWeightKg?: number;
  recyclingStatus?: "PENDING" | "PROCESSED";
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
  requestNumber?: string;
  customerId: string;
  customer?: RequestCustomer | null;
  operatorId?: string;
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
  scheduledTimeSlot?: string;
  collectionDate?: string | Date;
  status: string;
  paymentStatus?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  recyclingCenterId?: string;
  recyclingNotes?: string;
}

interface RequestsResponse {
  success: boolean;
  message?: string;
  data: AssignedRequest[];
  total: number;
}

interface RecyclingCenter {
  _id: string;
  name: string;
  address: string;
  city: string;
  district: string;
  acceptedMaterials?: string[];
  isActive: boolean;
}

interface RecyclingCentersResponse {
  success: boolean;
  message?: string;
  data: RecyclingCenter[];
}

interface RecyclingWeightEntry {
  categoryId: string;
  recyclableWeightKg: string;
  nonRecyclableWeightKg: string;
}

type RequestFilter = "ALL" | "PENDING" | "COMPLETED";

const navigationItems = [
  { label: "Overview", href: "/operator/dashboard", icon: Activity },
  {
    label: "My Assigned Requests",
    href: "/operator/requests",
    icon: PackageCheck,
  },
  {
    label: "Recycling Management",
    href: "/operator/recycling",
    icon: Recycle,
    active: true,
  },
  { label: "My Profile", href: "/operator/profile", icon: UserRound },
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
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string | Date | null) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 3,
  }).format(value);
}

function formatCurrency(value?: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "Not available";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function getActualWeight(request: AssignedRequest) {
  if (typeof request.actualWeightKg === "number") {
    return request.actualWeightKg;
  }

  return (
    request.items?.reduce(
      (total, item) => total + (item.actualWeightKg || 0),
      0
    ) || 0
  );
}

function createRecyclingEntries(
  items: RequestItem[]
): RecyclingWeightEntry[] {
  return items.map((item) => ({
    categoryId: item.categoryId || "",
    recyclableWeightKg:
      typeof item.recyclableWeightKg === "number"
        ? String(item.recyclableWeightKg)
        : "",
    nonRecyclableWeightKg:
      typeof item.nonRecyclableWeightKg === "number"
        ? String(item.nonRecyclableWeightKg)
        : "",
  }));
}

function PageSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-[#FAF9F4] p-5 md:p-8">
      <div className="mx-auto max-w-7xl space-y-7">
        <div className="h-8 w-64 rounded-xl bg-[#E9E8DF]" />
        <div className="h-36 rounded-3xl bg-[#E9E8DF]" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-64 rounded-2xl bg-[#E9E8DF]" />
          <div className="h-64 rounded-2xl bg-[#E9E8DF]" />
        </div>
      </div>
    </div>
  );
}

export default function OperatorRecyclingPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<OperatorProfile | null>(null);
  const [requests, setRequests] = useState<AssignedRequest[]>([]);
  const [recyclingCenters, setRecyclingCenters] = useState<RecyclingCenter[]>(
    []
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [centersLoading, setCentersLoading] = useState(false);
  const [centerError, setCenterError] = useState("");

  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [selectedRecyclingCenter, setSelectedRecyclingCenter] = useState("");
  const [recyclingEntries, setRecyclingEntries] = useState<
    RecyclingWeightEntry[]
  >([]);
  const [recyclingNotes, setRecyclingNotes] = useState("");

  const [search, setSearch] = useState("");
  const [requestFilter, setRequestFilter] = useState<RequestFilter>("ALL");
  const [submitting, setSubmitting] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const loadRecyclingCenters = useCallback(async () => {
    try {
      setCentersLoading(true);
      setCenterError("");

      const response = await authenticatedFetch(
        "/api/recycling-centers/active"
      );
      const result: RecyclingCentersResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load active recycling centers."
        );
      }

      setRecyclingCenters(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      console.error("Load recycling centers error:", err);
      setCenterError(
        err instanceof Error
          ? err.message
          : "Unable to load active recycling centers."
      );
    } finally {
      setCentersLoading(false);
    }
  }, []);

  const loadRequests = useCallback(async () => {
    const [pendingResponse, completedResponse] = await Promise.all([
      authenticatedFetch("/api/operators/requests?status=PAID&search="),
      authenticatedFetch("/api/operators/requests?status=COMPLETED&search="),
    ]);

    if (pendingResponse.status === 401 || completedResponse.status === 401) {
      toast.error("Your session has expired. Please log in again.");
      router.replace("/login");
      return;
    }

    if (!pendingResponse.ok || !completedResponse.ok) {
      throw new Error("Unable to load your recycling requests.");
    }

    const [pendingResult, completedResult]: [
      RequestsResponse,
      RequestsResponse,
    ] = await Promise.all([
      pendingResponse.json(),
      completedResponse.json(),
    ]);

    if (!pendingResult.success || !completedResult.success) {
      throw new Error(
        pendingResult.message ||
          completedResult.message ||
          "Unable to load your recycling requests."
      );
    }

    const pending = Array.isArray(pendingResult.data)
      ? pendingResult.data.filter(
          (request) =>
            request.status === "PAID" && request.paymentStatus === "PAID"
        )
      : [];

    const completed = Array.isArray(completedResult.data)
      ? completedResult.data.filter(
          (request) => request.status === "COMPLETED"
        )
      : [];

    const combined = [...pending, ...completed];

    setRequests(combined);

    setSelectedRequestId((current) =>
      current && pending.some((request) => request._id === current)
        ? current
        : ""
    );
  }, [router]);

  const loadPageData = useCallback(async () => {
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
          profileResult.message ||
            "Unable to retrieve your account information."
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

      await Promise.all([loadRequests(), loadRecyclingCenters()]);
    } catch (err) {
      console.error("Operator recycling page error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading recycling management."
      );
    } finally {
      setLoading(false);
    }
  }, [loadRecyclingCenters, loadRequests, router]);

  useEffect(() => {
    void loadPageData();
  }, [loadPageData]);

  const pendingRequests = useMemo(
    () =>
      requests.filter(
        (request) =>
          request.status === "PAID" && request.paymentStatus === "PAID"
      ),
    [requests]
  );

  const completedRequests = useMemo(
    () => requests.filter((request) => request.status === "COMPLETED"),
    [requests]
  );

  const selectedRequest = useMemo(
    () =>
      pendingRequests.find((request) => request._id === selectedRequestId) ||
      null,
    [pendingRequests, selectedRequestId]
  );

  const filteredRequests = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    let filtered = requests;

    if (requestFilter === "PENDING") {
      filtered = pendingRequests;
    } else if (requestFilter === "COMPLETED") {
      filtered = completedRequests;
    }

    if (!keyword) return filtered;

    return filtered.filter((request) => {
      const requestNumber = request.requestNumber?.toLowerCase() || "";
      const customerName = request.customer?.name?.toLowerCase() || "";
      const customerEmail = request.customer?.email?.toLowerCase() || "";
      const city = request.address?.city?.toLowerCase() || "";

      return (
        requestNumber.includes(keyword) ||
        customerName.includes(keyword) ||
        customerEmail.includes(keyword) ||
        city.includes(keyword)
      );
    });
  }, [requests, requestFilter, pendingRequests, completedRequests, search]);

  const recyclingTotals = useMemo(
    () =>
      recyclingEntries.reduce(
        (totals, entry) => ({
          recyclable:
            totals.recyclable + (Number(entry.recyclableWeightKg) || 0),
          nonRecyclable:
            totals.nonRecyclable +
            (Number(entry.nonRecyclableWeightKg) || 0),
        }),
        { recyclable: 0, nonRecyclable: 0 }
      ),
    [recyclingEntries]
  );

  const totalCollectedWeight = selectedRequest
    ? getActualWeight(selectedRequest)
    : 0;

  const updateRecyclingEntry = (
    categoryId: string,
    field: "recyclableWeightKg" | "nonRecyclableWeightKg",
    value: string
  ) => {
    setRecyclingEntries((current) =>
      current.map((entry) =>
        entry.categoryId === categoryId
          ? { ...entry, [field]: value }
          : entry
      )
    );
  };

  const handleSelectRequest = (request: AssignedRequest) => {
    if (request.status !== "PAID") {
      toast.error("This request has already completed recycling.");
      return;
    }

    if (!request.items?.length) {
      toast.error(
        "This request does not contain category-wise items and cannot be processed."
      );
      return;
    }

    setSelectedRequestId(request._id);
    setSelectedRecyclingCenter(request.recyclingCenterId || "");
    setRecyclingEntries(createRecyclingEntries(request.items));
    setRecyclingNotes(request.recyclingNotes || "");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setSelectedRequestId("");
    setSelectedRecyclingCenter("");
    setRecyclingEntries([]);
    setRecyclingNotes("");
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

  const handleRecycling = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedRequest) {
      toast.error("Please select a request to process.");
      return;
    }

    if (
      selectedRequest.status !== "PAID" ||
      selectedRequest.paymentStatus !== "PAID"
    ) {
      toast.error("Only fully paid requests can be processed for recycling.");
      return;
    }

    if (!selectedRequest.items?.length) {
      toast.error("Recycling processing requires category-wise request items.");
      return;
    }

    if (!selectedRecyclingCenter) {
      toast.error("Please select a recycling center.");
      return;
    }

    if (recyclingEntries.length !== selectedRequest.items.length) {
      toast.error("Recycling weight details are incomplete.");
      return;
    }

    const payloadItems: {
      categoryId: string;
      recyclableWeightKg: number;
      nonRecyclableWeightKg: number;
    }[] = [];

    for (const item of selectedRequest.items) {
      const categoryId = item.categoryId;

      if (!categoryId) {
        toast.error("A waste category is missing its category ID.");
        return;
      }

      const entry = recyclingEntries.find(
        (candidate) => candidate.categoryId === categoryId
      );

      if (!entry) {
        toast.error("Enter recycling weights for every category.");
        return;
      }

      const recyclable = Number(entry.recyclableWeightKg);
      const nonRecyclable = Number(entry.nonRecyclableWeightKg);
      const collected = Number(item.actualWeightKg);

      if (
        entry.recyclableWeightKg.trim() === "" ||
        entry.nonRecyclableWeightKg.trim() === "" ||
        !Number.isFinite(recyclable) ||
        !Number.isFinite(nonRecyclable) ||
        recyclable < 0 ||
        nonRecyclable < 0
      ) {
        toast.error(
          `Enter valid recycling weights for ${item.categoryName || "each category"}.`
        );
        return;
      }

      if (!Number.isFinite(collected) || collected < 0) {
        toast.error(
          `Actual collected weight is missing for ${item.categoryName || "a category"}.`
        );
        return;
      }

      const processedTotal = recyclable + nonRecyclable;

      if (Math.abs(processedTotal - collected) > 0.001) {
        toast.error(
          `${item.categoryName || "Category"}: recyclable and non-recyclable weights must total ${formatNumber(collected)} kg.`
        );
        return;
      }

      payloadItems.push({
        categoryId,
        recyclableWeightKg: recyclable,
        nonRecyclableWeightKg: nonRecyclable,
      });
    }

    try {
      setSubmitting(true);

      const response = await authenticatedFetch(
        `/api/operators/requests/${selectedRequest._id}/process-recycling`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recyclingCenterId: selectedRecyclingCenter,
            items: payloadItems,
            recyclingNotes: recyclingNotes.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to submit recycling details."
        );
      }

      toast.success("Recycling processing completed successfully.");

      closeForm();

      // Reload both pending and completed requests so the processed request
      // moves into the Completed list instead of disappearing.
      await loadRequests();
    } catch (err) {
      console.error("Recycling processing error:", err);
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to submit recycling details."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !profile) {
    return <PageSkeleton />;
  }

  if (error && !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F4] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8E6DC] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5F4EF] text-[#284615]">
            <AlertCircle size={28} />
          </div>
          <h1 className="mt-6 text-2xl font-bold text-[#1B1C19]">
            Recycling management unavailable
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#74796D]">{error}</p>
          <button
            type="button"
            onClick={() => void loadPageData()}
            className="mt-7 rounded-xl bg-[#284615] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return <PageSkeleton />;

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
                  Recycling Management
                </p>
                <p className="hidden text-xs text-[#74796D] sm:block">
                  Track pending and completed recycling work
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
                        <Bell size={25} className="mx-auto text-[#A3A797]" />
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
            {/* Introduction */}
            <section className="relative isolate overflow-hidden rounded-[24px] bg-[#284615] px-6 py-7 text-white shadow-sm sm:px-8 lg:px-10">
              <div className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full border-[38px] border-white/[0.06]" />
              <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
                <div className="max-w-2xl">
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#E4EBD9]">
                    <Recycle size={13} />
                    RECYCLING WORKSPACE
                  </div>
                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Recycling Management
                  </h1>
                  <p className="mt-3 text-sm leading-6 text-white/75">
                    Process paid collection requests and keep track of every
                    completed recycling activity.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#E4EBD9]">
                      <CheckCircle2 size={14} />
                      Payment verified
                    </span>
                    <span className="text-xs text-white/70">
                      {pendingRequests.length} pending ·{" "}
                      {completedRequests.length} completed
                    </span>
                  </div>
                </div>
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#E4EBD9]">
                  <Recycle size={30} />
                </div>
              </div>
            </section>

            {error && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4">
                <p className="text-sm text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadPageData()}
                  className="shrink-0 text-xs font-bold text-red-700 underline"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Summary cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E8E6DC] bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                    <Clock3 size={19} />
                  </div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] font-bold text-amber-700">
                    PENDING
                  </span>
                </div>
                <p className="mt-4 text-xs font-semibold text-[#74796D]">
                  Awaiting recycling
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#284615]">
                  {pendingRequests.length}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E8E6DC] bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2E8] text-[#45652E]">
                    <CheckCircle2 size={19} />
                  </div>
                  <span className="rounded-full bg-[#EDF2E8] px-3 py-1 text-[10px] font-bold text-[#45652E]">
                    COMPLETED
                  </span>
                </div>
                <p className="mt-4 text-xs font-semibold text-[#74796D]">
                  Completed recycling
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#284615]">
                  {completedRequests.length}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E8E6DC] bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                    <Building2 size={19} />
                  </div>
                  <span className="rounded-full bg-[#F5F4EF] px-3 py-1 text-[10px] font-bold text-[#556349]">
                    ACTIVE
                  </span>
                </div>
                <p className="mt-4 text-xs font-semibold text-[#74796D]">
                  Available recycling centers
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#284615]">
                  {recyclingCenters.length}
                </p>
              </div>
            </section>

            {/* Requests list */}
            <section className="rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-6">
              <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-bold text-[#1B1C19]">
                    Recycling requests
                  </h2>
                  <p className="mt-1 text-xs text-[#929589]">
                    View requests awaiting recycling and requests already
                    completed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadPageData()}
                  disabled={loading}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#DCE2D5] bg-white px-4 text-xs font-semibold text-[#45652E] transition hover:bg-[#F0F2EB] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={loading ? "animate-spin" : ""}
                  />
                  Refresh
                </button>
              </div>

              {/* Status filters */}
              <div className="mb-5 flex flex-wrap gap-2">
                {(
                  [
                    {
                      value: "ALL",
                      label: "All requests",
                      count: requests.length,
                    },
                    {
                      value: "PENDING",
                      label: "Pending",
                      count: pendingRequests.length,
                    },
                    {
                      value: "COMPLETED",
                      label: "Completed",
                      count: completedRequests.length,
                    },
                  ] as const
                ).map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setRequestFilter(filter.value)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      requestFilter === filter.value
                        ? "bg-[#284615] text-white"
                        : "border border-[#E8E6DC] bg-white text-[#62685A] hover:bg-[#F5F4EF]"
                    }`}
                  >
                    {filter.label}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] ${
                        requestFilter === filter.value
                          ? "bg-white/15 text-white"
                          : "bg-[#F0F2EB] text-[#45652E]"
                      }`}
                    >
                      {filter.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative mb-5">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#929589]"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by request number, customer, email, or city..."
                  className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] pl-11 pr-4 text-sm text-[#35412E] outline-none transition placeholder:text-[#A0A395] focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                />
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2].map((item) => (
                    <div
                      key={item}
                      className="h-36 animate-pulse rounded-xl bg-[#F5F4EF]"
                    />
                  ))}
                </div>
              ) : filteredRequests.length ? (
                <div className="space-y-3">
                  {filteredRequests.map((request) => {
                    const isSelected = selectedRequestId === request._id;
                    const isCompleted = request.status === "COMPLETED";
                    const actualWeight = getActualWeight(request);
                    const center = recyclingCenters.find(
                      (item) => item._id === request.recyclingCenterId
                    );

                    const recyclableWeight =
                      request.items?.reduce(
                        (total, item) =>
                          total + (item.recyclableWeightKg || 0),
                        0
                      ) || 0;

                    const nonRecyclableWeight =
                      request.items?.reduce(
                        (total, item) =>
                          total + (item.nonRecyclableWeightKg || 0),
                        0
                      ) || 0;

                    return (
                      <div
                        key={request._id}
                        className={`rounded-xl border p-4 transition ${
                          isSelected
                            ? "border-[#9CAF88] bg-[#F7F9F4]"
                            : isCompleted
                              ? "border-[#DCE7D3] bg-[#FBFCF9]"
                              : "border-[#EEEDE6] bg-white hover:border-[#C8D0BE]"
                        }`}
                      >
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="break-all text-sm font-bold text-[#35412E]">
                                {request.requestNumber || "Collection request"}
                              </p>
                              {isCompleted ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-700">
                                  <CheckCircle2 size={11} />
                                  COMPLETED
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full border border-amber-100 bg-amber-50 px-2.5 py-1 text-[9px] font-bold text-amber-700">
                                  <Clock3 size={11} />
                                  PENDING RECYCLING
                                </span>
                              )}
                            </div>

                            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                                  Customer
                                </p>
                                <p className="mt-1 truncate text-xs font-semibold text-[#556349]">
                                  {request.customer?.name || "Customer"}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                                  Collection date
                                </p>
                                <p className="mt-1 text-xs font-semibold text-[#556349]">
                                  {formatDateTime(request.collectionDate)}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                                  Actual weight
                                </p>
                                <p className="mt-1 text-xs font-semibold text-[#45652E]">
                                  {formatNumber(actualWeight)} kg
                                </p>
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#74796D]">
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin size={13} />
                                {request.address?.city || "City unavailable"}
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <CalendarDays size={13} />
                                Submitted {formatDate(request.createdAt)}
                              </span>
                              <span>
                                {request.items?.length || 0} waste categories
                              </span>
                            </div>

                            {isCompleted && (
                              <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-[#F0F2EB] p-3 sm:grid-cols-3">
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                                    Recycling center
                                  </p>
                                  <p className="mt-1 text-xs font-bold text-[#35412E]">
                                    {center?.name || "Center assigned"}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                                    Recyclable
                                  </p>
                                  <p className="mt-1 text-xs font-bold text-[#45652E]">
                                    {formatNumber(recyclableWeight)} kg
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                                    Non-recyclable
                                  </p>
                                  <p className="mt-1 text-xs font-bold text-[#9A6B31]">
                                    {formatNumber(nonRecyclableWeight)} kg
                                  </p>
                                </div>
                              </div>
                            )}

                            {isCompleted && request.recyclingNotes && (
                              <p className="mt-3 rounded-lg border border-[#E8E6DC] bg-white px-3 py-2 text-xs leading-5 text-[#68745D]">
                                <span className="font-bold">Processing notes: </span>
                                {request.recyclingNotes}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <Link
                              href={`/operator/requests/${request._id}`}
                              className="inline-flex h-10 items-center justify-center rounded-xl border border-[#DCE2D5] px-4 text-xs font-semibold text-[#45652E] transition hover:bg-[#F0F2EB]"
                            >
                              View request
                            </Link>

                            {isCompleted ? (
                              <span className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#EDF2E8] px-4 text-xs font-bold text-[#45652E]">
                                <CheckCircle2 size={14} />
                                Processed
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSelectRequest(request)}
                                className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition ${
                                  isSelected
                                    ? "border border-[#C8D0BE] bg-[#EDF2E8] text-[#45652E]"
                                    : "bg-[#284615] text-white hover:bg-[#3F5E2A]"
                                }`}
                              >
                                <Recycle size={14} />
                                {isSelected ? "Selected" : "Process recycling"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#DCE2D5] bg-[#FAF9F4] px-5 py-12 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDF2E8] text-[#45652E]">
                    {requestFilter === "COMPLETED" ? (
                      <CheckCircle2 size={25} />
                    ) : (
                      <PackageCheck size={25} />
                    )}
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#35412E]">
                    {search.trim()
                      ? "No matching requests"
                      : requestFilter === "COMPLETED"
                        ? "No completed recycling requests"
                        : requestFilter === "PENDING"
                          ? "No pending recycling requests"
                          : "No recycling requests found"}
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#929589]">
                    {search.trim()
                      ? "Try another search term to find an assigned request."
                      : requestFilter === "COMPLETED"
                        ? "Requests will appear here after you complete their recycling process."
                        : requestFilter === "PENDING"
                          ? "Paid assigned requests that need recycling will appear here."
                          : "Paid and completed assigned requests will appear here."}
                  </p>
                  {search.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="mt-4 text-xs font-bold text-[#45652E] underline"
                    >
                      Clear search
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Recycling form - pending requests only */}
            {selectedRequest && (
              <section
                id="recycling-form"
                className="scroll-mt-24 rounded-2xl border border-[#DCE7D3] bg-white p-5 shadow-sm shadow-[#284615]/[0.03] sm:p-6"
              >
                <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF2E8] text-[#45652E]">
                      <Recycle size={20} />
                    </div>
                    <div>
                      <h2 className="font-bold text-[#1B1C19]">
                        Process recycling
                      </h2>
                      <p className="mt-1 text-xs text-[#929589]">
                        {selectedRequest.requestNumber || "Selected request"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeForm}
                    className="self-start rounded-lg px-3 py-2 text-xs font-semibold text-[#74796D] transition hover:bg-[#F5F4EF] hover:text-[#284615]"
                  >
                    Close form
                  </button>
                </div>

                <div className="mb-5 rounded-xl border border-[#DCE7D3] bg-[#F0F2EB] p-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      size={18}
                      className="mt-0.5 shrink-0 text-[#45652E]"
                    />
                    <div>
                      <p className="text-xs font-bold text-[#45652E]">
                        Payment verified
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#68745D]">
                        Select the recycling center and enter recyclable and
                        non-recyclable weight for every category. Both weights
                        must add up to the actual collected weight.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-[#FAF9F4] p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                      Customer
                    </p>
                    <p className="mt-2 truncate text-sm font-bold text-[#35412E]">
                      {selectedRequest.customer?.name || "Customer"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FAF9F4] p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                      Actual collected weight
                    </p>
                    <p className="mt-2 text-sm font-bold text-[#35412E]">
                      {formatNumber(totalCollectedWeight)} kg
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F0F2EB] p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#68745D]">
                      Final fee
                    </p>
                    <p className="mt-2 text-sm font-extrabold text-[#284615]">
                      {formatCurrency(selectedRequest.finalFee)}
                    </p>
                  </div>
                </div>

                {!selectedRequest.items?.length ? (
                  <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                    <p className="text-sm font-semibold text-amber-800">
                      Category-wise recycling details are unavailable
                    </p>
                    <p className="mt-1 text-xs leading-5 text-amber-700">
                      This request does not contain category-wise items, so it
                      cannot be processed using the current recycling workflow.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleRecycling} className="space-y-5">
                    {/* Recycling center */}
                    <div>
                      <label
                        htmlFor="recyclingCenter"
                        className="mb-2 block text-xs font-bold text-[#556349]"
                      >
                        Recycling center
                      </label>
                      <select
                        id="recyclingCenter"
                        value={selectedRecyclingCenter}
                        onChange={(event) =>
                          setSelectedRecyclingCenter(event.target.value)
                        }
                        required
                        disabled={centersLoading}
                        className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 text-sm text-[#35412E] outline-none transition focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10 disabled:opacity-60"
                      >
                        <option value="">
                          {centersLoading
                            ? "Loading recycling centers..."
                            : "Select a recycling center"}
                        </option>
                        {recyclingCenters.map((center) => (
                          <option key={center._id} value={center._id}>
                            {center.name} — {center.city}
                          </option>
                        ))}
                      </select>

                      {centerError && (
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs text-red-600">{centerError}</p>
                          <button
                            type="button"
                            onClick={() => void loadRecyclingCenters()}
                            className="text-xs font-bold text-[#45652E] underline"
                          >
                            Retry
                          </button>
                        </div>
                      )}

                      {!centersLoading &&
                        !centerError &&
                        recyclingCenters.length === 0 && (
                          <p className="mt-2 text-xs text-amber-700">
                            No active recycling centers are available. Ask an
                            administrator to activate a center.
                          </p>
                        )}

                      {selectedRecyclingCenter && (
                        <div className="mt-3 rounded-xl bg-[#FAF9F4] p-3">
                          {(() => {
                            const center = recyclingCenters.find(
                              (item) => item._id === selectedRecyclingCenter
                            );
                            if (!center) return null;
                            return (
                              <>
                                <p className="text-sm font-bold text-[#35412E]">
                                  {center.name}
                                </p>
                                <p className="mt-1 text-xs text-[#74796D]">
                                  {center.address}, {center.city},{" "}
                                  {center.district}
                                </p>
                                {center.acceptedMaterials?.length ? (
                                  <p className="mt-2 text-xs text-[#68745D]">
                                    Accepted materials:{" "}
                                    {center.acceptedMaterials.join(", ")}
                                  </p>
                                ) : null}
                              </>
                            );
                          })()}
                        </div>
                      )}
                    </div>

                    {/* Category weights */}
                    <div>
                      <div className="mb-3">
                        <h3 className="text-sm font-bold text-[#35412E]">
                          Category-wise recycling weights
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-[#929589]">
                          For every category, recyclable and non-recyclable
                          weights must equal its actual collected weight.
                        </p>
                      </div>

                      <div className="space-y-4">
                        {selectedRequest.items.map((item, index) => {
                          const entry = recyclingEntries.find(
                            (candidate) =>
                              candidate.categoryId === item.categoryId
                          );
                          const recyclable = Number(
                            entry?.recyclableWeightKg || 0
                          );
                          const nonRecyclable = Number(
                            entry?.nonRecyclableWeightKg || 0
                          );
                          const collected = item.actualWeightKg || 0;
                          const total = recyclable + nonRecyclable;
                          const isBalanced =
                            entry?.recyclableWeightKg !== "" &&
                            entry?.nonRecyclableWeightKg !== "" &&
                            Math.abs(total - collected) <= 0.001;

                          return (
                            <div
                              key={item.categoryId || index}
                              className="rounded-xl border border-[#EEEDE6] bg-[#FAF9F4] p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-bold text-[#35412E]">
                                  {item.categoryName || `Category ${index + 1}`}
                                </p>
                                <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#556349]">
                                  Collected: {formatNumber(collected)} kg
                                </span>
                              </div>

                              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                  <label
                                    htmlFor={`recyclable-${index}`}
                                    className="mb-2 block text-xs font-bold text-[#556349]"
                                  >
                                    Recyclable weight (kg)
                                  </label>
                                  <input
                                    id={`recyclable-${index}`}
                                    type="number"
                                    min="0"
                                    step="0.001"
                                    value={entry?.recyclableWeightKg ?? ""}
                                    onChange={(event) => {
                                      if (item.categoryId) {
                                        updateRecyclingEntry(
                                          item.categoryId,
                                          "recyclableWeightKg",
                                          event.target.value
                                        );
                                      }
                                    }}
                                    required
                                    placeholder="0.00"
                                    className="h-11 w-full rounded-xl border border-[#E8E6DC] bg-white px-3 text-sm text-[#35412E] outline-none transition focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                                  />
                                </div>
                                <div>
                                  <label
                                    htmlFor={`non-recyclable-${index}`}
                                    className="mb-2 block text-xs font-bold text-[#556349]"
                                  >
                                    Non-recyclable weight (kg)
                                  </label>
                                  <input
                                    id={`non-recyclable-${index}`}
                                    type="number"
                                    min="0"
                                    step="0.001"
                                    value={entry?.nonRecyclableWeightKg ?? ""}
                                    onChange={(event) => {
                                      if (item.categoryId) {
                                        updateRecyclingEntry(
                                          item.categoryId,
                                          "nonRecyclableWeightKg",
                                          event.target.value
                                        );
                                      }
                                    }}
                                    required
                                    placeholder="0.00"
                                    className="h-11 w-full rounded-xl border border-[#E8E6DC] bg-white px-3 text-sm text-[#35412E] outline-none transition focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                                  />
                                </div>
                              </div>

                              <div
                                className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 ${
                                  isBalanced ? "bg-[#EDF2E8]" : "bg-white"
                                }`}
                              >
                                <span className="text-xs font-semibold text-[#62685A]">
                                  Combined weight: {formatNumber(total)} kg
                                </span>
                                <span
                                  className={`text-xs font-bold ${
                                    isBalanced
                                      ? "text-[#45652E]"
                                      : "text-[#9A6B31]"
                                  }`}
                                >
                                  {isBalanced
                                    ? "Weight matched"
                                    : `Must equal ${formatNumber(collected)} kg`}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Totals */}
                    <div className="rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] p-4">
                      <p className="text-xs font-bold text-[#556349]">
                        Recycling totals
                      </p>
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#929589]">
                            Total recyclable
                          </p>
                          <p className="mt-1 text-lg font-extrabold text-[#45652E]">
                            {formatNumber(recyclingTotals.recyclable)} kg
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#929589]">
                            Total non-recyclable
                          </p>
                          <p className="mt-1 text-lg font-extrabold text-[#9A6B31]">
                            {formatNumber(recyclingTotals.nonRecyclable)} kg
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Notes */}
                    <div>
                      <label
                        htmlFor="recyclingNotes"
                        className="mb-2 block text-xs font-bold text-[#556349]"
                      >
                        Processing notes (optional)
                      </label>
                      <textarea
                        id="recyclingNotes"
                        rows={4}
                        value={recyclingNotes}
                        onChange={(event) =>
                          setRecyclingNotes(event.target.value)
                        }
                        maxLength={2000}
                        placeholder="Describe the sorting, recycling process, or any processing issues..."
                        className="w-full resize-y rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 py-3 text-sm text-[#35412E] outline-none transition placeholder:text-[#A0A395] focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                      />
                    </div>

                    <div className="rounded-xl border border-[#DCE7D3] bg-[#F0F2EB] p-4">
                      <div className="flex items-start gap-3">
                        <AlertCircle
                          size={18}
                          className="mt-0.5 shrink-0 text-[#45652E]"
                        />
                        <div>
                          <p className="text-xs font-bold text-[#45652E]">
                            Before completing this request
                          </p>
                          <p className="mt-1 text-xs leading-5 text-[#68745D]">
                            Confirm that every category has been sorted
                            correctly. The combined recyclable and
                            non-recyclable weights must match the actual
                            collected weight.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-[#929589]">
                        Completing recycling will change this request status to
                        COMPLETED.
                      </p>
                      <button
                        type="submit"
                        disabled={
                          submitting ||
                          centersLoading ||
                          recyclingCenters.length === 0
                        }
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#284615] px-6 text-sm font-semibold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {submitting ? (
                          <>
                            <RefreshCw size={16} className="animate-spin" />
                            Processing recycling...
                          </>
                        ) : (
                          <>
                            <Recycle size={16} />
                            Complete recycling process
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}

            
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
