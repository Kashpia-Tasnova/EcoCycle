
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Recycle, Sparkles } from "lucide-react";

interface WasteCategory {
  _id: string;
  name: string;
  description: string;
  image: string;
  isActive: boolean;
}

interface CategoriesResponse {
  success: boolean;
  data: WasteCategory[];
  message?: string;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 30,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut" as const,
    },
  },
};

export default function WasteCategoriesSection() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/categories`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load waste categories. Please try again.");
      }

      const result: CategoriesResponse = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error("Invalid category data received from the server.");
      }

      // Only display active categories created by the Admin.
      // The Home page displays a maximum of six categories.
      const activeCategories = result.data
        .filter((category) => category.isActive)
        .slice(0, 6);

      setCategories(activeCategories);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading categories."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return (
    <section className="relative overflow-hidden bg-[#FAF9F4] py-16 sm:py-20 lg:py-24">
      {/* Background Decoration */}
      <div className="pointer-events-none absolute -right-32 top-10 h-72 w-72 rounded-full bg-[#E9EDE2] opacity-60 blur-3xl" />

      <div className="container-main relative z-10">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mb-10 flex flex-col gap-5 sm:mb-12"
        >
          <div className="max-w-[650px]">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#C3C8BA] bg-white px-3 py-1.5">
              <Sparkles size={14} className="text-[#556349]" />

              <span className="text-[11px] font-bold tracking-[0.12em] text-[#556349]">
                WHAT WE COLLECT
              </span>
            </div>

            <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-[#1B1C19] sm:text-4xl lg:text-[46px]">
              Every material has{" "}
              <span className="text-[#556349]">
                a next chapter.
              </span>
            </h2>

            <p className="mt-4 max-w-[540px] text-sm leading-7 text-[#43483E] sm:text-base">
              From everyday packaging to old devices, discover
              the materials we collect and give your waste a
              better destination.
            </p>
          </div>

          <p className="text-left text-xs font-semibold tracking-[0.12em] text-[#74796D]">
            RESPONSIBLE COLLECTION · BETTER RECYCLING
          </p>
        </motion.div>

        {/* Loading State */}
        {loading && (
          <div
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
            aria-label="Loading waste categories"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="min-h-[260px] animate-pulse overflow-hidden rounded-xl border border-[#C3C8BA]/70 bg-white p-3 sm:p-5"
              >
                <div className="mb-4 h-28 rounded-lg bg-[#E9EDE2] sm:h-36" />
                <div className="mb-3 h-4 w-2/3 rounded bg-[#E9EDE2]" />
                <div className="h-3 w-full rounded bg-[#F5F4EF]" />
                <div className="mt-2 h-3 w-4/5 rounded bg-[#F5F4EF]" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-xl border border-[#C3C8BA] bg-white px-5 py-10 text-center">
            <p className="text-sm text-[#43483E]">{error}</p>

            <button
              type="button"
              onClick={fetchCategories}
              className="mt-5 rounded-lg bg-[#284615] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3F5E2A]"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && categories.length === 0 && (
          <div className="rounded-xl border border-[#C3C8BA] bg-white px-5 py-12 text-center">
            <Recycle
              size={36}
              strokeWidth={1.4}
              className="mx-auto mb-4 text-[#556349]"
            />

            <h3 className="font-heading text-lg font-bold text-[#1B1C19]">
              No Categories Available Yet
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#43483E]">
              Our waste collection categories will appear here
              once they are added by the Admin.
            </p>
          </div>
        )}

        {/* Dynamic Category Cards */}
        {!loading && !error && categories.length > 0 && (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.12 }}
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
          >
            {categories.map((category, index) => (
              <motion.article
                key={category._id}
                variants={cardVariants}
                whileHover={{ y: -4 }}
                className="group relative flex min-h-[260px] flex-col overflow-hidden rounded-xl border border-[#C3C8BA]/70 bg-white p-3 transition-all duration-300 hover:border-[#556349]/50 hover:shadow-[0_12px_28px_rgba(27,28,25,0.08)] sm:min-h-[290px] sm:p-5"
              >
                {/* Category Image */}
                <div className="relative mb-4 h-28 overflow-hidden rounded-lg bg-[#E9EDE2] sm:h-36">
                  {category.image ? (
                    <img
                      src={category.image}
                      alt={category.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#556349]">
                      <Recycle size={38} strokeWidth={1.4} />
                    </div>
                  )}

                  <span className="absolute right-3 top-3 rounded-md bg-[#FAF9F4]/90 px-2.5 py-1 font-mono text-[10px] text-[#284615]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                {/* Category Name */}
                <h3 className="font-heading text-sm font-bold leading-snug text-[#1B1C19] transition-colors group-hover:text-[#284615] sm:text-lg">
                  {category.name}
                </h3>

                {/* Category Description */}
                <p className="mt-2 flex-1 text-[11px] leading-5 text-[#43483E] sm:mt-3 sm:text-[13px] sm:leading-6 line-clamp-3">
                  {category.description}
                </p>

                {/* Learn More */}
                <div className="mt-3 border-t border-[#E9E8E3] pt-3 sm:mt-4">
                  <Link
                    href="/waste-categories"
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#284615] sm:text-xs"
                  >
                    Learn more

                    <ArrowRight
                      size={14}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </Link>
                </div>
              </motion.article>
            ))}
          </motion.div>
        )}

        {/* Explore All Categories */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mt-9 flex justify-center sm:mt-11"
        >
          <Link
            href="/waste-categories"
            className="inline-flex items-center justify-center rounded-lg bg-[#284615] px-6 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3F5E2A] hover:shadow-lg"
          >
            Explore All Categories
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
