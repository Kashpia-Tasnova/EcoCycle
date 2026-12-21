"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CreditCard,
  History,
  ReceiptText,
  Wallet,
} from "lucide-react";

export default function CustomerPaymentsPage() {
  return (
    <main className="min-h-screen bg-[#FAF9F4] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/customer/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#284615] transition hover:gap-3"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="mb-8">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#284615] text-white">
                <Wallet size={23} />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-[#284615] sm:text-3xl">
                  Payment History
                </h1>
                <p className="mt-1 text-sm text-[#77776D]">
                  View and track your collection payments.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-[#E9E8DF] bg-white p-5 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F1F4EA] text-[#284615]">
                <ReceiptText size={21} />
              </div>
              <h2 className="mt-4 font-semibold text-[#284615]">
                Transaction Records
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#77776D]">
                Your verified collection payment transactions will appear here.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9E8DF] bg-white p-5 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F1F4EA] text-[#284615]">
                <CreditCard size={21} />
              </div>
              <h2 className="mt-4 font-semibold text-[#284615]">
                Payment Details
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#77776D]">
                Payment amounts, methods, dates, and transaction IDs will be
                available for each payment.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9E8DF] bg-white p-5 shadow-sm sm:col-span-2 lg:col-span-1">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F1F4EA] text-[#284615]">
                <History size={21} />
              </div>
              <h2 className="mt-4 font-semibold text-[#284615]">
                Payment Status
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#77776D]">
                You will be able to track successful, pending, and failed
                payment transactions.
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-3xl border border-[#E9E8DF] bg-white px-5 py-14 text-center shadow-sm sm:px-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F1F4EA] text-[#284615]">
              <Wallet size={30} />
            </div>

            <h2 className="mt-5 text-xl font-bold text-[#284615]">
              No Payment Records Yet
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#77776D]">
              Your payment history will appear here once a collection request
              has been completed and a payment has been processed.
            </p>

            <Link
              href="/customer/dashboard/requests"
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#284615] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3A5D24]"
            >
              View My Requests
            </Link>
          </div>
        </motion.div>
      </div>
    </main>
  );
}