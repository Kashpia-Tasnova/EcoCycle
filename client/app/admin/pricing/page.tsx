
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  Filter,
  Globe,
  Leaf,
  Loader2,
  LogOut,
  Menu,
  RefreshCw,
  Recycle,
  Search,
  ShieldCheck,
  Wallet,
  X,
  UserRound,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role?: string;
  image?: string | null;
}

interface Category {
  _id: string;
  name: string;
  description: string;
  image: string;
  acceptedWaste: string[];
  pricePerKg?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const navigationItems: NavigationItem[] = [
  { label: "Overview", href: "/admin/dashboard", icon: Globe },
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
  { label: "Pricing", href: "/admin/pricing", icon: Wallet },
  { label: "Operators", href: "/admin/operators", icon: Users },
  { label: "Service Areas", href: "/admin/areas", icon: Globe },
  {
    label: "Recycling Centers",
    href: "/admin/recycling-centers",
    icon: Leaf,
  },
  { label: "My Profile", href: "/admin/profile", icon: UserRound },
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

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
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

function PageSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-[#FAF9F4]">
      <div className="flex min-h-screen">
        <aside className="hidden w-[270px] shrink-0 border-r border-[#E8E6DC] bg-white p-5 lg:block">
          <div className="h-10 w-36 rounded-lg bg-[#E9E8DF]" />
          <div className="mt-12 h-3 w-24 rounded bg-[#E9E8DF]" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="h-10 rounded-lg bg-[#E9E8DF]" />
            ))}
          </div>
          <div className="mt-16 h-32 rounded-xl bg-[#E9E8DF]" />
        </aside>

        <main className="min-w-0 flex-1 p-5 md:p-9">
          <div className="h-12 rounded-xl bg-[#E9E8DF]" />
          <div className="mt-8 h-48 rounded-3xl bg-[#E9E8DF]" />
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-32 rounded-2xl bg-[#E9E8DF]" />
            ))}
          </div>
          <div className="mt-8 h-64 rounded-2xl bg-[#E9E8DF]" />
        </main>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <div className="group rounded-2xl border border-[#E8E6DC] bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#D5DDCA] hover:shadow-[0_8px_24px_rgba(40,70,21,0.06)] sm:p-5">
      <div className="flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F3EC] text-[#45652E] transition-colors group-hover:bg-[#E6EBDD]">
          <Icon size={19} />
        </div>
        <span className="rounded-full bg-[#F5F4EF] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#89917C]">
          Pricing
        </span>
      </div>

      <p className="mt-4 text-xs font-semibold text-[#74796D]">{label}</p>
      <p className="mt-1 font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-extrabold tracking-tight text-[#284615]">
        {value}
      </p>
      <p className="mt-1 text-[10px] text-[#A0A496]">{description}</p>
    </div>
  );
}

function PricingCard({
  category,
  price,
  saving,
  changed,
  onPriceChange,
  onSave,
}: {
  category: Category;
  price: string;
  saving: boolean;
  changed: boolean;
  onPriceChange: (value: string) => void;
  onSave: () => void;
}) {
  const numericPrice = Number(price);
  const validPrice =
    price.trim() !== "" &&
    Number.isFinite(numericPrice) &&
    numericPrice >= 0;

  return (
    <motion.article
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E8E6DC] bg-white transition-all duration-200 hover:-translate-y-1 hover:border-[#D5DDCA] hover:shadow-[0_10px_28px_rgba(40,70,21,0.07)]"
    >
      <div className="relative h-40 overflow-hidden bg-[#F0F0E9]">
        {category.image ? (
          <img
            src={category.image}
            alt={category.name}
            className="h-full w-full object-cover transition duration-500 hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[#A0A496]">
            <Recycle size={35} />
          </div>
        )}

        <div className="absolute left-3 top-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider shadow-sm ${
              category.isActive
                ? "bg-[#EDF5E8] text-[#45652E]"
                : "bg-white/95 text-[#8B6C54]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                category.isActive ? "bg-[#789064]" : "bg-[#B58B65]"
              }`}
            />
            {category.isActive ? "Active" : "Inactive"}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="break-words font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-extrabold tracking-tight text-[#284615]">
              {category.name}
            </h3>
            <p className="mt-1 text-[10px] text-[#A0A496]">
              {category.isActive
                ? "Available for new pickup requests"
                : "Unavailable for new pickup requests"}
            </p>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F1F3EC] text-[#45652E]">
            <Wallet size={17} />
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] p-3.5">
          <p className="text-[9px] font-bold uppercase tracking-wider text-[#89917C]">
            Current saved rate
          </p>
          <p className="mt-1 text-xl font-extrabold tracking-tight text-[#284615]">
            {category.pricePerKg !== undefined
              ? formatCurrency(category.pricePerKg)
              : "Not set"}
            <span className="ml-1 text-[10px] font-semibold text-[#89917C]">
              / kg
            </span>
          </p>
        </div>

        <div className="mt-4">
          <label
            htmlFor={`price-${category._id}`}
            className="mb-2 block text-xs font-bold text-[#46513C]"
          >
            Update price per kg (USD)
          </label>

          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#89917C]">
              $
            </span>

            <input
              id={`price-${category._id}`}
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={price}
              onChange={(event) => onPriceChange(event.target.value)}
              placeholder="0.00"
              disabled={saving}
              className="w-full rounded-xl border border-[#E3E5DA] bg-white py-3 pl-8 pr-4 text-sm font-semibold text-[#284615] outline-none transition placeholder:text-[#A5A99B] focus:border-[#789064] focus:ring-2 focus:ring-[#789064]/10 disabled:opacity-60"
            />
          </div>

          {!validPrice && price.trim() !== "" && (
            <p className="mt-1.5 text-[10px] text-[#A45B49]">
              Enter a valid non-negative price.
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F0EFE8] pt-4">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#89917C]">
              Last updated
            </p>
            <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-[#74796D]">
              <Clock3 size={11} className="shrink-0" />
              <span className="truncate">
                {formatDate(category.updatedAt)}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onSave}
            disabled={saving || !changed || !validPrice}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#284615] px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:bg-[#D8DCCF] disabled:text-[#858C7C]"
          >
            {saving ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                Saving
              </>
            ) : (
              <>
                <Check size={13} />
                Save price
              </>
            )}
          </button>
        </div>

        {changed && (
          <p className="mt-2 text-[10px] font-semibold text-[#A45B35]">
            Unsaved price change
          </p>
        )}
      </div>
    </motion.article>
  );
}

export default function AdminPricingPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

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

      const result = await response.json();

      if (!result.success || !result.data) {
        throw new Error(result.message || "Unable to load your account.");
      }

      if (result.data.role !== "admin") {
        toast.error("You do not have permission to access this page.");

        router.replace(
          result.data.role === "operator"
            ? "/operator/dashboard"
            : "/customer/dashboard"
        );
        return;
      }

      setProfile(result.data);
    } catch (err) {
      console.error("Admin pricing profile error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the Admin workspace."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  const loadCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true);

      const response = await authenticatedFetch("/api/categories/admin/all");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        throw new Error("You do not have Admin permission.");
      }

      if (!response.ok) {
        throw new Error("Unable to retrieve waste categories.");
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message || "Unable to retrieve categories.");
      }

      const rawData = result.data;
      const categoryList: Category[] = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.categories)
          ? rawData.categories
          : [];

      setCategories(categoryList);

      setPrices((previous) => {
        const next = { ...previous };

        for (const category of categoryList) {
          if (!(category._id in next)) {
            next[category._id] =
              category.pricePerKg === undefined
                ? ""
                : String(category.pricePerKg);
          }
        }

        return next;
      });
    } catch (err) {
      console.error("Admin pricing loading error:", err);
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to load category prices."
      );
    } finally {
      setCategoriesLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (profile?.role === "admin") {
      void loadCategories();
    }
  }, [profile, loadCategories]);

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      toast.success("You have been logged out.");
      router.replace("/login");
    } catch {
      toast.error("Unable to log out. Please try again.");
    }
  };

  const activeCount = categories.filter((item) => item.isActive).length;
  const inactiveCount = categories.length - activeCount;

  const averagePrice = useMemo(() => {
    const activePrices = categories
      .filter(
        (category) =>
          category.isActive &&
          typeof category.pricePerKg === "number" &&
          Number.isFinite(category.pricePerKg)
      )
      .map((category) => category.pricePerKg as number);

    if (activePrices.length === 0) return 0;

    return (
      activePrices.reduce((total, price) => total + price, 0) /
      activePrices.length
    );
  }, [categories]);

  const unsavedCount = categories.filter((category) => {
    const saved =
      category.pricePerKg === undefined
        ? ""
        : String(category.pricePerKg);

    return prices[category._id] !== saved;
  }).length;

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesSearch =
        !query ||
        category.name.toLowerCase().includes(query) ||
        category.description.toLowerCase().includes(query) ||
        (category.acceptedWaste || []).some((item) =>
          item.toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && category.isActive) ||
        (statusFilter === "INACTIVE" && !category.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

  const handlePriceChange = (id: string, value: string) => {
    setPrices((previous) => ({
      ...previous,
      [id]: value,
    }));
  };

  const handleSavePrice = async (category: Category) => {
    if (savingId) return;

    const rawPrice = prices[category._id] ?? "";
    const price = Number(rawPrice);

    if (
      rawPrice.trim() === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      toast.error("Enter a valid non-negative price per kg.");
      return;
    }

    try {
      setSavingId(category._id);

      const response = await authenticatedFetch(
        `/api/categories/${category._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pricePerKg: price,
          }),
        }
      );

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update the category price."
        );
      }

      const updatedCategory: Category = result.data;

      setCategories((previous) =>
        previous.map((item) =>
          item._id === category._id
            ? {
                ...item,
                ...updatedCategory,
                pricePerKg: price,
                updatedAt:
                  updatedCategory?.updatedAt || new Date().toISOString(),
              }
            : item
        )
      );

      setPrices((previous) => ({
        ...previous,
        [category._id]: String(price),
      }));

      toast.success(`Price updated for ${category.name}.`);
    } catch (err) {
      console.error("Pricing update error:", err);
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to update the price. Please try again."
      );
    } finally {
      setSavingId(null);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
  };

  if (loading) return <PageSkeleton />;

  if (error || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F4] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8E6DC] bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F3EC] text-[#284615]">
            <ShieldCheck size={27} />
          </div>

          <h1 className="mt-6 text-2xl font-bold text-[#1B1C19]">
            Unable to load pricing
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#74796D]">
            {error || "We could not retrieve your account information."}
          </p>

          <button
            type="button"
            onClick={() => void loadProfile()}
            className="mt-7 rounded-xl bg-[#284615] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
          >
            Try again
          </button>

          <button
            type="button"
            onClick={() => router.replace("/login")}
            className="mt-4 block w-full text-sm font-medium text-[#556349] hover:text-[#284615]"
          >
            Back to login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#1B1C19]">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[270px] shrink-0 flex-col overflow-hidden border-r border-[#E8E6DC] bg-white px-5 py-5 lg:flex">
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

          <div className="mt-8 shrink-0">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A0A496]">
              ADMIN WORKSPACE
            </p>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
            <SidebarNavigation pathname={pathname} />
          </div>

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

                <div className="mt-8 shrink-0">
                  <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A0A496]">
                    ADMIN WORKSPACE
                  </p>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
                  <SidebarNavigation
                    pathname={pathname}
                    onNavigate={() => setMobileMenuOpen(false)}
                  />
                </div>

                <div className="mt-auto shrink-0 pt-4">
                  <SidebarPromotion />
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
                  Pricing Management
                </p>
                <p className="hidden text-xs text-[#929589] sm:block">
                  Manage the rates for recyclable waste materials.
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

          <div className="mx-auto max-w-[1500px] space-y-8 px-5 py-7 md:px-8 md:py-9">
            {/* Intro hero */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45 }}
              className="relative isolate overflow-hidden rounded-[26px] bg-[#284615] px-6 py-7 text-white sm:px-9 sm:py-9"
            >
              <div className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full border-[38px] border-white/[0.055]" />
              <div className="pointer-events-none absolute -bottom-32 right-[28%] -z-10 h-60 w-60 rounded-full bg-white/[0.035]" />

              <div className="relative">
                <div className="max-w-2xl">
                  <div className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D8E5CC]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B7CE9E]" />
                    EcoCycle rate management
                  </div>

                  <h1 className="font-[family-name:var(--font-plus-jakarta-sans)] text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                    Fair rates for
                    <br className="hidden sm:block" /> a cleaner tomorrow.
                  </h1>

                  <p className="mt-3 max-w-xl text-sm leading-7 text-white/75">
                    Manage the price per kilogram for every waste category.
                    Keep material rates accurate so customers can understand
                    their estimated collection value before submitting a
                    pickup request.
                  </p>
                </div>
              </div>

              <div className="relative mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/15 pt-5 text-[11px] font-medium text-white/65">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={14} />
                  Admin-managed rates
                </span>
                <span className="flex items-center gap-2">
                  <Wallet size={14} />
                  USD per kilogram
                </span>
                <span className="flex items-center gap-2">
                  <Activity size={14} />
                  Category-based pricing
                </span>
              </div>
            </motion.section>

            {/* Statistics */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.4, delay: 0.05 }}
            >
              <div className="mb-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-[#89917C]">
                  PRICING OVERVIEW
                </p>
                <h2 className="mt-1.5 font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-bold tracking-tight text-[#1B1C19] sm:text-2xl">
                  Your category rates
                </h2>
                <p className="mt-1.5 text-sm text-[#74796D]">
                  Review category availability and the current price per kg.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Total categories"
                  value={categories.length}
                  description="All configured waste categories"
                  icon={Recycle}
                />
                <StatCard
                  label="Active categories"
                  value={activeCount}
                  description="Available for new requests"
                  icon={CheckCircle2}
                />
                <StatCard
                  label="Inactive categories"
                  value={inactiveCount}
                  description="Unavailable for new requests"
                  icon={Activity}
                />
                <div className="rounded-2xl border border-[#E8E6DC] bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#D5DDCA] hover:shadow-[0_8px_24px_rgba(40,70,21,0.06)] sm:p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F3EC] text-[#45652E]">
                      <Wallet size={19} />
                    </div>
                    <span className="rounded-full bg-[#F5F4EF] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#89917C]">
                      USD
                    </span>
                  </div>
                  <p className="mt-4 text-xs font-semibold text-[#74796D]">
                    Average active rate
                  </p>
                  <p className="mt-1 font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-extrabold tracking-tight text-[#284615]">
                    {formatCurrency(averagePrice)}
                  </p>
                  <p className="mt-1 text-[10px] text-[#A0A496]">
                    Average price per kilogram
                  </p>
                </div>
              </div>
            </motion.section>

            {/* Pricing directory */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.4, delay: 0.1 }}
            >
              <div className="mb-5 flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-[#89917C]">
                    CATEGORY RATE DIRECTORY
                  </p>

                  <h2 className="mt-1.5 font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-bold tracking-tight text-[#1B1C19] sm:text-2xl">
                    Manage category pricing
                  </h2>

                  <p className="mt-1.5 text-sm text-[#74796D]">
                    Update the price per kilogram for each waste category.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {unsavedCount > 0 && (
                    <span className="rounded-full bg-[#FBF0EC] px-3 py-2 text-[10px] font-bold text-[#A45B35]">
                      {unsavedCount} unsaved{" "}
                      {unsavedCount === 1 ? "change" : "changes"}
                    </span>
                  )}
                </div>
              </div>

              {/* Search and filters */}
              <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#E8E6DC] bg-white p-3 sm:flex-row sm:items-center sm:p-4">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929589]"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search categories or accepted waste..."
                    className="w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] py-3 pl-10 pr-4 text-xs text-[#284615] outline-none transition placeholder:text-[#A0A496] focus:border-[#789064] focus:bg-white"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Filter size={15} className="shrink-0 text-[#89917C]" />

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-3 py-3 text-xs font-semibold text-[#556349] outline-none focus:border-[#789064] sm:w-40"
                  >
                    <option value="ALL">All categories</option>
                    <option value="ACTIVE">Active only</option>
                    <option value="INACTIVE">Inactive only</option>
                  </select>

                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-xl px-3 py-3 text-[11px] font-bold text-[#74796D] transition hover:bg-[#F1F3EC] hover:text-[#284615]"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#74796D]">
                  Showing{" "}
                  <span className="font-extrabold text-[#284615]">
                    {filteredCategories.length}
                  </span>{" "}
                  of {categories.length} categories
                </p>

                <button
                  type="button"
                  onClick={() => void loadCategories()}
                  disabled={categoriesLoading}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#45652E] transition hover:text-[#284615] disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={categoriesLoading ? "animate-spin" : ""}
                  />
                  Refresh
                </button>
              </div>

              {categoriesLoading && categories.length === 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-[390px] animate-pulse rounded-2xl bg-[#E9E8DF]"
                    />
                  ))}
                </div>
              ) : filteredCategories.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DCE2D5] bg-white px-6 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDF2E8] text-[#556349]">
                    {categories.length === 0 ? (
                      <Wallet size={26} />
                    ) : (
                      <Search size={25} />
                    )}
                  </div>

                  <h3 className="mt-4 text-base font-bold text-[#284615]">
                    {categories.length === 0
                      ? "No pricing categories yet"
                      : "No matching categories"}
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-[#929589]">
                    {categories.length === 0
                      ? "Create your waste categories first. Their prices will appear here so you can manage them independently."
                      : "Try another search term or change the status filter to find a category."}
                  </p>

                  {categories.length > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-5 text-xs font-bold text-[#45652E] underline"
                    >
                      Clear filters
                    </button>
                  )}

                  {categories.length === 0 && (
                    <Link
                      href="/admin/categories"
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                    >
                      Manage categories
                    </Link>
                  )}
                </div>
              ) : (
                <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredCategories.map((category) => {
                    const savedPrice =
                      category.pricePerKg === undefined
                        ? ""
                        : String(category.pricePerKg);

                    const currentPrice = prices[category._id] ?? savedPrice;
                    const changed = currentPrice !== savedPrice;

                    return (
                      <PricingCard
                        key={category._id}
                        category={category}
                        price={currentPrice}
                        saving={savingId === category._id}
                        changed={changed}
                        onPriceChange={(value) =>
                          handlePriceChange(category._id, value)
                        }
                        onSave={() => void handleSavePrice(category)}
                      />
                    );
                  })}
                </div>
              )}
            </motion.section>

            {/* Pricing information */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.4, delay: 0.15 }}
              className="relative overflow-hidden rounded-2xl border border-[#DCE2D5] bg-[#F0F3EA] p-5 sm:p-6"
            >
              <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full border-[22px] border-[#789064]/10" />

              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#45652E]">
                  <ShieldCheck size={19} />
                </div>

                <div>
                  <h3 className="text-sm font-extrabold text-[#284615]">
                    How category pricing works
                  </h3>

                  <p className="mt-1 max-w-3xl text-xs leading-6 text-[#66745A]">
                    Each category has its own price per kilogram. When a
                    customer submits a new pickup request, the current
                    category rate is used to calculate the estimated fee.
                    Updating a rate here does not change the saved price or
                    fee of existing pickup requests.
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-lg bg-white px-3 py-2 text-[10px] font-bold text-[#45652E]">
                      New requests use current rates
                    </span>
                    <span className="rounded-lg bg-white px-3 py-2 text-[10px] font-bold text-[#45652E]">
                      Existing requests retain saved rates
                    </span>
                  </div>
                </div>
              </div>
            </motion.section>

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
