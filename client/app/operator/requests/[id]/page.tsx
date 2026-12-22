
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowLeft,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  ClipboardList,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  Phone,
  Mail,
  Recycle,
  Truck,
  UserRound,
  Weight,
  X,
  RefreshCw,
  AlertCircle,
  FileText,
  Image as ImageIcon,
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
  finalFee?: number;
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

  categoryId?: string;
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

  description?: string;
  imageUrl?: string;
  collectionNotes?: string;
  collectionProofImageUrl?: string;

  recyclingCenterId?: string;
  recyclingNotes?: string;

  createdAt?: string | Date;
  updatedAt?: string | Date;
}

interface RequestResponse {
  success: boolean;
  message?: string;
  data: AssignedRequest;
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

interface WeightEntry {
  categoryId: string;
  actualWeightKg: string;
}

interface RecyclingWeightEntry {
  categoryId: string;
  recyclableWeightKg: string;
  nonRecyclableWeightKg: string;
}

const navigationItems = [
  {
    label: "Overview",
    href: "/operator/dashboard",
    icon: Activity,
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

function getLocalDateValue(value?: string | Date) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getTodayValue() {
  return getLocalDateValue(new Date());
}

function DetailSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-[#FAF9F4] p-5 md:p-8">
      <div className="mx-auto max-w-7xl space-y-7">
        <div className="h-8 w-52 rounded-xl bg-[#E9E8DF]" />
        <div className="h-36 rounded-3xl bg-[#E9E8DF]" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-64 rounded-2xl bg-[#E9E8DF]" />
          <div className="h-64 rounded-2xl bg-[#E9E8DF]" />
        </div>
        <div className="h-72 rounded-2xl bg-[#E9E8DF]" />
      </div>
    </div>
  );
}

export default function OperatorRequestDetailsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const requestId = params.id;

  const [profile, setProfile] = useState<OperatorProfile | null>(null);
  const [request, setRequest] = useState<AssignedRequest | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [submittingSchedule, setSubmittingSchedule] = useState(false);
  const [submittingCollection, setSubmittingCollection] = useState(false);
  const [submittingRecycling, setSubmittingRecycling] = useState(false);

  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTimeSlot, setScheduledTimeSlot] = useState("");

  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>([]);
  const [legacyActualWeight, setLegacyActualWeight] = useState("");
  const [collectionNotes, setCollectionNotes] = useState("");
  const [proofImageUrl, setProofImageUrl] = useState("");

  const [recyclingCenters, setRecyclingCenters] = useState<RecyclingCenter[]>(
    []
  );
  const [loadingRecyclingCenters, setLoadingRecyclingCenters] = useState(false);
  const [recyclingCenterError, setRecyclingCenterError] = useState("");
  const [selectedRecyclingCenter, setSelectedRecyclingCenter] = useState("");
  const [recyclingEntries, setRecyclingEntries] = useState<
    RecyclingWeightEntry[]
  >([]);
  const [recyclingNotes, setRecyclingNotes] = useState("");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const loadRequest = useCallback(async () => {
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

      const response = await authenticatedFetch(
        `/api/operators/requests/${requestId}`
      );

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (response.status === 404) {
        throw new Error(
          "This request could not be found or is not assigned to your account."
        );
      }

      if (!response.ok) {
        throw new Error("Unable to retrieve the request details.");
      }

      const result: RequestResponse = await response.json();

      if (!result.success || !result.data) {
        throw new Error(
          result.message || "Unable to retrieve the request details."
        );
      }

      setRequest(result.data);

      setScheduledDate(
        getLocalDateValue(
          result.data.scheduledDate || result.data.preferredDate
        )
      );

      setScheduledTimeSlot(
        result.data.scheduledTimeSlot ||
          result.data.preferredTimeSlot ||
          ""
      );

      setCollectionNotes(result.data.collectionNotes || "");
      setProofImageUrl(result.data.collectionProofImageUrl || "");

      if (result.data.items?.length) {
        setWeightEntries(
          result.data.items.map((item) => ({
            categoryId: item.categoryId || "",
            actualWeightKg:
              typeof item.actualWeightKg === "number"
                ? String(item.actualWeightKg)
                : "",
          }))
        );

        setRecyclingEntries(
          result.data.items.map((item) => ({
            categoryId: item.categoryId || "",
            recyclableWeightKg:
              typeof item.recyclableWeightKg === "number"
                ? String(item.recyclableWeightKg)
                : "",
            nonRecyclableWeightKg:
              typeof item.nonRecyclableWeightKg === "number"
                ? String(item.nonRecyclableWeightKg)
                : "",
          }))
        );
      } else {
        setLegacyActualWeight(
          typeof result.data.actualWeightKg === "number"
            ? String(result.data.actualWeightKg)
            : ""
        );
      }

      setSelectedRecyclingCenter(result.data.recyclingCenterId || "");
      setRecyclingNotes(result.data.recyclingNotes || "");
    } catch (err) {
      console.error("Operator request details error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading this request."
      );
    } finally {
      setLoading(false);
    }
  }, [requestId, router]);

  useEffect(() => {
    void loadRequest();
  }, [loadRequest]);

  const loadRecyclingCenters = useCallback(async () => {
    try {
      setLoadingRecyclingCenters(true);
      setRecyclingCenterError("");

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

      setRecyclingCenterError(
        err instanceof Error
          ? err.message
          : "Unable to load active recycling centers."
      );
    } finally {
      setLoadingRecyclingCenters(false);
    }
  }, []);

  useEffect(() => {
    if (
      request?.status === "PAID" &&
      request.paymentStatus === "PAID"
    ) {
      void loadRecyclingCenters();
    }
  }, [request?.status, request?.paymentStatus, loadRecyclingCenters]);

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      toast.success("You have been logged out.");
      router.replace("/login");
    } catch {
      toast.error("Unable to log out. Please try again.");
    }
  };

  const isSchedulable =
    request?.status === "APPROVED" || request?.status === "SCHEDULED";

  const isCollectable = request?.status === "SCHEDULED";

  const isRecyclingEligible =
    request?.status === "PAID" && request.paymentStatus === "PAID";

  const estimatedWeight = useMemo(() => {
    if (!request) return 0;

    if (request.items?.length) {
      return request.items.reduce(
        (total, item) => total + (item.estimatedWeightKg || 0),
        0
      );
    }

    return request.estimatedWeightKg || 0;
  }, [request]);

  const actualWeight = useMemo(() => {
    if (!request) return 0;

    if (typeof request.actualWeightKg === "number") {
      return request.actualWeightKg;
    }

    if (request.items?.length) {
      return request.items.reduce(
        (total, item) => total + (item.actualWeightKg || 0),
        0
      );
    }

    return 0;
  }, [request]);

  const updateWeightEntry = (categoryId: string, value: string) => {
    setWeightEntries((current) =>
      current.map((entry) =>
        entry.categoryId === categoryId
          ? { ...entry, actualWeightKg: value }
          : entry
      )
    );
  };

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

  const handleSchedule = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!scheduledDate) {
      toast.error("Please select a collection date.");
      return;
    }

    if (!scheduledTimeSlot.trim()) {
      toast.error("Please enter a collection time slot.");
      return;
    }

    if (scheduledDate < getTodayValue()) {
      toast.error("The collection date cannot be in the past.");
      return;
    }

    try {
      setSubmittingSchedule(true);

      const response = await authenticatedFetch(
        `/api/operators/requests/${requestId}/schedule`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            scheduledDate,
            scheduledTimeSlot: scheduledTimeSlot.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to schedule this collection."
        );
      }

      toast.success("Collection scheduled successfully.");
      await loadRequest();
    } catch (err) {
      console.error("Schedule request error:", err);

      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to schedule this collection."
      );
    } finally {
      setSubmittingSchedule(false);
    }
  };

  const handleCollection = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!request) return;

    let payload: {
      items?: { categoryId: string; actualWeightKg: number }[];
      actualWeightKg?: number;
      collectionNotes?: string;
      collectionProofImageUrl?: string;
    };

    if (request.items?.length) {
      const invalidEntry = weightEntries.find(
        (entry) =>
          !entry.categoryId ||
          entry.actualWeightKg.trim() === "" ||
          !Number.isFinite(Number(entry.actualWeightKg)) ||
          Number(entry.actualWeightKg) < 0
      );

      if (invalidEntry) {
        toast.error("Enter a valid actual weight for every category.");
        return;
      }

      const totalWeight = weightEntries.reduce(
        (total, entry) => total + Number(entry.actualWeightKg),
        0
      );

      if (totalWeight <= 0) {
        toast.error("The total collected weight must be greater than zero.");
        return;
      }

      payload = {
        items: weightEntries.map((entry) => ({
          categoryId: entry.categoryId,
          actualWeightKg: Number(entry.actualWeightKg),
        })),
      };
    } else {
      const weight = Number(legacyActualWeight);

      if (
        legacyActualWeight.trim() === "" ||
        !Number.isFinite(weight) ||
        weight <= 0
      ) {
        toast.error("Enter a valid actual collected weight.");
        return;
      }

      payload = {
        actualWeightKg: weight,
      };
    }

    payload.collectionNotes = collectionNotes.trim();

    if (proofImageUrl.trim()) {
      payload.collectionProofImageUrl = proofImageUrl.trim();
    }

    try {
      setSubmittingCollection(true);

      const response = await authenticatedFetch(
        `/api/operators/requests/${requestId}/collect`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to submit collection details."
        );
      }

      toast.success("Collection recorded successfully.");
      await loadRequest();
    } catch (err) {
      console.error("Record collection error:", err);

      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to submit collection details."
      );
    } finally {
      setSubmittingCollection(false);
    }
  };

  const handleRecycling = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!request) return;

    if (!isRecyclingEligible) {
      toast.error("Only paid requests can be processed for recycling.");
      return;
    }

    if (!request.items?.length) {
      toast.error(
        "Recycling processing requires category-wise request items."
      );
      return;
    }

    if (!selectedRecyclingCenter) {
      toast.error("Please select a recycling center.");
      return;
    }

    if (recyclingEntries.length !== request.items.length) {
      toast.error("Recycling weight details are incomplete.");
      return;
    }

    const payloadItems: {
      categoryId: string;
      recyclableWeightKg: number;
      nonRecyclableWeightKg: number;
    }[] = [];

    for (const item of request.items) {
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
      setSubmittingRecycling(true);

      const response = await authenticatedFetch(
        `/api/operators/requests/${requestId}/process-recycling`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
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
      await loadRequest();
    } catch (err) {
      console.error("Recycling processing error:", err);

      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to submit recycling details."
      );
    } finally {
      setSubmittingRecycling(false);
    }
  };

  const recyclingTotals = useMemo(() => {
    return recyclingEntries.reduce(
      (totals, entry) => ({
        recyclable:
          totals.recyclable + (Number(entry.recyclableWeightKg) || 0),
        nonRecyclable:
          totals.nonRecyclable + (Number(entry.nonRecyclableWeightKg) || 0),
      }),
      { recyclable: 0, nonRecyclable: 0 }
    );
  }, [recyclingEntries]);

  if (loading && !profile) {
    return <DetailSkeleton />;
  }

  if (error && !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F4] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8E6DC] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5F4EF] text-[#284615]">
            <AlertCircle size={28} />
          </div>

          <h1 className="mt-6 text-2xl font-bold text-[#1B1C19]">
            Request unavailable
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#74796D]">{error}</p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void loadRequest()}
              className="rounded-xl bg-[#284615] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
            >
              Try again
            </button>

            <Link
              href="/operator/requests"
              className="rounded-xl border border-[#DCE2D5] px-6 py-3 text-sm font-semibold text-[#45652E] transition hover:bg-[#F0F2EB]"
            >
              Back to requests
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <DetailSkeleton />;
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
                  Request Details
                </p>

                <p className="hidden text-xs text-[#74796D] sm:block">
                  Review and manage your assigned collection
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
            <div>
              <Link
                href="/operator/requests"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#556349] transition hover:text-[#284615]"
              >
                <ArrowLeft size={17} />
                Back to assigned requests
              </Link>
            </div>

            {error && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4">
                <p className="text-sm text-red-700">{error}</p>

                <button
                  type="button"
                  onClick={() => void loadRequest()}
                  className="shrink-0 text-xs font-bold text-red-700 underline"
                >
                  Retry
                </button>
              </div>
            )}

            {loading && request ? (
              <DetailSkeleton />
            ) : request ? (
              <>
                {/* Request introduction */}
                <section className="relative isolate overflow-hidden rounded-[24px] bg-[#284615] px-6 py-7 text-white shadow-sm sm:px-8 lg:px-10">
                  <div className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full border-[38px] border-white/[0.06]" />

                  <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
                    <div className="max-w-2xl">
                      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#E4EBD9]">
                        <PackageCheck size={13} />
                        COLLECTION REQUEST
                      </div>

                      <h1 className="break-all text-2xl font-extrabold tracking-tight sm:text-3xl">
                        {request.requestNumber || "Request Details"}
                      </h1>

                      <p className="mt-3 text-sm leading-6 text-white/75">
                        Review the pickup information and update the progress
                        of this assigned collection.
                      </p>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1.5 text-[10px] font-bold ${getStatusStyle(
                            request.status
                          )}`}
                        >
                          {formatStatus(request.status)}
                        </span>

                        <span className="text-xs text-white/70">
                          Submitted {formatDate(request.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#E4EBD9]">
                      <Truck size={30} />
                    </div>
                  </div>
                </section>

                {/* Overview cards */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: "Estimated Weight",
                      value: `${formatNumber(estimatedWeight)} kg`,
                      icon: Weight,
                    },
                    {
                      label: "Actual Weight",
                      value:
                        actualWeight > 0
                          ? `${formatNumber(actualWeight)} kg`
                          : "Not recorded",
                      icon: PackageCheck,
                    },
                    {
                      label: "Estimated Fee",
                      value: formatCurrency(request.estimatedFee),
                      icon: FileText,
                    },
                    {
                      label: "Final Fee",
                      value: formatCurrency(request.finalFee),
                      icon: CheckCircle2,
                    },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.label}
                        className="rounded-2xl border border-[#E8E6DC] bg-white p-5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                            <Icon size={19} />
                          </div>
                        </div>

                        <p className="mt-4 text-xs font-semibold text-[#74796D]">
                          {item.label}
                        </p>

                        <p className="mt-1 text-xl font-extrabold text-[#284615]">
                          {item.value}
                        </p>
                      </div>
                    );
                  })}
                </section>

                {/* Customer and pickup details */}
                <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <div className="rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                        <UserRound size={19} />
                      </div>

                      <div>
                        <h2 className="font-bold text-[#1B1C19]">
                          Customer information
                        </h2>

                        <p className="text-xs text-[#929589]">
                          Contact details for this pickup
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl bg-[#FAF9F4] p-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E6EBDD] text-sm font-bold text-[#284615]">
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

                    <div className="mt-4 space-y-3">
                      <div className="flex items-center gap-3 text-sm text-[#62685A]">
                        <Mail size={16} className="shrink-0 text-[#78945F]" />
                        <span className="break-all">
                          {request.customer?.email || "Email unavailable"}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-sm text-[#62685A]">
                        <Phone size={16} className="shrink-0 text-[#78945F]" />
                        <span>
                          {request.customer?.phone || "Phone unavailable"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                        <MapPin size={19} />
                      </div>

                      <div>
                        <h2 className="font-bold text-[#1B1C19]">
                          Pickup information
                        </h2>

                        <p className="text-xs text-[#929589]">
                          Customer address and preferred collection time
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#FAF9F4] p-4">
                      <p className="text-sm font-semibold leading-6 text-[#35412E]">
                        {getAddress(request.address)}
                      </p>

                      {request.address?.additionalDetails && (
                        <p className="mt-2 text-xs leading-5 text-[#74796D]">
                          {request.address.additionalDetails}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-[#EEEDE6] p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                          Preferred date
                        </p>

                        <p className="mt-2 text-sm font-semibold text-[#35412E]">
                          {formatDate(request.preferredDate)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#EEEDE6] p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                          Preferred time
                        </p>

                        <p className="mt-2 text-sm font-semibold text-[#35412E]">
                          {request.preferredTimeSlot || "Not specified"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#EEEDE6] p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                          Scheduled date
                        </p>

                        <p className="mt-2 text-sm font-semibold text-[#35412E]">
                          {formatDate(request.scheduledDate)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#EEEDE6] p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                          Scheduled time
                        </p>

                        <p className="mt-2 text-sm font-semibold text-[#35412E]">
                          {request.scheduledTimeSlot || "Not scheduled"}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Waste items */}
                <section className="rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-6">
                  <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F2EB] text-[#284615]">
                      <Recycle size={19} />
                    </div>

                    <div>
                      <h2 className="font-bold text-[#1B1C19]">
                        Waste category details
                      </h2>

                      <p className="text-xs text-[#929589]">
                        Category-wise estimated and collected information
                      </p>
                    </div>
                  </div>

                  {request.items?.length ? (
                    <div className="space-y-4">
                      {request.items.map((item, index) => (
                        <div
                          key={item.categoryId || index}
                          className="rounded-xl border border-[#EEEDE6] p-4"
                        >
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-sm font-bold text-[#35412E]">
                                {item.categoryName || `Category ${index + 1}`}
                              </p>

                              {item.description && (
                                <p className="mt-1 text-xs leading-5 text-[#74796D]">
                                  {item.description}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <span className="rounded-lg bg-[#F7F7F2] px-3 py-2 text-xs font-semibold text-[#62685A]">
                                Estimated:{" "}
                                {formatNumber(item.estimatedWeightKg || 0)} kg
                              </span>

                              <span className="rounded-lg bg-[#F0F2EB] px-3 py-2 text-xs font-semibold text-[#45652E]">
                                Unit price: {formatCurrency(item.unitPrice)}
                              </span>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEEDE6] pt-3">
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#929589]">
                                Estimated fee
                              </p>

                              <p className="mt-1 text-sm font-bold text-[#284615]">
                                {formatCurrency(item.estimatedFee)}
                              </p>
                            </div>

                            {typeof item.finalFee === "number" && (
                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#929589]">
                                  Final fee
                                </p>

                                <p className="mt-1 text-sm font-bold text-[#284615]">
                                  {formatCurrency(item.finalFee)}
                                </p>
                              </div>
                            )}
                          </div>

                          {item.recyclingStatus === "PROCESSED" && (
                            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#EEEDE6] pt-3 sm:grid-cols-3">
                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#929589]">
                                  Actual collected
                                </p>
                                <p className="mt-1 text-sm font-bold text-[#35412E]">
                                  {formatNumber(item.actualWeightKg || 0)} kg
                                </p>
                              </div>

                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#929589]">
                                  Recyclable
                                </p>
                                <p className="mt-1 text-sm font-bold text-[#45652E]">
                                  {formatNumber(item.recyclableWeightKg || 0)} kg
                                </p>
                              </div>

                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#929589]">
                                  Non-recyclable
                                </p>
                                <p className="mt-1 text-sm font-bold text-[#9A6B31]">
                                  {formatNumber(item.nonRecyclableWeightKg || 0)} kg
                                </p>
                              </div>
                            </div>
                          )}

                          {item.imageUrl && (
                            <a
                              href={item.imageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#45652E] hover:underline"
                            >
                              <ImageIcon size={14} />
                              View waste image
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#EEEDE6] p-4">
                      <p className="text-sm font-bold text-[#35412E]">
                        {request.categoryName || "Waste category"}
                      </p>

                      <p className="mt-2 text-xs text-[#74796D]">
                        Estimated weight:{" "}
                        {formatNumber(request.estimatedWeightKg || 0)} kg
                      </p>

                      <p className="mt-1 text-xs text-[#74796D]">
                        Estimated fee: {formatCurrency(request.estimatedFee)}
                      </p>
                    </div>
                  )}

                  {request.description && (
                    <div className="mt-5 rounded-xl bg-[#FAF9F4] p-4">
                      <p className="text-xs font-bold text-[#556349]">
                        Customer instructions
                      </p>

                      <p className="mt-2 text-sm leading-6 text-[#62685A]">
                        {request.description}
                      </p>
                    </div>
                  )}

                  {request.imageUrl && (
                    <a
                      href={request.imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#45652E] hover:underline"
                    >
                      <ImageIcon size={15} />
                      View request image
                    </a>
                  )}
                </section>

                {/* Schedule collection */}
                {isSchedulable && (
                  <section className="rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                        <CalendarDays size={19} />
                      </div>

                      <div>
                        <h2 className="font-bold text-[#1B1C19]">
                          Schedule collection
                        </h2>

                        <p className="text-xs text-[#929589]">
                          Set the collection date and time for this request
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleSchedule} className="space-y-5">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="scheduledDate"
                            className="mb-2 block text-xs font-bold text-[#556349]"
                          >
                            Collection date
                          </label>

                          <input
                            id="scheduledDate"
                            type="date"
                            min={getTodayValue()}
                            value={scheduledDate}
                            onChange={(event) =>
                              setScheduledDate(event.target.value)
                            }
                            required
                            className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 text-sm text-[#35412E] outline-none transition focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="scheduledTimeSlot"
                            className="mb-2 block text-xs font-bold text-[#556349]"
                          >
                            Collection time slot
                          </label>

                          <input
                            id="scheduledTimeSlot"
                            type="text"
                            value={scheduledTimeSlot}
                            onChange={(event) =>
                              setScheduledTimeSlot(event.target.value)
                            }
                            placeholder="e.g. 10:00 AM - 12:00 PM"
                            required
                            maxLength={100}
                            className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 text-sm text-[#35412E] outline-none transition placeholder:text-[#A0A395] focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submittingSchedule}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#284615] px-6 text-sm font-semibold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {submittingSchedule ? (
                          <>
                            <RefreshCw size={16} className="animate-spin" />
                            Saving schedule...
                          </>
                        ) : (
                          <>
                            <CalendarDays size={16} />
                            {request.status === "SCHEDULED"
                              ? "Update schedule"
                              : "Schedule collection"}
                          </>
                        )}
                      </button>
                    </form>
                  </section>
                )}

                {/* Record collection */}
                {isCollectable && (
                  <section className="rounded-2xl border border-[#DCE7D3] bg-white p-5 shadow-sm shadow-[#284615]/[0.03] sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2E8] text-[#45652E]">
                        <Weight size={19} />
                      </div>

                      <div>
                        <h2 className="font-bold text-[#1B1C19]">
                          Record collection
                        </h2>

                        <p className="text-xs text-[#929589]">
                          Enter actual collected weights to calculate the final
                          fee
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleCollection} className="space-y-5">
                      {request.items?.length ? (
                        <div className="space-y-4">
                          {request.items.map((item, index) => {
                            const entry = weightEntries.find(
                              (weight) =>
                                weight.categoryId === item.categoryId
                            );

                            return (
                              <div
                                key={item.categoryId || index}
                                className="rounded-xl border border-[#EEEDE6] bg-[#FAF9F4] p-4"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-sm font-bold text-[#35412E]">
                                    {item.categoryName ||
                                      `Category ${index + 1}`}
                                  </p>

                                  <span className="text-xs text-[#929589]">
                                    Estimated:{" "}
                                    {formatNumber(
                                      item.estimatedWeightKg || 0
                                    )}{" "}
                                    kg
                                  </span>
                                </div>

                                <div className="mt-3">
                                  <label
                                    htmlFor={`actual-weight-${index}`}
                                    className="mb-2 block text-xs font-bold text-[#556349]"
                                  >
                                    Actual collected weight (kg)
                                  </label>

                                  <input
                                    id={`actual-weight-${index}`}
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={entry?.actualWeightKg ?? ""}
                                    onChange={(event) => {
                                      if (item.categoryId) {
                                        updateWeightEntry(
                                          item.categoryId,
                                          event.target.value
                                        );
                                      }
                                    }}
                                    required
                                    placeholder="Enter actual weight"
                                    className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-white px-4 text-sm text-[#35412E] outline-none transition placeholder:text-[#A0A395] focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div>
                          <label
                            htmlFor="legacyActualWeight"
                            className="mb-2 block text-xs font-bold text-[#556349]"
                          >
                            Actual collected weight (kg)
                          </label>

                          <input
                            id="legacyActualWeight"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={legacyActualWeight}
                            onChange={(event) =>
                              setLegacyActualWeight(event.target.value)
                            }
                            required
                            placeholder="Enter actual collected weight"
                            className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 text-sm text-[#35412E] outline-none transition placeholder:text-[#A0A395] focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                          />
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="collectionNotes"
                          className="mb-2 block text-xs font-bold text-[#556349]"
                        >
                          Collection notes
                        </label>

                        <textarea
                          id="collectionNotes"
                          rows={4}
                          value={collectionNotes}
                          onChange={(event) =>
                            setCollectionNotes(event.target.value)
                          }
                          placeholder="Add notes about the collection, condition of waste, or any issues..."
                          maxLength={2000}
                          className="w-full resize-y rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 py-3 text-sm text-[#35412E] outline-none transition placeholder:text-[#A0A395] focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="proofImageUrl"
                          className="mb-2 block text-xs font-bold text-[#556349]"
                        >
                          Collection proof image URL (optional)
                        </label>

                        <input
                          id="proofImageUrl"
                          type="url"
                          value={proofImageUrl}
                          onChange={(event) =>
                            setProofImageUrl(event.target.value)
                          }
                          placeholder="Paste the uploaded proof image URL"
                          className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 text-sm text-[#35412E] outline-none transition placeholder:text-[#A0A395] focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10"
                        />

                        <p className="mt-2 text-[11px] leading-5 text-[#929589]">
                          This field accepts an image URL. File upload can be
                          connected to your existing upload endpoint separately.
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#DCE7D3] bg-[#F0F2EB] p-4">
                        <div className="flex items-start gap-3">
                          <CheckCircle2
                            size={18}
                            className="mt-0.5 shrink-0 text-[#45652E]"
                          />

                          <div>
                            <p className="text-xs font-bold text-[#45652E]">
                              Final fee calculation
                            </p>

                            <p className="mt-1 text-xs leading-5 text-[#68745D]">
                              The server will calculate the final fee using
                              each category's actual collected weight and its
                              saved unit price.
                            </p>
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submittingCollection}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#284615] px-6 text-sm font-semibold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {submittingCollection ? (
                          <>
                            <RefreshCw size={16} className="animate-spin" />
                            Submitting collection...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={16} />
                            Confirm collection
                          </>
                        )}
                      </button>
                    </form>
                  </section>
                )}

                {/* Collection and payment summary */}
                {[
                  "COLLECTED",
                  "AWAITING_PAYMENT",
                  "PAID",
                  "COMPLETED",
                ].includes(request.status) && (
                  <section className="rounded-2xl border border-[#DCE7D3] bg-white p-5 sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2E8] text-[#45652E]">
                        <CheckCircle2 size={19} />
                      </div>

                      <div>
                        <h2 className="font-bold text-[#1B1C19]">
                          Collection summary
                        </h2>

                        <p className="text-xs text-[#929589]">
                          Recorded collection and payment information
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="rounded-xl bg-[#FAF9F4] p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                          Collection date
                        </p>

                        <p className="mt-2 text-sm font-bold text-[#35412E]">
                          {formatDateTime(request.collectionDate)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#FAF9F4] p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                          Actual weight
                        </p>

                        <p className="mt-2 text-sm font-bold text-[#35412E]">
                          {formatNumber(actualWeight)} kg
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#F0F2EB] p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#68745D]">
                          Final fee
                        </p>

                        <p className="mt-2 text-lg font-extrabold text-[#284615]">
                          {formatCurrency(request.finalFee)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#74796D]">
                        Payment status:
                      </span>

                      <span className="rounded-full border border-[#E8E6DC] bg-[#F5F4EF] px-3 py-1.5 text-[10px] font-bold text-[#556349]">
                        {request.paymentStatus || "UNPAID"}
                      </span>
                    </div>

                    {request.collectionNotes && (
                      <div className="mt-4 rounded-xl bg-[#FAF9F4] p-4">
                        <p className="text-xs font-bold text-[#556349]">
                          Collection notes
                        </p>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#62685A]">
                          {request.collectionNotes}
                        </p>
                      </div>
                    )}

                    {request.collectionProofImageUrl && (
                      <a
                        href={request.collectionProofImageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#45652E] hover:underline"
                      >
                        <ImageIcon size={15} />
                        View collection proof
                      </a>
                    )}
                  </section>
                )}

                {/* Recycling processing */}
                {isRecyclingEligible && (
                  <section className="rounded-2xl border border-[#DCE7D3] bg-white p-5 shadow-sm shadow-[#284615]/[0.03] sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2E8] text-[#45652E]">
                        <Recycle size={20} />
                      </div>

                      <div>
                        <h2 className="font-bold text-[#1B1C19]">
                          Recycling processing
                        </h2>

                        <p className="text-xs text-[#929589]">
                          Record how the collected waste was sorted and processed
                        </p>
                      </div>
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
                            This request has been paid. You can now record the
                            recycling details and complete the request.
                          </p>
                        </div>
                      </div>
                    </div>

                    {request.status === "COMPLETED" ? (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-[#DCE7D3] bg-[#F0F2EB] p-4">
                          <div className="flex items-center gap-2 text-[#45652E]">
                            <CheckCircle2 size={18} />
                            <p className="text-sm font-bold">
                              Recycling processing completed
                            </p>
                          </div>
                          <p className="mt-2 text-xs leading-5 text-[#68745D]">
                            This request has already been processed and marked
                            as completed.
                          </p>
                        </div>

                        {request.recyclingCenterId && (
                          <div>
                            <p className="text-xs font-bold text-[#556349]">
                              Recycling center ID
                            </p>
                            <p className="mt-1 break-all text-sm text-[#62685A]">
                              {request.recyclingCenterId}
                            </p>
                          </div>
                        )}

                        {request.recyclingNotes && (
                          <div className="rounded-xl bg-[#FAF9F4] p-4">
                            <p className="text-xs font-bold text-[#556349]">
                              Processing notes
                            </p>
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#62685A]">
                              {request.recyclingNotes}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : !request.items?.length ? (
                      <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                        <p className="text-sm font-semibold text-amber-800">
                          Category-wise recycling details are unavailable
                        </p>
                        <p className="mt-1 text-xs leading-5 text-amber-700">
                          This older request does not contain category-wise
                          items, so it cannot be processed using the current
                          recycling workflow.
                        </p>
                      </div>
                    ) : (
                      <form onSubmit={handleRecycling} className="space-y-5">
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
                            disabled={loadingRecyclingCenters}
                            className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 text-sm text-[#35412E] outline-none transition focus:border-[#78945F] focus:ring-2 focus:ring-[#78945F]/10 disabled:opacity-60"
                          >
                            <option value="">
                              {loadingRecyclingCenters
                                ? "Loading recycling centers..."
                                : "Select a recycling center"}
                            </option>

                            {recyclingCenters.map((center) => (
                              <option key={center._id} value={center._id}>
                                {center.name} — {center.city}
                              </option>
                            ))}
                          </select>

                          {recyclingCenterError && (
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs text-red-600">
                                {recyclingCenterError}
                              </p>

                              <button
                                type="button"
                                onClick={() => void loadRecyclingCenters()}
                                className="text-xs font-bold text-[#45652E] underline"
                              >
                                Retry
                              </button>
                            </div>
                          )}

                          {!loadingRecyclingCenters &&
                            !recyclingCenterError &&
                            recyclingCenters.length === 0 && (
                              <p className="mt-2 text-xs text-amber-700">
                                No active recycling centers are available.
                                Ask an administrator to activate a center.
                              </p>
                            )}

                          {selectedRecyclingCenter && (
                            <div className="mt-3 rounded-xl bg-[#FAF9F4] p-3">
                              {(() => {
                                const center = recyclingCenters.find(
                                  (item) =>
                                    item._id === selectedRecyclingCenter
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
                            {request.items.map((item, index) => {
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
                                      {item.categoryName ||
                                        `Category ${index + 1}`}
                                    </p>

                                    <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#556349]">
                                      Collected:{" "}
                                      {formatNumber(collected)} kg
                                    </span>
                                  </div>

                                  {item.recyclingStatus === "PROCESSED" ? (
                                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                      <div className="rounded-lg bg-white p-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                                          Recyclable
                                        </p>
                                        <p className="mt-1 text-sm font-bold text-[#45652E]">
                                          {formatNumber(
                                            item.recyclableWeightKg || 0
                                          )}{" "}
                                          kg
                                        </p>
                                      </div>
                                      <div className="rounded-lg bg-white p-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#929589]">
                                          Non-recyclable
                                        </p>
                                        <p className="mt-1 text-sm font-bold text-[#9A6B31]">
                                          {formatNumber(
                                            item.nonRecyclableWeightKg || 0
                                          )}{" "}
                                          kg
                                        </p>
                                      </div>
                                    </div>
                                  ) : (
                                    <>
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
                                            value={
                                              entry?.recyclableWeightKg ?? ""
                                            }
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
                                            value={
                                              entry?.nonRecyclableWeightKg ?? ""
                                            }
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
                                          isBalanced
                                            ? "bg-[#EDF2E8]"
                                            : "bg-white"
                                        }`}
                                      >
                                        <span className="text-xs font-semibold text-[#62685A]">
                                          Combined weight:{" "}
                                          {formatNumber(total)} kg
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
                                    </>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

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
                                {formatNumber(
                                  recyclingTotals.nonRecyclable
                                )}{" "}
                                kg
                              </p>
                            </div>
                          </div>
                        </div>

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

                        <button
                          type="submit"
                          disabled={
                            submittingRecycling ||
                            loadingRecyclingCenters ||
                            recyclingCenters.length === 0
                          }
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#284615] px-6 text-sm font-semibold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {submittingRecycling ? (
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
                      </form>
                    )}
                  </section>
                )}

                {/* Payment waiting message */}
                {request.status === "AWAITING_PAYMENT" && (
                  <section className="rounded-2xl border border-orange-100 bg-white p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                      <Clock3
                        size={20}
                        className="mt-0.5 text-orange-600"
                      />
                      <div>
                        <h2 className="font-bold text-[#1B1C19]">
                          Waiting for customer payment
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-[#74796D]">
                          Recycling processing will become available after the
                          customer payment has been confirmed.
                        </p>
                        <p className="mt-2 text-xs font-semibold text-orange-700">
                          Payment status: {request.paymentStatus || "UNPAID"}
                        </p>
                      </div>
                    </div>
                  </section>
                )}

                {/* Completed request summary */}
                {request.status === "COMPLETED" && (
                  <section className="rounded-2xl border border-[#DCE7D3] bg-white p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        size={21}
                        className="mt-0.5 text-[#45652E]"
                      />
                      <div>
                        <h2 className="font-bold text-[#1B1C19]">
                          Request completed
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-[#74796D]">
                          Collection and recycling processing have been
                          completed for this request.
                        </p>
                      </div>
                    </div>
                  </section>
                )}

                {/* Other request statuses */}
                {["REJECTED", "CANCELLED"].includes(request.status) && (
                  <section className="rounded-2xl border border-red-100 bg-white p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                      <AlertCircle
                        size={20}
                        className="mt-0.5 text-red-600"
                      />

                      <div>
                        <h2 className="font-bold text-[#1B1C19]">
                          This request is{" "}
                          {formatStatus(request.status).toLowerCase()}
                        </h2>

                        <p className="mt-2 text-sm leading-6 text-[#74796D]">
                          This request is no longer available for scheduling
                          or collection.
                        </p>
                      </div>
                    </div>
                  </section>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void loadRequest()}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#DCE2D5] bg-white px-5 py-3 text-sm font-semibold text-[#45652E] transition hover:bg-[#F0F2EB] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      size={15}
                      className={loading ? "animate-spin" : ""}
                    />
                    Refresh details
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-[#E8E6DC] bg-white px-5 py-16 text-center">
                <PackageCheck
                  size={30}
                  className="mx-auto text-[#78945F]"
                />

                <h2 className="mt-4 text-lg font-bold text-[#35412E]">
                  Request not available
                </h2>

                <p className="mt-2 text-sm text-[#929589]">
                  The request details could not be loaded.
                </p>

                <Link
                  href="/operator/requests"
                  className="mt-6 inline-flex rounded-xl bg-[#284615] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
                >
                  Back to assigned requests
                </Link>
              </div>
            )}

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
