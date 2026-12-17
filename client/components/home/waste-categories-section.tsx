
"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  Leaf,
  Recycle,
  FileText,
  Wine,
  Package,
  Cpu,
  Sparkles,
  ArrowRight,
} from "lucide-react";

const categories = [
  {
    id: "plastic",
    name: "Plastic",
    price: "$5 / kg",
    description: "Clean, sorted plastics ready for a second life.",
    icon: Recycle,
    number: "01",
  },
  {
    id: "paper",
    name: "Paper & Cardboard",
    price: "$8 / kg",
    description: "Dry paper fibers, boxes and cartons.",
    icon: FileText,
    number: "02",
  },
  {
    id: "glass",
    name: "Glass",
    price: "$8 / kg",
    description: "Bottles and jars collected for responsible recycling.",
    icon: Wine,
    number: "03",
  },
  {
    id: "metal",
    name: "Metal",
    price: "$5 / kg",
    description: "Household metal packaging and small scrap.",
    icon: Package,
    number: "04",
  },
  {
    id: "organic",
    name: "Organic",
    price: "$10 / kg",
    description: "Food scraps and biodegradable materials for composting.",
    icon: Leaf,
    number: "05",
  },
  {
    id: "electronics",
    name: "Electronics",
    price: "$12 / kg",
    description: "Small devices handled through safe e-waste channels.",
    icon: Cpu,
    number: "06",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.14,
    },
  },
};

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 35,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      ease: "easeOut" as const,
    },
  },
};

export default function WasteCategoriesSection() {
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

          {/* Left-aligned Supporting Text */}
          <p className="text-left text-xs font-semibold tracking-[0.12em] text-[#74796D]">
            RESPONSIBLE COLLECTION · BETTER RECYCLING
          </p>
        </motion.div>

        {/* Category Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
        >
          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <motion.article
                key={category.id}
                variants={cardVariants}
                whileHover={{ y: -4 }}
                className="group relative flex min-h-[225px] flex-col overflow-hidden rounded-xl border border-[#C3C8BA]/70 bg-white p-3 transition-colors duration-300 hover:border-[#556349]/50 hover:shadow-[0_12px_28px_rgba(27,28,25,0.08)] sm:min-h-[215px] sm:p-5"
              >
                {/* Number and Icon */}
                <div className="mb-4 flex items-center justify-between sm:mb-5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E9EDE2] text-[#284615] transition-all duration-300 group-hover:bg-[#284615] group-hover:text-white sm:h-10 sm:w-10">
                    <Icon size={20} strokeWidth={1.7} />
                  </div>

                  <span className="font-mono text-[10px] text-[#8A8E83] sm:text-xs">
                    {category.number}
                  </span>
                </div>

                {/* Category Name */}
                <h3 className="font-heading text-sm font-bold leading-snug text-[#1B1C19] transition-colors group-hover:text-[#284615] sm:text-lg">
                  {category.name}
                </h3>

                {/* Price */}
                <p className="mt-1.5 font-mono text-[11px] font-semibold text-[#556349] sm:text-xs">
                  {category.price}
                </p>

                {/* Description */}
                <p className="mt-2 flex-1 text-[11px] leading-5 text-[#43483E] sm:mt-3 sm:text-[13px] sm:leading-6">
                  {category.description}
                </p>

                {/* Learn More */}
                <div className="mt-3 border-t border-[#E9E8E3] pt-3 sm:mt-4">
                  <Link
                    href={`/waste-categories#${category.id}`}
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
            );
          })}
        </motion.div>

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

        {/* Recycling AI CTA */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mt-12 flex flex-col items-start justify-between gap-5 rounded-2xl bg-[#284615] p-6 sm:flex-row sm:items-center sm:p-8"
        >
          <div className="max-w-[540px]">
            <p className="font-heading text-xl font-bold text-white sm:text-2xl">
              Not sure where it belongs?
            </p>

            <p className="mt-2 text-sm leading-6 text-white/75">
              Get help identifying your waste and learn how
              to dispose of it responsibly.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("open-recycling-ai")
              )
            }
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#FAF9F4] px-5 py-3 text-sm font-semibold text-[#284615] transition-all duration-200 hover:-translate-y-0.5 hover:bg-white"
          >
            Ask Recycling AI
          </button>
        </motion.div>
      </div>
    </section>
  );
}
