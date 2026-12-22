
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Leaf,
  Loader2,
  RefreshCw,
  Wallet,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import { authenticatedFetch } from "@/lib/api";

type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "CANCELLED";

interface PaymentRecord {
  _id: string;
  requestId: string;
  requestNumber: string;
  amount: number;
  currency: "usd";
  status: PaymentStatus;
  stripeCheckoutSessionId: string;
  transactionId?: string;
  paymentMethod?: string;
  failureReason?: string;
  createdAt: string;
  paidAt?: string;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function formatDate(date?: string) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function PaymentSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const sessionId = searchParams.get("session_id");

  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const verifyPayment = useCallback(async () => {
    if (!sessionId) {
      setError("The Stripe Checkout session ID is missing.");
      setLoading(false);
      return;
    }

    try {
      setError("");

      const response = await authenticatedFetch("/api/payments/history");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to verify your payment right now.");
      }

      const result = await response.json();

      if (!result.success || !Array.isArray(result.payments)) {
        throw new Error(
          result.message || "Could not retrieve your payment history.",
        );
      }

      const matchingPayment = result.payments.find(
        (item: PaymentRecord) =>
          item.stripeCheckoutSessionId === sessionId,
      );

      if (matchingPayment) {
        setPayment(matchingPayment);
      } else {
        setPayment(null);
      }
    } catch (verificationError) {
      setError(
        verificationError instanceof Error
          ? verificationError.message
          : "Something went wrong while verifying your payment.",
      );
    } finally {
      setLoading(false);
    }
  }, [router, sessionId]);

  useEffect(() => {
    void verifyPayment();
  }, [verifyPayment, attempt]);

  useEffect(() => {
    if (!sessionId || payment?.status === "PAID") return;

    if (
      payment?.status === "FAILED" ||
      payment?.status === "CANCELLED"
    ) {
      return;
    }

    if (attempt >= 5) return;

    const timer = window.setTimeout(() => {
      setAttempt((current) => current + 1);
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [attempt, payment, sessionId]);

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setAttempt(0);
    void verifyPayment();
  };

  const isPaid = payment?.status === "PAID";
  const isFailed =
    payment?.status === "FAILED" ||
    payment?.status === "CANCELLED";

  const isStillProcessing =
    !isPaid && !isFailed && !error && Boolean(sessionId);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF9F4] px-4 py-10">
      <div className="w-full max-w-[560px]">
        {/* Brand */}
        <Link
          href="/customer/dashboard"
          className="mb-8 flex items-center justify-center gap-2"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#284615] text-white">
            <Leaf size={21} />
          </span>

          <span className="text-xl font-extrabold tracking-tight text-[#284615]">
            EcoCycle
          </span>
        </Link>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="overflow-hidden rounded-[24px] border border-[#E8E6DC] bg-white shadow-sm"
        >
          <div className="px-6 py-10 text-center sm:px-10">
            {/* Status icon */}
            <div
              className={`mx-auto flex h-[76px] w-[76px] items-center justify-center rounded-full ${
                isPaid
                  ? "bg-[#EAF3EC] text-[#397A58]"
                  : isFailed
                    ? "bg-[#F9EAE8] text-[#B34B43]"
                    : error
                      ? "bg-[#FBF2DF] text-[#946B20]"
                      : "bg-[#EFF2E9] text-[#556D3B]"
              }`}
            >
              {loading ? (
                <Loader2 size={34} className="animate-spin" />
              ) : isPaid ? (
                <CheckCircle2 size={37} />
              ) : isFailed ? (
                <XCircle size={37} />
              ) : error ? (
                <RefreshCw size={32} />
              ) : (
                <Clock3 size={36} />
              )}
            </div>

            {/* Heading */}
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-[#284615] sm:text-[28px]">
              {loading
                ? "Checking your payment..."
                : isPaid
                  ? "Payment successful!"
                  : isFailed
                    ? "Payment not completed"
                    : error
                      ? "Unable to verify payment"
                      : "Payment is processing"}
            </h1>

            <p className="mx-auto mt-3 max-w-[390px] text-sm leading-6 text-[#74796D]">
              {loading
                ? "Please wait while we check the payment confirmation from Stripe."
                : isPaid
                  ? "Your payment has been confirmed. Your collection request payment status has been updated."
                  : isFailed
                    ? payment?.failureReason ||
                      "Your payment was not completed. You can return to your requests and try again if payment is still due."
                    : error
                      ? error
                      : "Stripe has returned you to EcoCycle. We are waiting for the payment confirmation from our secure payment server. This may take a little while."}
            </p>

            {/* Payment details */}
            {payment && (
              <div className="mt-8 rounded-2xl border border-[#E8E6DC] bg-[#FAF9F4] p-5 text-left">
                <div className="flex items-center justify-between gap-3 border-b border-[#E8E6DC] pb-4">
                  <span className="text-xs font-semibold text-[#929589]">
                    Payment amount
                  </span>

                  <span className="text-xl font-extrabold text-[#284615]">
                    {formatCurrency(payment.amount)}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-xs text-[#929589]">
                      Request number
                    </span>

                    <span className="text-right text-xs font-bold text-[#284615]">
                      {payment.requestNumber || "Not available"}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-4">
                    <span className="text-xs text-[#929589]">
                      Payment status
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        isPaid
                          ? "bg-[#EAF3EC] text-[#397A58]"
                          : isFailed
                            ? "bg-[#F9EAE8] text-[#B34B43]"
                            : "bg-[#F0ECF8] text-[#69549B]"
                      }`}
                    >
                      {payment.status}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-4">
                    <span className="text-xs text-[#929589]">
                      Transaction ID
                    </span>

                    <span className="max-w-[220px] break-all text-right text-[10px] font-semibold text-[#556D3B]">
                      {payment.transactionId || "Not available"}
                    </span>
                  </div>

                  {payment.paymentMethod && (
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-xs text-[#929589]">
                        Payment method
                      </span>

                      <span className="text-right text-xs font-semibold text-[#556D3B]">
                        {payment.paymentMethod}
                      </span>
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-4">
                    <span className="text-xs text-[#929589]">
                      Paid at
                    </span>

                    <span className="text-right text-xs font-semibold text-[#556D3B]">
                      {formatDate(payment.paidAt)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Waiting / verification information */}
            {!loading && isStillProcessing && (
              <div className="mt-6 rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 py-3 text-left">
                <div className="flex items-start gap-3">
                  <Clock3
                    size={17}
                    className="mt-0.5 shrink-0 text-[#946B20]"
                  />

                  <p className="text-[11px] leading-5 text-[#74796D]">
                    Your payment will only be marked as paid after EcoCycle
                    receives and verifies Stripe&apos;s webhook confirmation.
                    Please do not make another payment while this one is being
                    checked.
                  </p>
                </div>

                <p className="mt-2 text-[10px] text-[#929589]">
                  Verification attempt: {Math.min(attempt + 1, 6)} of 6
                </p>
              </div>
            )}

            {/* Error information */}
            {!loading && error && (
              <button
                type="button"
                onClick={handleRetry}
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8DACE] px-5 py-3 text-xs font-bold text-[#556D3B] transition hover:bg-[#F5F4EF]"
              >
                <RefreshCw size={14} />
                Try Again
              </button>
            )}

            {/* Actions */}
            <div className="mt-8 flex flex-col gap-3">
              {isPaid ? (
                <>
                  <Link
                    href="/customer/dashboard/payments"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3.5 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                  >
                    <Wallet size={15} />
                    View Payment History
                  </Link>

                  <Link
                    href="/customer/dashboard/requests"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8DACE] px-5 py-3.5 text-xs font-bold text-[#556D3B] transition hover:bg-[#FAF9F4]"
                  >
                    View My Requests
                  </Link>
                </>
              ) : isFailed ? (
                <>
                  <Link
                    href="/customer/dashboard/requests"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3.5 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                  >
                    <Wallet size={15} />
                    Return to My Requests
                  </Link>

                  <Link
                    href="/customer/dashboard/payments"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8DACE] px-5 py-3.5 text-xs font-bold text-[#556D3B] transition hover:bg-[#FAF9F4]"
                  >
                    View Payment History
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3.5 text-xs font-bold text-white transition hover:bg-[#3F5E2A] disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <RefreshCw size={15} />
                    )}
                    Check Payment Status
                  </button>

                  <Link
                    href="/customer/dashboard/payments"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8DACE] px-5 py-3.5 text-xs font-bold text-[#556D3B] transition hover:bg-[#FAF9F4]"
                  >
                    View Payment History
                  </Link>
                </>
              )}

              <Link
                href="/customer/dashboard"
                className="inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold text-[#929589] transition hover:text-[#284615]"
              >
                <ArrowLeft size={14} />
                Back to Dashboard
              </Link>
            </div>
          </div>
        </motion.section>

        <p className="mt-6 text-center text-[10px] text-[#929589]">
          Secure payments powered by Stripe · EcoCycle
        </p>
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#FAF9F4]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 size={30} className="animate-spin text-[#284615]" />
            <p className="text-xs font-medium text-[#74796D]">
              Loading payment information...
            </p>
          </div>
        </main>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
