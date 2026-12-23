
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { authClient } from "@/lib/auth-client";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers3,
  Leaf,
  PackageOpen,
  Recycle,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

interface WasteCategory {
  _id: string;
  name: string;
  description: string;
  image: string;
  acceptedWaste: string[];
  pricePerKg?: number;
  isActive: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

const ITEMS_PER_PAGE = 6;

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
    transition: { staggerChildren: 0.08 },
  },
};

// Gets the category creation timestamp.
// Uses MongoDB ObjectId timestamp as a fallback if createdAt is unavailable.
const getCategoryTimestamp = (category: WasteCategory): number => {
  if (category.createdAt) {
    const timestamp = new Date(category.createdAt).getTime();

    if (!Number.isNaN(timestamp)) {
      return timestamp;
    }
  }

  if (/^[a-fA-F0-9]{24}$/.test(category._id)) {
    return parseInt(category._id.substring(0, 8), 16) * 1000;
  }

  return 0;
};

export default function WasteCategoriesPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Role-based Get Started redirect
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

      setCategories(
        result.data.filter((category: WasteCategory) => category.isActive)
      );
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

  // Search and sort categories
  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const result = categories.filter((category) => {
      const searchableContent = [
        category.name,
        category.description,
        ...(category.acceptedWaste || []),
      ]
        .join(" ")
        .toLowerCase();

      return searchableContent.includes(query);
    });

    if (sortOrder === "newest") {
      result.sort(
        (a, b) => getCategoryTimestamp(b) - getCategoryTimestamp(a)
      );
    } else if (sortOrder === "oldest") {
      result.sort(
        (a, b) => getCategoryTimestamp(a) - getCategoryTimestamp(b)
      );
    }

    return result;
  }, [categories, searchQuery, sortOrder]);

  // Reset pagination when search or sorting changes
  useEffect(() => {
    setCurrentPage(1);
    setSelectedCategory(null);
  }, [searchQuery, sortOrder]);

  const totalPages = Math.ceil(
    filteredCategories.length / ITEMS_PER_PAGE
  );

  const paginatedCategories = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    return filteredCategories.slice(
      startIndex,
      startIndex + ITEMS_PER_PAGE
    );
  }, [filteredCategories, currentPage]);

  const startItem =
    filteredCategories.length === 0
      ? 0
      : (currentPage - 1) * ITEMS_PER_PAGE + 1;

  const endItem = Math.min(
    currentPage * ITEMS_PER_PAGE,
    filteredCategories.length
  );

  // Compact pagination: first, last, current and nearby pages
  const pageNumbers = useMemo(() => {
    const pages: (number | string)[] = [];

    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    pages.push(1);

    if (currentPage > 3) {
      pages.push("left-ellipsis");
    }

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    for (let page = start; page <= end; page++) {
      pages.push(page);
    }

    if (currentPage < totalPages - 2) {
      pages.push("right-ellipsis");
    }

    pages.push(totalPages);

    return pages;
  }, [currentPage, totalPages]);

  const toggleDetails = (categoryId: string) => {
    setSelectedCategory((current) =>
      current === categoryId ? null : categoryId
    );
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSortOrder("all");
    setCurrentPage(1);
    setSelectedCategory(null);
  };

  return (
    <main className="overflow-hidden bg-[#FAF9F4] text-[#1B1C19]">
      {/* 01. HERO */}
      <section className="relative isolate overflow-hidden bg-[#284615] text-white">
        <div className="pointer-events-none absolute -left-32 -top-40 h-[440px] w-[440px] rounded-full border border-white/[0.07]" />
        <div className="pointer-events-none absolute -bottom-52 right-[20%] h-[400px] w-[400px] rounded-full bg-[#3F5E2A]/50 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-0 h-full w-[48%] bg-gradient-to-l from-[#3F5E2A]/25 to-transparent" />

        <div className="container-main relative grid min-h-[490px] items-center gap-5 py-10 sm:py-12 lg:min-h-[510px] lg:grid-cols-[1fr_0.9fr] lg:gap-8 lg:py-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="relative z-10 max-w-xl"
          >
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-8 bg-[#D9E8C8]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D9E8C8] sm:text-[11px]">
                Explore our materials
              </span>
            </div>

            <h1 className="font-heading text-[clamp(2.7rem,5vw,4.5rem)] font-semibold leading-[1.04] tracking-[-0.05em]">
              Every material
              <br />
              has a
              <span className="block font-normal italic text-[#D9E8C8]">
                second chance.
              </span>
            </h1>

            <p className="mt-5 max-w-[450px] text-sm leading-7 text-white/75 sm:text-[15px]">
              Explore the materials EcoCycle collects, discover
              accepted items, and check category details before
              arranging your collection.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                href="#browse-categories"
                className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#FAF9F4] px-6 py-3 text-sm font-semibold text-[#284615] transition duration-300 hover:-translate-y-0.5 hover:bg-[#D9E8C8]"
              >
                Browse categories
              </Link>
            </div>

            <div className="mt-8 flex items-center gap-3 border-t border-white/15 pt-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#D9E8C8]">
                <Recycle size={21} strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Sort. Collect. Recover.
                </p>
                <p className="mt-0.5 text-xs text-white/55">
                  A better journey for reusable materials.
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="relative mx-auto hidden w-full max-w-[460px] lg:block"
          >
            <div className="relative mx-auto aspect-[1.12/1] w-full">
              <div className="absolute left-[12%] top-[5%] h-[76%] w-[76%] rounded-full border border-white/10" />
              <div className="absolute left-[20%] top-[13%] h-[60%] w-[60%] rounded-full border border-dashed border-white/15" />

              <motion.div
                animate={{ rotate: [0, 4, 0], y: [0, -5, 0] }}
                transition={{
                  duration: 7,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute left-[15%] top-[13%] h-[63%] w-[68%] rounded-[45%_55%_55%_45%/45%_45%_55%_55%] bg-[#D9E8C8]"
              />

              <motion.div
                animate={{ rotate: [5, 7, 5], y: [0, 4, 0] }}
                transition={{
                  duration: 6,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute right-[9%] top-[19%] h-[55%] w-[43%] rounded-[26px] bg-[#E8CEAA]"
              >
                <div className="absolute inset-4 overflow-hidden rounded-[18px] border border-[#692C00]/15">
                  <svg
                    viewBox="0 0 180 220"
                    className="h-full w-full"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M90 20 C45 55 30 105 40 165 C80 155 120 125 140 75 C125 45 110 30 90 20Z"
                      fill="#8E3E00"
                      fillOpacity=".18"
                    />
                    <path
                      d="M90 20 C45 55 30 105 40 165 C80 155 120 125 140 75 C125 45 110 30 90 20Z"
                      stroke="#692C00"
                      strokeWidth="2"
                    />
                    <path
                      d="M45 155 C80 110 100 75 90 20"
                      stroke="#692C00"
                      strokeWidth="2"
                    />
                    <path
                      d="M72 115 L50 100 M90 85 L120 90 M60 140 L95 135"
                      stroke="#692C00"
                      strokeOpacity=".6"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </motion.div>

              <div className="absolute bottom-[9%] left-[8%] z-10 h-[54%] w-[64%] overflow-hidden rounded-[27px] bg-[#FAF9F4] shadow-2xl shadow-black/20">
                <div className="absolute inset-x-0 top-0 h-3 bg-[#B45309]" />
                <div className="flex h-full flex-col items-center justify-center px-5 pb-3 pt-6">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E0E4D6] text-[#284615]">
                    <Recycle size={34} strokeWidth={1.4} />
                  </div>
                  <p className="font-heading text-xl font-semibold tracking-tight text-[#284615]">
                    Reuse more.
                  </p>
                  <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-[#74796D]">
                    Waste to worth
                  </p>
                  <div className="mt-5 flex w-full justify-center gap-2">
                    <span className="h-1.5 w-8 rounded-full bg-[#284615]" />
                    <span className="h-1.5 w-8 rounded-full bg-[#B45309]" />
                    <span className="h-1.5 w-8 rounded-full bg-[#9AA58D]" />
                  </div>
                </div>
              </div>

              <motion.div
                animate={{ y: [0, -7, 0], rotate: [0, 5, 0] }}
                transition={{
                  duration: 4.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute right-[6%] top-[8%] z-20 flex h-[82px] w-[82px] items-center justify-center rounded-[23px] bg-[#3F5E2A] shadow-xl shadow-black/15"
              >
                <svg
                  viewBox="0 0 80 80"
                  className="h-14 w-14"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M40 12 C18 25 15 43 25 64 C48 62 62 43 55 25 C50 17 45 14 40 12Z"
                    stroke="#D9E8C8"
                    strokeWidth="2"
                  />
                  <path
                    d="M25 61 C34 43 43 29 40 12"
                    stroke="#D9E8C8"
                    strokeWidth="2"
                  />
                </svg>
              </motion.div>

              <motion.div
                animate={{ y: [0, 6, 0], rotate: [0, -5, 0] }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute bottom-[12%] right-[7%] z-20 flex h-[72px] w-[72px] items-center justify-center rounded-[20px] bg-[#B45309] shadow-xl shadow-black/15"
              >
                <Layers3 size={32} strokeWidth={1.4} className="text-white" />
              </motion.div>

              <div className="absolute left-[7%] top-[22%] h-3 w-3 rounded-full bg-[#E8CEAA]" />
              <div className="absolute right-[22%] bottom-[8%] h-2 w-2 rounded-full bg-[#D9E8C8]" />
              <div className="absolute left-[27%] bottom-[2%] h-2 w-2 rounded-full bg-white/50" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* 02. CATEGORY INTRODUCTION */}
      <section className="relative py-14 md:py-[76px]">
        <div className="container-main">
          <div className="grid gap-8 md:grid-cols-[1fr_0.85fr] md:items-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={reveal}
            >
              <div className="mb-4 flex items-center gap-3">
                <span className="h-px w-7 bg-[#B45309]" />
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#556349]">
                  A guide to your materials
                </p>
              </div>

              <h2 className="max-w-[570px] font-heading text-3xl font-semibold leading-[1.17] tracking-[-0.035em] sm:text-4xl md:text-[2.8rem]">
                Not all waste is the same.
                <span className="block font-normal italic text-[#556349]">
                  Know what belongs where.
                </span>
              </h2>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={reveal}
              className="md:border-l md:border-[#C3C8BA] md:pl-9"
            >
              <p className="text-sm leading-7 text-[#74796D] sm:text-[15px]">
                Each category has its own accepted materials and
                collection rate. Use this directory to identify
                what you have and understand the information
                before requesting a collection.
              </p>

              <div className="mt-5 flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E0E4D6] text-[#284615]">
                  <CheckCircle2 size={18} />
                </div>
                <span className="text-xs font-medium text-[#556349]">
                  Clear material and rate information
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 03. CATEGORY COLLECTION */}
      <section
        id="browse-categories"
        className="scroll-mt-20 bg-[#F0F0E9] py-14 md:py-[76px]"
      >
        <div className="container-main">
          <div className="mb-9 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="mb-3 flex items-center gap-3">
                <span className="h-px w-7 bg-[#B45309]" />
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#556349]">
                  Find your material
                </p>
              </div>

              <h2 className="font-heading text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
                Waste categories
                <span className="text-[#556349]">.</span>
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-7 text-[#74796D]">
                Explore the available materials, review accepted
                items, and find the category that matches your waste.
              </p>
            </div>

            {!loading && !error && (
              <div className="flex items-center gap-3 border-l-2 border-[#9AA58D] pl-4">
                <span className="font-mono text-3xl font-semibold tracking-tight text-[#284615]">
                  {categories.length.toString().padStart(2, "0")}
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#284615]">
                    Available
                  </p>
                  <p className="text-[10px] text-[#74796D]">
                    Active categories
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Search and sorting */}
          <div className="mb-8 rounded-2xl border border-[#D8DACE] bg-[#FAF9F4] p-4 sm:p-5">
            <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="relative">
                <Search
                  size={19}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#556349]"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search by category, material, or description..."
                  aria-label="Search waste categories"
                  className="h-[52px] w-full rounded-xl border border-[#D8DACE] bg-white pl-12 pr-11 text-sm text-[#1B1C19] outline-none transition-all placeholder:text-[#9A9D91] hover:border-[#9AA58D] focus:border-[#556349] focus:ring-2 focus:ring-[#556349]/10"
                />

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#74796D] transition hover:bg-[#E0E4D6] hover:text-[#284615]"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-[52px] shrink-0 items-center gap-2 text-[#556349]">
                  <Layers3 size={17} />
                  <span className="text-xs font-semibold">Sort:</span>
                </div>

                <select
                  value={sortOrder}
                  onChange={(event) => setSortOrder(event.target.value)}
                  aria-label="Sort categories"
                  className="h-[52px] min-w-0 flex-1 rounded-xl border border-[#D8DACE] bg-white px-3 text-sm font-medium text-[#284615] outline-none transition hover:border-[#9AA58D] focus:border-[#556349] focus:ring-2 focus:ring-[#556349]/10 sm:min-w-[190px]"
                >
                  <option value="all">All categories</option>
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E3DE] pt-4">
              <p className="text-xs text-[#74796D]">
                Showing{" "}
                <span className="font-semibold text-[#284615]">
                  {filteredCategories.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-[#284615]">
                  {categories.length}
                </span>{" "}
                categories
              </p>

              {(searchQuery || sortOrder !== "all") && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#284615] transition hover:text-[#B45309]"
                >
                  <X size={14} />
                  Clear search and sorting
                </button>
              )}
            </div>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-xl border border-[#D8DACE] bg-[#FAF9F4] p-3"
                >
                  <div className="h-48 animate-pulse rounded-lg bg-[#E9E8E3]" />
                  <div className="mt-5 h-5 w-2/3 animate-pulse rounded bg-[#E9E8E3]" />
                  <div className="mt-3 h-3 w-full animate-pulse rounded bg-[#E9E8E3]" />
                  <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-[#E9E8E3]" />
                  <div className="mt-5 h-8 w-1/3 animate-pulse rounded bg-[#E9E8E3]" />
                </div>
              ))}
            </div>
          )}

          {/* Error state */}
          {!loading && error && (
            <div className="rounded-xl border border-[#D8DACE] bg-[#FAF9F4] px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F2DFC5] text-[#92400E]">
                <AlertCircle size={27} />
              </div>
              <h3 className="mt-5 font-heading text-xl font-semibold">
                Categories could not be loaded.
              </h3>
              <p className="mt-2 text-sm text-[#74796D]">{error}</p>
              <button
                type="button"
                onClick={fetchCategories}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#284615] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && categories.length === 0 && (
            <div className="relative overflow-hidden rounded-xl border border-dashed border-[#AEB6A3] bg-[#FAF9F4] px-5 py-16 text-center">
              <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full border border-[#E0E4D6]" />
              <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E0E4D6] text-[#284615]">
                <PackageOpen size={30} strokeWidth={1.5} />
              </div>
              <h3 className="relative mt-5 font-heading text-xl font-semibold">
                No active categories yet
              </h3>
              <p className="relative mx-auto mt-2 max-w-md text-sm leading-7 text-[#74796D]">
                There are currently no active waste categories.
                New categories will appear here when the EcoCycle
                administration team adds and activates them.
              </p>
            </div>
          )}

          {/* No search results */}
          {!loading &&
            !error &&
            categories.length > 0 &&
            filteredCategories.length === 0 && (
              <div className="rounded-xl border border-dashed border-[#AEB6A3] bg-[#FAF9F4] px-5 py-14 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E0E4D6] text-[#556349]">
                  <Search size={25} />
                </div>
                <h3 className="mt-4 font-heading text-xl font-semibold">
                  No matching materials
                </h3>
                <p className="mt-2 text-sm text-[#74796D]">
                  Try another category name or accepted material.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 text-sm font-semibold text-[#284615] underline underline-offset-4 transition hover:text-[#556349]"
                >
                  Clear search and sorting
                </button>
              </div>
            )}

          {/* Category cards */}
          {!loading && !error && paginatedCategories.length > 0 && (
            <motion.div
              key={`${currentPage}-${searchQuery}-${sortOrder}`}
              variants={stagger}
              initial="hidden"
              animate="visible"
              className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {paginatedCategories.map((category) => {
                const isSelected = selectedCategory === category._id;

                return (
                  <motion.article
                    key={category._id}
                    variants={reveal}
                    className="group overflow-hidden rounded-xl border border-[#D8DACE] bg-[#FAF9F4] transition-all duration-300 hover:-translate-y-1 hover:border-[#9AA58D] hover:shadow-[0_16px_38px_rgba(40,70,21,0.08)]"
                  >
                    <div className="relative h-[215px] overflow-hidden bg-[#E9E8E3]">
                      {category.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={category.image}
                          alt={category.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#E0E4D6] to-[#D9E8C8] text-[#556349]">
                          <Recycle size={48} strokeWidth={1.2} />
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-[#1B1C19]/35 via-transparent to-transparent" />

                      <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-md border border-white/40 bg-[#FAF9F4]/90 px-3 py-1.5 backdrop-blur-sm">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#556349]" />
                        <span className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#284615]">
                          Active
                        </span>
                      </div>

                      <div className="absolute bottom-4 left-4">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/80">
                          Material category
                        </p>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-heading text-xl font-semibold tracking-tight text-[#1B1C19]">
                            {category.name}
                          </h3>
                        </div>

                        {typeof category.pricePerKg === "number" && (
                          <div className="shrink-0 rounded-lg bg-[#E0E4D6] px-3 py-2 text-right">
                            <p className="font-mono text-sm font-semibold text-[#284615]">
                              ${category.pricePerKg.toLocaleString()}
                            </p>
                            <p className="mt-0.5 text-[9px] font-medium uppercase tracking-wider text-[#556349]">
                              Per kg
                            </p>
                          </div>
                        )}
                      </div>

                      <p className="mt-3 line-clamp-3 min-h-[60px] text-[13px] leading-6 text-[#74796D]">
                        {category.description ||
                          "Explore the accepted materials in this category."}
                      </p>

                      <div className="mt-5 border-t border-[#E3E3DE] pt-4">
                        <div className="mb-3 flex items-center justify-between">
                          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#556349]">
                            Accepted materials
                          </p>
                          <span className="font-mono text-[10px] text-[#74796D]">
                            {(category.acceptedWaste || [])
                              .length.toString()
                              .padStart(2, "0")}
                          </span>
                        </div>

                        {category.acceptedWaste?.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {category.acceptedWaste.slice(0, 3).map((waste) => (
                              <span
                                key={waste}
                                className="rounded-md bg-[#EFEEE9] px-2.5 py-1.5 text-[10px] font-medium text-[#556349]"
                              >
                                {waste}
                              </span>
                            ))}
                            {category.acceptedWaste.length > 3 && (
                              <span className="rounded-md bg-[#E0E4D6] px-2.5 py-1.5 text-[10px] font-semibold text-[#284615]">
                                +{category.acceptedWaste.length - 3} more
                              </span>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-[#8A8E83]">
                            No items listed yet.
                          </p>
                        )}
                      </div>

                      {/* Details toggle */}
                      <button
                        type="button"
                        onClick={() => toggleDetails(category._id)}
                        aria-expanded={isSelected}
                       className="mt-5 flex w-full items-center justify-between border-t border-[#E3E3DE] pt-4 pb-2 text-left text-xs font-semibold text-[#284615] transition-colors hover:text-[#B45309]"
                      >
                        {isSelected
                          ? "Close category details"
                          : "View category details"}

                        <motion.span
                          animate={{ rotate: isSelected ? 90 : 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <ArrowRight size={16} />
                        </motion.span>
                      </button>

                      {/* Expanded details */}
                      <AnimatePresence initial={false}>
                        {isSelected && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="overflow-hidden"
                          >
                            <div className="border-t border-[#E3E3DE] pt-6">
                              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#556349]">
                                About this category
                              </p>

                              <p className="mt-2 text-xs leading-6 text-[#74796D]">
                                {category.description ||
                                  "No additional description is available."}
                              </p>

                              <p className="mb-3 mt-5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#556349]">
                                Complete accepted materials list
                              </p>

                              {category.acceptedWaste?.length > 0 ? (
                                <ul className="grid grid-cols-1 gap-2">
                                  {category.acceptedWaste.map((waste) => (
                                    <li
                                      key={waste}
                                      className="flex items-center gap-2 text-xs text-[#43483E]"
                                    >
                                      <Check
                                        size={14}
                                        className="shrink-0 text-[#556349]"
                                      />
                                      {waste}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-xs text-[#74796D]">
                                  No accepted items have been listed yet.
                                </p>
                              )}

                              {typeof category.pricePerKg === "number" && (
                                <div className="mt-5 flex items-center justify-between rounded-lg bg-[#E0E4D6] p-3">
                                  <div>
                                    <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#556349]">
                                      Listed collection rate
                                    </p>
                                    <p className="mt-1 font-mono text-lg font-semibold text-[#284615]">
                                      ${category.pricePerKg.toLocaleString()}
                                    </p>
                                  </div>
                                  <span className="text-[10px] font-medium text-[#556349]">
                                    Per kilogram
                                  </span>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.article>
                );
              })}
            </motion.div>
          )}

          {/* Compact Pagination */}
          {!loading && !error && filteredCategories.length > 0 && (
            <div className="mt-8 flex flex-col gap-3 border-t border-[#D8DACE] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-[#74796D]">
                Showing{" "}
                <span className="font-semibold text-[#284615]">
                  {startItem}–{endItem}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-[#284615]">
                  {filteredCategories.length}
                </span>{" "}
                categories
              </p>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-1.5">
                  {/* Previous */}
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage((page) => Math.max(1, page - 1));
                      setSelectedCategory(null);
                    }}
                    disabled={currentPage === 1}
                    aria-label="Previous page"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-[#C3C8BA] bg-[#FAF9F4] text-[#284615] transition hover:border-[#556349] hover:bg-[#E0E4D6] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronLeft size={15} />
                  </button>

                  {/* Page numbers and ellipses */}
                  {pageNumbers.map((page) => {
                    if (typeof page === "string") {
                      return (
                        <span
                          key={page}
                          className="flex h-8 w-6 items-center justify-center text-[11px] text-[#74796D]"
                          aria-hidden="true"
                        >
                          ...
                        </span>
                      );
                    }

                    return (
                      <button
                        key={page}
                        type="button"
                        onClick={() => {
                          setCurrentPage(page);
                          setSelectedCategory(null);
                        }}
                        aria-label={`Go to page ${page}`}
                        aria-current={
                          currentPage === page ? "page" : undefined
                        }
                        className={`h-8 min-w-8 rounded-md px-2 text-[11px] font-semibold transition ${
                          currentPage === page
                            ? "bg-[#284615] text-white shadow-sm"
                            : "border border-[#C3C8BA] bg-[#FAF9F4] text-[#556349] hover:border-[#556349] hover:bg-[#E0E4D6]"
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}

                  {/* Next */}
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage((page) =>
                        Math.min(totalPages, page + 1)
                      );
                      setSelectedCategory(null);
                    }}
                    disabled={currentPage === totalPages}
                    aria-label="Next page"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-[#C3C8BA] bg-[#FAF9F4] text-[#284615] transition hover:border-[#556349] hover:bg-[#E0E4D6] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 04. FINAL CTA */}
      <section className="relative isolate overflow-hidden bg-[#284615] py-14 text-white md:py-[72px]">
        <div className="pointer-events-none absolute -right-28 -top-40 h-[350px] w-[350px] rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -bottom-44 left-[22%] h-[350px] w-[350px] rounded-full bg-[#3F5E2A]/50 blur-3xl" />

        <div className="container-main relative">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="max-w-2xl">
              <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D9E8C8]">
                <Leaf size={15} />
                Your next step
              </div>

              <h2 className="font-heading text-3xl font-semibold leading-[1.15] tracking-[-0.035em] sm:text-4xl">
                Ready to give your
                <span className="block font-normal italic text-[#D9E8C8]">
                  materials a new purpose?
                </span>
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-7 text-white/65">
                Explore the available categories, identify your
                materials, and take the next step towards arranging
                a collection with EcoCycle.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGetStarted}
              disabled={isPending}
              className="inline-flex min-h-12 shrink-0 items-center justify-center self-start rounded-lg bg-[#FAF9F4] px-7 py-3.5 text-sm font-semibold text-[#284615] transition duration-300 hover:-translate-y-0.5 hover:bg-[#D9E8C8] disabled:cursor-wait disabled:opacity-70 lg:self-center"
            >
              Get started
            </button>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
            <div className="flex items-center gap-2 text-xs text-white/60">
              <Recycle size={16} className="text-[#D9E8C8]" />
              <span>Make every material count.</span>
            </div>
            <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/40">
              EcoCycle · Waste Categories
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
