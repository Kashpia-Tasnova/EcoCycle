
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { authClient } from "@/lib/auth-client";
import {
  Check,
  CheckCircle2,
  Clock3,
  Leaf,
  Recycle,
  Scale,
  ShieldCheck,
  Sprout,
  Truck,
  Wallet,
  RefreshCw,
  AlertCircle,
  PackageOpen,
  ClipboardCheck,
} from "lucide-react";

interface WasteCategory {
  _id: string;
  name: string;
  description: string;
  image: string;
  acceptedWaste: string[];
  pricePerKg?: number;
  isActive: boolean;
}

type ServiceTone = "sage" | "sand" | "green" | "neutral";

const services: {
  number: string;
  title: string;
  eyebrow: string;
  description: string;
  icon: typeof Truck;
  features: string[];
  tone: ServiceTone;
}[] = [
  {
    number: "01",
    title: "Waste collection",
    eyebrow: "CONVENIENT PICKUPS",
    description:
      "Arrange a pickup from your home or business. Select waste categories, enter estimated quantities and choose a preferred collection time.",
    icon: Truck,
    features: ["Pickup requests", "Flexible scheduling"],
    tone: "sage",
  },
  {
    number: "02",
    title: "Sorting & weighing",
    eyebrow: "ACCURATE RECORDS",
    description:
      "Collected materials are recorded by category and actual weight, giving you a clearer picture of what has been collected.",
    icon: Scale,
    features: ["Category-based records", "Weight verification"],
    tone: "sand",
  },
  {
    number: "03",
    title: "Recycling & recovery",
    eyebrow: "RESPONSIBLE PROCESSING",
    description:
      "Recyclable and non-recyclable materials are recorded separately to support organized processing and responsible recovery.",
    icon: Recycle,
    features: ["Material separation", "Recycling records"],
    tone: "green",
  },
  {
    number: "04",
    title: "Collection tracking",
    eyebrow: "CLEAR UPDATES",
    description:
      "Follow your collection request through its stages, from submission and scheduling to payment and recycling records.",
    icon: ShieldCheck,
    features: ["Request progress", "Payment records"],
    tone: "neutral",
  },
];

const processSteps = [
  {
    number: "01",
    title: "Request",
    description:
      "Choose your waste categories, estimated quantities and preferred pickup time.",
    icon: ClipboardCheck,
  },
  {
    number: "02",
    title: "Collect",
    description:
      "An assigned Operator schedules your pickup and records the actual collected weight.",
    icon: Truck,
  },
  {
    number: "03",
    title: "Recover",
    description:
      "Review your collection and payment records as materials move through processing.",
    icon: Recycle,
  },
];

const reveal = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" as const },
  },
};

const stagger = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.1 },
  },
};

const serviceBackgrounds: Record<ServiceTone, string> = {
  sage: "bg-[#E0E4D6]",
  sand: "bg-[#F2DFC5]",
  green: "bg-[#DDE5D5]",
  neutral: "bg-[#EFEEE9]",
};

const serviceIconBackgrounds: Record<ServiceTone, string> = {
  sage: "bg-[#D9E8C8]",
  sand: "bg-[#E8CEAA]",
  green: "bg-[#C9D8BE]",
  neutral: "bg-[#E3E3DE]",
};

export default function ServicesPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleGetStarted = () => {
    if (isPending) return;

    if (!session?.user) {
      router.push("/login");
      return;
    }

    const role = (
      session.user as typeof session.user & { role?: string }
    ).role?.toLowerCase();

    if (role === "admin") {
      router.push("/admin/dashboard");
    } else if (role === "operator") {
      router.push("/operator/dashboard");
    } else {
      router.push("/customer/dashboard/request-pickup");
    }
  };

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const apiUrl = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
      ).replace(/\/$/, "");

      const response = await fetch(`${apiUrl}/api/categories`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`Unable to load categories (${response.status}).`);
      }

      const result = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error("The server returned an unexpected response.");
      }

      setCategories(result.data);
    } catch (err) {
      console.error("Category fetching error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the EcoCycle server."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return (
    <main className="overflow-hidden bg-[#FAF9F4] text-[#1B1C19]">
      {/* =====================================================
          01. HERO
      ===================================================== */}

      <section className="relative isolate overflow-hidden bg-[#284615] text-white">
        <div className="pointer-events-none absolute -right-36 -top-40 h-[480px] w-[480px] rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -right-12 -top-16 h-[300px] w-[300px] rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -bottom-32 left-[35%] h-80 w-80 rounded-full bg-[#3F5E2A]/50 blur-3xl" />

        <div className="container-main relative grid min-h-[calc(100svh-76px)] items-center gap-10 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-8">
          {/* Hero content */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative z-10 max-w-xl"
          >
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-8 bg-[#D9E8C8]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D9E8C8]">
                The EcoCycle approach
              </span>
            </div>

            <h1 className="font-heading text-[clamp(2.5rem,5vw,4.5rem)] font-semibold leading-[1.06] tracking-[-0.045em]">
              A cleaner way
              <br />
              to manage
              <span className="block font-normal italic text-[#D9E8C8]">
                what we waste.
              </span>
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-7 text-white/75 sm:text-base">
              EcoCycle makes waste collection easier to arrange and
              easier to track. Request a pickup, follow the collection
              process, and see how your waste is handled responsibly.
            </p>

            <div className="mt-7">
              <Link
                href="#our-services"
                className="inline-flex items-center rounded-lg bg-[#FAF9F4] px-5 py-3 text-sm font-semibold text-[#284615] transition duration-300 hover:-translate-y-0.5 hover:bg-[#D9E8C8]"
              >
                Explore our services
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/15 pt-5 text-xs text-white/70">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-[#D9E8C8]" />
                Convenient pickup
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-[#D9E8C8]" />
                Verified weighing
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-[#D9E8C8]" />
                Clear tracking
              </span>
            </div>
          </motion.div>

          {/* Simple editorial journey illustration */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="relative mx-auto flex w-full max-w-[490px] items-center justify-center py-10 sm:py-14"
          >
            <div className="w-full">
              <div className="mb-9 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D9E8C8]/80">
                  A simple journey
                </span>
              </div>

              <div className="relative grid grid-cols-3 gap-3 sm:gap-5">
                <div className="absolute left-[16%] right-[16%] top-[51px] h-px bg-[#D9E8C8]/40" />

                {/* Collection */}
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="relative z-10"
                >
                  <div className="flex aspect-square items-center justify-center bg-[#D9E8C8] text-[#284615] shadow-lg">
                    <Truck
                      className="h-9 w-9 sm:h-11 sm:w-11"
                      strokeWidth={1.5}
                    />
                  </div>

                  <p className="mt-5 font-mono text-[10px] text-[#D9E8C8]/65">
                    01
                  </p>
                  <h3 className="mt-1 text-sm font-semibold sm:text-base">
                    Collect
                  </h3>
                  <p className="mt-1 text-[10px] leading-5 text-white/55 sm:text-xs">
                    Pick up
                  </p>
                </motion.div>

                {/* Sorting */}
                <motion.div
                  animate={{ y: [0, 5, 0] }}
                  transition={{
                    duration: 4.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="relative z-10 pt-7"
                >
                  <div className="flex aspect-square items-center justify-center bg-[#E8CEAA] text-[#692C00] shadow-lg">
                    <Scale
                      className="h-9 w-9 sm:h-11 sm:w-11"
                      strokeWidth={1.5}
                    />
                  </div>

                  <p className="mt-5 font-mono text-[10px] text-[#D9E8C8]/65">
                    02
                  </p>
                  <h3 className="mt-1 text-sm font-semibold sm:text-base">
                    Sort
                  </h3>
                  <p className="mt-1 text-[10px] leading-5 text-white/55 sm:text-xs">
                    Verify weight
                  </p>
                </motion.div>

                {/* Recovery */}
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{
                    duration: 4.2,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="relative z-10"
                >
                  <div className="flex aspect-square items-center justify-center bg-[#C9D8BE] text-[#284615] shadow-lg">
                    <Sprout
                      className="h-9 w-9 sm:h-11 sm:w-11"
                      strokeWidth={1.5}
                    />
                  </div>

                  <p className="mt-5 font-mono text-[10px] text-[#D9E8C8]/65">
                    03
                  </p>
                  <h3 className="mt-1 text-sm font-semibold sm:text-base">
                    Recover
                  </h3>
                  <p className="mt-1 text-[10px] leading-5 text-white/55 sm:text-xs">
                    Reuse wisely
                  </p>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* =====================================================
          02. INTRODUCTION
      ===================================================== */}

      <section className="py-16 md:py-20">
        <div className="container-main grid gap-8 md:grid-cols-[0.9fr_1.1fr] md:items-center">
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#556349]">
              A better approach
            </p>

            <h2 className="max-w-lg font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-4xl md:text-[2.65rem]">
              Waste management, connected from start to finish.
            </h2>
          </div>

          <div className="md:pl-10">
            <p className="max-w-2xl text-[15px] leading-8 text-[#43483E]">
              Good waste management depends on what happens at every
              stage. EcoCycle connects collection requests, verified
              weighing, transparent records and recycling information
              in one platform. That means less uncertainty for customers
              and a more organized process for every collection.
            </p>

            <div className="mt-7 grid max-w-xl grid-cols-2 gap-5 border-t border-[#C3C8BA] pt-5">
              <div>
                <div className="flex items-center gap-2 text-[#284615]">
                  <Clock3 size={17} />
                  <span className="text-sm font-semibold">
                    Convenient
                  </span>
                </div>

                <p className="mt-2 text-xs leading-6 text-[#74796D]">
                  Request and follow collections in one place.
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 text-[#284615]">
                  <Wallet size={17} />
                  <span className="text-sm font-semibold">
                    Transparent
                  </span>
                </div>

                <p className="mt-2 text-xs leading-6 text-[#74796D]">
                  Clear weight and payment records.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          03. SERVICES
      ===================================================== */}

      <section
        id="our-services"
        className="scroll-mt-20 bg-[#F5F4EF] py-16 md:py-20"
      >
        <div className="container-main">
          <div className="mb-10 max-w-2xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#556349]">
              What we offer
            </p>

            <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Practical services. A more responsible process.
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-7 text-[#74796D]">
              From the first pickup request to the final processing
              record, every stage has a clear purpose.
            </p>
          </div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.12 }}
            className="grid gap-4 sm:grid-cols-2"
          >
            {services.map((service) => {
              const Icon = service.icon;

              return (
                <motion.article
                  key={service.number}
                  variants={reveal}
                  className={`group flex min-h-[230px] flex-col rounded-2xl border border-[#C3C8BA]/70 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#556349]/50 hover:shadow-[0_14px_35px_rgba(40,70,21,0.09)] sm:p-6 ${serviceBackgrounds[service.tone]}`}
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl text-[#284615] transition-transform duration-300 group-hover:scale-105 ${serviceIconBackgrounds[service.tone]}`}
                    >
                      <Icon size={21} strokeWidth={1.8} />
                    </div>

                    <span className="font-mono text-xs text-[#74796D]">
                      / {service.number}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-1 flex-col">
                    <p className="text-[10px] font-bold tracking-[0.16em] text-[#556349]">
                      {service.eyebrow}
                    </p>

                    <h3 className="mt-1 font-heading text-xl font-semibold tracking-tight">
                      {service.title}
                    </h3>

                    <p className="mt-2 max-w-lg text-[13px] leading-6 text-[#43483E]">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#284615]/10 pt-4">
                    {service.features.map((feature) => (
                      <span
                        key={feature}
                        className="flex items-center gap-1.5 text-[11px] font-medium text-[#556349]"
                      >
                        <Check size={13} />
                        {feature}
                      </span>
                    ))}
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* =====================================================
          04. WASTE CATEGORIES
      ===================================================== */}

      <section
        id="available-categories"
        className="scroll-mt-20 bg-[#E0E4D6] py-16 md:py-20"
      >
        <div className="container-main">
          <div className="mb-9 max-w-xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#556349]">
              Collection options
            </p>

            <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Know what you can send for collection.
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#43483E]">
              Browse the active waste categories accepted by EcoCycle.
              Category details and pricing are managed through our platform.
            </p>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-xl border border-[#C3C8BA]/70 bg-[#FAF9F4] p-4"
                >
                  <div className="h-36 animate-pulse rounded-lg bg-[#EFEEE9]" />
                  <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-[#EFEEE9]" />
                  <div className="mt-3 h-3 w-full animate-pulse rounded bg-[#EFEEE9]" />
                  <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-[#EFEEE9]" />
                </div>
              ))}
            </div>
          )}

          {/* Error state */}
          {!loading && error && (
            <div className="rounded-2xl border border-[#C3C8BA] bg-[#FAF9F4] px-6 py-10 text-center">
              <AlertCircle
                className="mx-auto text-[#92400E]"
                size={30}
              />

              <h3 className="mt-3 font-heading text-lg font-semibold">
                Categories could not be loaded
              </h3>

              <p className="mt-2 text-sm text-[#74796D]">{error}</p>

              <button
                onClick={fetchCategories}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#284615] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && categories.length === 0 && (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#9AA58D] bg-[#FAF9F4]/70 px-5 py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E0E4D6] text-[#284615]">
                <PackageOpen size={27} strokeWidth={1.6} />
              </div>

              <h3 className="mt-4 font-heading text-xl font-semibold">
                No active categories yet
              </h3>

              <p className="mt-2 max-w-md text-sm leading-7 text-[#74796D]">
                Our collection categories will appear here when the
                EcoCycle administration team adds and activates them.
                Check back soon to explore available materials and pricing.
              </p>
            </div>
          )}

          {/* Dynamic category cards */}
          {!loading && !error && categories.length > 0 && (
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {categories.slice(0, 6).map((category) => (
                <motion.article
                  key={category._id}
                  variants={reveal}
                  className="group overflow-hidden rounded-xl border border-[#C3C8BA]/70 bg-[#FAF9F4] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(40,70,21,0.09)]"
                >
                  <div className="relative h-36 overflow-hidden bg-[#EFEEE9]">
                    {category.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={category.image}
                        alt={category.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#556349]">
                        <Recycle size={36} strokeWidth={1.4} />
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-heading text-lg font-semibold">
                        {category.name}
                      </h3>

                      {typeof category.pricePerKg === "number" && (
                        <span className="shrink-0 rounded-md bg-[#E0E4D6] px-2 py-1 font-mono text-[11px] font-semibold text-[#284615]">
                          {category.pricePerKg.toLocaleString()} / kg
                        </span>
                      )}
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs leading-6 text-[#74796D]">
                      {category.description}
                    </p>

                    {category.acceptedWaste?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {category.acceptedWaste.slice(0, 3).map((waste) => (
                          <span
                            key={waste}
                            className="rounded-full bg-[#EFEEE9] px-2.5 py-1 text-[10px] text-[#556349]"
                          >
                            {waste}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.article>
              ))}
            </motion.div>
          )}

          {/* View all categories */}
          {!loading && !error && categories.length > 0 && (
            <div className="mt-9 flex justify-center">
              <Link
                href="/waste-categories"
                className="rounded-lg border border-[#284615] px-6 py-3 text-sm font-semibold text-[#284615] transition duration-300 hover:bg-[#284615] hover:text-white"
              >
                View all categories
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================
          05. HOW IT WORKS
      ===================================================== */}

      <section className="bg-[#FAF9F4] py-16 md:py-20">
        <div className="container-main">
          <div className="mb-12 max-w-2xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#556349]">
              The collection journey
            </p>

            <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              From your request to responsible recovery.
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-7 text-[#74796D]">
              Three straightforward stages make the collection process
              easier to understand and follow.
            </p>
          </div>

          <div className="relative grid gap-9 md:grid-cols-3 md:gap-10">
            <div className="absolute left-[16%] right-[16%] top-6 hidden h-px bg-[#C3C8BA] md:block" />

            {processSteps.map((step, index) => {
              const Icon = step.icon;

              return (
                <motion.div
                  key={step.number}
                  variants={reveal}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.12 }}
                  className="relative"
                >
                  <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-[#C3C8BA] bg-[#FAF9F4] text-[#284615] transition-colors duration-300 hover:bg-[#E0E4D6]">
                    <Icon size={20} strokeWidth={1.7} />
                  </div>

                  <p className="mt-5 font-mono text-[11px] tracking-widest text-[#8A8E83]">
                    STEP {step.number}
                  </p>

                  <h3 className="mt-2 font-heading text-xl font-semibold">
                    {step.title}
                  </h3>

                  <p className="mt-2 max-w-xs text-sm leading-7 text-[#74796D]">
                    {step.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================
          06. FINAL CTA
      ===================================================== */}

      <section className="relative overflow-hidden bg-[#284615] py-14 text-white md:py-16">
        <div className="pointer-events-none absolute -right-20 -top-32 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-4 -top-16 h-40 w-40 rounded-full border border-white/10" />

        <div className="container-main relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#D9E8C8]">
              <Sprout size={16} />
              Start with EcoCycle
            </div>

            <h2 className="font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Let's make responsible waste management easier.
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-7 text-white/70">
              Start a collection request and follow your waste through
              a clearer, more organized process.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGetStarted}
            disabled={isPending}
            className="inline-flex shrink-0 items-center justify-center self-start rounded-lg bg-[#FAF9F4] px-5 py-3.5 text-sm font-semibold text-[#284615] transition duration-300 hover:-translate-y-1 hover:bg-[#D9E8C8] disabled:cursor-wait disabled:opacity-70 md:self-center"
          >
            Get started
          </button>
        </div>
      </section>
    </main>
  );
}
