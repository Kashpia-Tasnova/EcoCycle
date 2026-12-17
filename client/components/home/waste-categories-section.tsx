
"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Leaf,
  Recycle,
  FileText,
  Wine,
  Package,
  Cpu,
  Sparkles,
} from "lucide-react";

const filters = ["All Categories", "Everyday Waste", "Special Waste"];

const categories = [
  {
    id: "organic",
    name: "Organic Waste",
    description:
      "Food scraps, garden waste, and other biodegradable materials ready for composting.",
    examples: "Food scraps · Leaves · Garden waste",
    group: "Everyday Waste",
    icon: Leaf,
    number: "01",
    visual: "bg-[#E9EDE2]",
    iconColor: "text-[#284615]",
    decoration: "bg-[#D9E2CC]",
  },
  {
    id: "plastic",
    name: "Plastic Waste",
    description:
      "Give everyday plastic packaging and containers a second chance through recycling.",
    examples: "Bottles · Containers · Packaging",
    group: "Everyday Waste",
    icon: Recycle,
    number: "02",
    visual: "bg-[#EFEEE9]",
    iconColor: "text-[#556349]",
    decoration: "bg-[#DDE0D5]",
  },
  {
    id: "paper",
    name: "Paper & Cardboard",
    description:
      "Keep paper products in circulation and reduce the need for new raw materials.",
    examples: "Newspapers · Boxes · Office paper",
    group: "Everyday Waste",
    icon: FileText,
    number: "03",
    visual: "bg-[#F3EDE3]",
    iconColor: "text-[#8E4A16]",
    decoration: "bg-[#E9DCC9]",
  },
  {
    id: "glass",
    name: "Glass Waste",
    description:
      "Separate glass containers so they can be collected and processed responsibly.",
    examples: "Glass bottles · Jars · Containers",
    group: "Everyday Waste",
    icon: Wine,
    number: "04",
    visual: "bg-[#E7ECE5]",
    iconColor: "text-[#3F5E2A]",
    decoration: "bg-[#D3DED0]",
  },
  {
    id: "metal",
    name: "Metal Waste",
    description:
      "Recover useful metals from discarded household and commercial materials.",
    examples: "Aluminium cans · Steel · Scrap metal",
    group: "Special Waste",
    icon: Package,
    number: "05",
    visual: "bg-[#F0EDE5]",
    iconColor: "text-[#692C00]",
    decoration: "bg-[#E5DCCE]",
  },
  {
    id: "ewaste",
    name: "Electronic Waste",
    description:
      "Handle unwanted electronic devices carefully to support safer recovery and disposal.",
    examples: "Old phones · Cables · Small devices",
    group: "Special Waste",
    icon: Cpu,
    number: "06",
    visual: "bg-[#EAEAE3]",
    iconColor: "text-[#556349]",
    decoration: "bg-[#DADCD1]",
  },
];

export default function WasteCategoriesSection() {
  const [activeFilter, setActiveFilter] = useState("All Categories");

  const filteredCategories =
    activeFilter === "All Categories"
      ? categories
      : categories.filter(
          (category) => category.group === activeFilter
        );

  return (
    <section className="relative overflow-hidden bg-[#FAF9F4] py-20 sm:py-24 lg:py-28">
      {/* Decorative Background */}
      <div className="pointer-events-none absolute -right-32 top-20 h-80 w-80 rounded-full bg-[#E9EDE2] opacity-60 blur-3xl" />
      <div className="pointer-events-none absolute -left-32 bottom-10 h-72 w-72 rounded-full bg-[#F0EDE5] opacity-70 blur-3xl" />

      <div className="container-main relative z-10">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mb-10 flex flex-col gap-7 lg:mb-14 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-[650px]">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#C3C8BA] bg-white/70 px-3.5 py-2">
              <Sparkles size={15} className="text-[#556349]" />
              <span className="text-xs font-semibold tracking-wide text-[#556349]">
                WHAT WE COLLECT
              </span>
            </div>

            <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-[#1B1C19] sm:text-4xl lg:text-5xl">
              Every type of waste has{" "}
              <span className="text-[#556349]">
                a better destination.
              </span>
            </h2>

            <p className="mt-5 max-w-[570px] text-sm leading-7 text-[#43483E] sm:text-base">
              From everyday household waste to special materials,
              discover what EcoCycle collects and how responsible
              recycling can make a difference.
            </p>
          </div>

          {/* Explore All Link */}
          <Link
            href="/waste-categories"
            className="group inline-flex w-fit shrink-0 items-center gap-2 border-b border-[#284615] pb-2 text-sm font-semibold text-[#284615] transition-colors hover:text-[#556349]"
          >
            Explore all categories
            <ArrowUpRight
              size={18}
              className="transition-transform duration-200 group-hover:-translate-y-1 group-hover:translate-x-1"
            />
          </Link>
        </motion.div>

        {/* Filter Buttons */}
        <div className="mb-8 flex flex-wrap items-center gap-2.5">
          {filters.map((filter) => {
            const isActive = activeFilter === filter;

            return (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`rounded-full border px-4 py-2.5 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                  isActive
                    ? "border-[#284615] bg-[#284615] text-white shadow-sm"
                    : "border-[#C3C8BA] bg-white/70 text-[#43483E] hover:border-[#556349] hover:bg-[#F5F4EF]"
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>

        {/* Category Cards */}
        <motion.div
          layout
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {filteredCategories.map((category, index) => {
              const Icon = category.icon;

              return (
                <motion.article
                  layout
                  key={category.id}
                  initial={{ opacity: 0, y: 25 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{
                    duration: 0.35,
                    delay: index * 0.045,
                    layout: { duration: 0.3 },
                  }}
                  whileHover={{ y: -6 }}
                  className="group relative overflow-hidden rounded-2xl border border-[#C3C8BA]/70 bg-white p-5 shadow-[0_4px_20px_rgba(27,28,25,0.035)] transition-shadow duration-300 hover:shadow-[0_16px_35px_rgba(27,28,25,0.09)] sm:p-6"
                >
                  {/* Top Row */}
                  <div className="mb-6 flex items-start justify-between">
                    <div
                      className={`relative flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-2xl ${category.visual}`}
                    >
                      <div
                        className={`absolute -right-5 -top-5 h-16 w-16 rounded-full ${category.decoration}`}
                      />

                      <Icon
                        size={35}
                        strokeWidth={1.5}
                        className={`relative z-10 ${category.iconColor} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-5deg]`}
                      />
                    </div>

                    <span className="font-mono text-xs font-medium text-[#74796D]">
                      {category.number}
                    </span>
                  </div>

                  {/* Card Content */}
                  <div>
                    <h3 className="font-heading text-xl font-bold text-[#1B1C19] transition-colors group-hover:text-[#284615]">
                      {category.name}
                    </h3>

                    <p className="mt-3 min-h-[72px] text-sm leading-6 text-[#43483E]">
                      {category.description}
                    </p>
                  </div>

                  {/* Accepted Examples */}
                  <div className="mt-5 border-t border-[#E9E8E3] pt-4">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#74796D]">
                      Common examples
                    </p>

                    <p className="text-xs leading-5 text-[#556349]">
                      {category.examples}
                    </p>
                  </div>

                  {/* Card Link */}
                  <Link
                    href={`/waste-categories#${category.id}`}
                    aria-label={`Learn more about ${category.name}`}
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#284615]"
                  >
                    Learn more
                    <ArrowRight
                      size={16}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </Link>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl bg-[#284615] p-6 sm:flex-row sm:items-center sm:p-8 lg:mt-14 lg:p-10"
        >
          <div className="max-w-[540px]">
            <p className="font-heading text-xl font-bold text-white sm:text-2xl">
              Not sure where your waste belongs?
            </p>
            <p className="mt-2 text-sm leading-6 text-white/75">
              Let our Recycling AI assistant help you understand
              how to sort and dispose of your waste.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("open-recycling-ai")
              )
            }
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#FAF9F4] px-5 py-3 text-sm font-semibold text-[#284615] transition-all duration-200 hover:-translate-y-0.5 hover:bg-white"
          >
            Ask Recycling AI
            <ArrowUpRight size={17} />
          </button>
        </motion.div>
      </div>
    </section>
  );
}
