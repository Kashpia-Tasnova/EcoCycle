"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDownRight,
  ArrowLeft,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  CreditCard,
  History,
  LayoutDashboard,
  Leaf,
  Loader2,
  LogOut,
  Menu,
  PackageCheck,
  RefreshCw,
  ReceiptText,
  Truck,
  UserRound,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "CANCELLED";

interface PaymentRecord {
  _id: string;
  requestId: string;
  requestNumber: string;
  customerId: string;
  amount: number;
  currency: "usd";
  status: PaymentStatus;
  stripeCheckoutSessionId: string;
  stripePaymentIntentId?: string;
  stripeCustomerId?: string;
  paymentMethod?: string;
  transactionId?: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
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
    active: false,
  },
  {
    label: "Payment History",
    href: "/customer/dashboard/payments",
    icon: Wallet,
    active: true,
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

const paymentStatusConfig: Record<
  PaymentStatus,
  { label: string; color: string; background: string }
> = {
  PENDING: {
    label: "Pending",
    color: "#946B20",
    background: "#FBF2DF",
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
  CANCELLED: {
    label: "Cancelled",
    color: "#74796D",
    background: "#EFEEE9",
  },
};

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

function formatCurrency(amount: number, currency = "usd") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount || 0);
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

function formatDateTime(date?: string) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function CustomerPaymentsPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [retryLoadingId, setRetryLoadingId] = useState<string | null>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const response = await authenticatedFetch("/api/payments/history");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load your payment history.");
      }

      const result = await response.json();

      if (!result.success || !Array.isArray(result.payments)) {
        throw new Error(
          result.message || "Could not retrieve your payment records.",
        );
      }

      setPayments(result.payments);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading payments.",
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
      // Payment history has its own visible loading and error states.
    }
  }, [router]);

  useEffect(() => {
    void loadProfile();
    void loadPayments();
  }, [loadProfile, loadPayments]);

  const paymentStats = useMemo(() => {
    const successful = payments.filter(
      (payment) => payment.status === "PAID",
    );

    return {
      total: payments.length,
      paid: successful.length,
      pending: payments.filter((payment) => payment.status === "PENDING")
        .length,
      totalPaid: successful.reduce(
        (sum, payment) => sum + payment.amount,
        0,
      ),
    };
  }, [payments]);

  const sortedPayments = useMemo(() => {
    return [...payments].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime(),
    );
  }, [payments]);

  const handleRetryPayment = async (payment: PaymentRecord) => {
    if (retryLoadingId) return;

    if (!["FAILED", "CANCELLED"].includes(payment.status)) {
      return;
    }

    setRetryLoadingId(payment._id);

    try {
      const response = await authenticatedFetch(
        "/api/payments/checkout-session",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            requestId: payment.requestId,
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
          result.message || "Unable to restart your payment. Please try again.",
        );
      }

      toast.success("Redirecting you to secure Stripe Checkout...");
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong while restarting your payment.",
      );
    } finally {
      setRetryLoadingId(null);
    }
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/customer/dashboard");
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
                  Payment History
                </p>

                <p className="hidden text-xs text-[#74796D] sm:block">
                  Review your EcoCycle collection transactions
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
                          Payment updates will appear here.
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
                  <Wallet size={13} />
                  YOUR TRANSACTIONS
                </div>

                <h1 className="font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[36px]">
                  Your payment records, all in one place.
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-white/75">
                  Keep track of payments made for your waste collection
                  requests. Your transaction records are updated after
                  verification by EcoCycle.
                </p>

                <Link
                  href="/customer/dashboard/requests"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F5F4EF] px-5 py-3 text-sm font-bold text-[#284615] shadow-sm transition hover:-translate-y-0.5 hover:bg-white"
                >
                  <History size={16} />
                  View My Requests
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
                  label: "Total Transactions",
                  value: paymentStats.total,
                  icon: ReceiptText,
                  color: "#284615",
                  background: "#EFF2E9",
                },
                {
                  label: "Successful Payments",
                  value: paymentStats.paid,
                  icon: CheckCircle2,
                  color: "#397A58",
                  background: "#EAF3EC",
                },
                {
                  label: "Pending Payments",
                  value: paymentStats.pending,
                  icon: Clock3,
                  color: "#946B20",
                  background: "#FBF2DF",
                },
                {
                  label: "Total Paid",
                  value: formatCurrency(paymentStats.totalPaid),
                  icon: Wallet,
                  color: "#376B9B",
                  background: "#EAF2F9",
                  isAmount: true,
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
                          backgroundColor: stat.background,
                          color: stat.color,
                        }}
                      >
                        <Icon size={16} />
                      </span>
                    </div>

                    <p
                      className={`mt-3 font-extrabold tracking-tight text-[#284615] ${
                        stat.isAmount
                          ? "text-xl sm:text-2xl"
                          : "text-[25px] sm:text-[29px]"
                      }`}
                    >
                      {loading ? "—" : stat.value}
                    </p>
                  </div>
                );
              })}
            </motion.section>

            {/* Transaction records */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45, delay: 0.14 }}
              className="overflow-hidden rounded-[20px] border border-[#E8E6DC] bg-white"
            >
              <div className="flex flex-col gap-4 border-b border-[#E8E6DC] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <h3 className="text-[16px] font-extrabold text-[#284615]">
                    Transaction Records
                  </h3>

                  <p className="mt-1 text-[11px] text-[#929589]">
                    {loading
                      ? "Loading payment records..."
                      : `${payments.length} transaction${payments.length === 1 ? "" : "s"} found`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={loadPayments}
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

              {loading ? (
                /* Loading state */
                <div className="space-y-3 p-5 sm:p-6">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="animate-pulse rounded-xl border border-[#E8E6DC] p-5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="h-4 w-36 rounded bg-[#EFF2E9]" />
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
                    Could not load payment history
                  </h4>

                  <p className="mt-2 max-w-sm text-xs leading-5 text-[#929589]">
                    {pageError}
                  </p>

                  <button
                    type="button"
                    onClick={loadPayments}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                  >
                    <RefreshCw size={14} />
                    Try Again
                  </button>
                </div>
              ) : sortedPayments.length === 0 ? (
                /* Empty state */
                <div className="flex flex-col items-center px-6 py-14 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#EFF2E9] text-[#556D3B]">
                    <Wallet size={28} />
                  </div>

                  <h4 className="mt-4 text-sm font-bold text-[#284615]">
                    No Payment Records Yet
                  </h4>

                  <p className="mt-2 max-w-sm text-xs leading-5 text-[#929589]">
                    Your payment history will appear here when you make
                    payments for your waste collection requests.
                  </p>

                  <Link
                    href="/customer/dashboard/requests"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                  >
                    <ReceiptText size={14} />
                    View My Requests
                  </Link>
                </div>
              ) : (
                /* Payment records */
                <div className="divide-y divide-[#EEEDE6]">
                  {sortedPayments.map((payment, index) => {
                    const status =
                      paymentStatusConfig[payment.status] ??
                      paymentStatusConfig.PENDING;

                    const canRetry = ["FAILED", "CANCELLED"].includes(
                      payment.status,
                    );

                    return (
                      <motion.article
                        key={payment._id}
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
                                {payment.requestNumber || "Collection Request"}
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
                                Created {formatDate(payment.createdAt)}
                              </span>

                              {payment.paidAt && (
                                <span className="inline-flex items-center gap-1.5">
                                  <CheckCircle2 size={13} />
                                  Paid {formatDate(payment.paidAt)}
                                </span>
                              )}
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                              {payment.paymentMethod && (
                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF2E9] px-2.5 py-1.5 text-[10px] font-semibold text-[#556D3B]">
                                  <CreditCard size={12} />
                                  {payment.paymentMethod}
                                </span>
                              )}

                              {payment.transactionId && (
                                <span className="rounded-lg bg-[#F5F4EF] px-2.5 py-1.5 text-[10px] font-medium text-[#74796D]">
                                  Transaction: {payment.transactionId}
                                </span>
                              )}
                            </div>

                            {payment.failureReason && (
                              <p className="mt-3 text-[10px] leading-5 text-[#B34B43]">
                                {payment.failureReason}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EEEDE6] pt-3 lg:min-w-[210px] lg:flex-col lg:items-end lg:justify-center lg:border-0 lg:pt-0">
                            <div className="lg:text-right">
                              <p className="text-[9px] font-semibold uppercase tracking-wider text-[#A1A397]">
                                Amount
                              </p>

                              <p className="mt-1 text-xl font-extrabold text-[#284615]">
                                {formatCurrency(
                                  payment.amount,
                                  payment.currency,
                                )}
                              </p>

                              <p className="mt-1 text-[9px] text-[#929589]">
                                Updated {formatDateTime(payment.updatedAt)}
                              </p>
                            </div>

                            {canRetry && (
                              <button
                                type="button"
                                onClick={() => handleRetryPayment(payment)}
                                disabled={retryLoadingId !== null}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {retryLoadingId === payment._id ? (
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
                                    Try Payment Again
                                  </>
                                )}
                              </button>
                            )}

                            {payment.status === "PENDING" && (
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FBF2DF] px-3 py-2 text-[10px] font-semibold text-[#946B20]">
                                <Clock3 size={13} />
                                Awaiting confirmation
                              </span>
                            )}

                            {payment.status === "PAID" && (
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAF3EC] px-3 py-2 text-[10px] font-semibold text-[#397A58]">
                                <CheckCircle2 size={13} />
                                Payment verified
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.article>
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
    </div>
  );
}