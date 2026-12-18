
"use client";

import { motion } from "motion/react";
import {
  Recycle,
  Sprout,
  Leaf,
  Globe2,
  ArrowDownRight,
} from "lucide-react";

const impactPoints = [
  {
    number: "01",
    title: "Less waste to landfills",
    description:
      "Responsible collection helps divert recyclable materials away from unnecessary disposal.",
    icon: Recycle,
  },
  {
    number: "02",
    title: "More resources recovered",
    description:
      "Sorting and recycling give useful materials another chance to become valuable resources.",
    icon: Sprout,
  },
  {
    number: "03",
    title: "Cleaner communities",
    description:
      "Better waste habits support cleaner neighborhoods and a more sustainable environment.",
    icon: Globe2,
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 25,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut" as const,
    },
  },
};

export default function EnvironmentalImpactSection() {
  return (
    <section className="relative overflow-hidden bg-[#284615] py-16 text-white sm:py-20 lg:py-24">

      {/* Background Decorations */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/[0.08]" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/[0.08]" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-[#556349]/30 blur-3xl" />

      <div className="container-main relative z-10">

        {/* Section Heading */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          variants={itemVariants}
          viewport={{ once: true, amount: 0.2 }}
          className="mb-12 max-w-[760px] lg:mb-16"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2">
            <Leaf size={15} className="text-[#D9E8C8]" />
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#D9E8C8]">
              OUR ENVIRONMENTAL IMPACT
            </span>
          </div>

          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-[50px]">
            Small actions.
            <br />
            <span className="text-[#D9E8C8]">
              A greener tomorrow.
            </span>
          </h2>

          <p className="mt-5 max-w-[600px] text-sm leading-7 text-white/75 sm:text-base">
            Every responsible collection is an opportunity to reduce
            waste, recover valuable materials, and create healthier
            communities. Together, we can make a difference.
          </p>
        </motion.div>

        {/* Main Content */}
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">

          {/* Recycling Illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.75 }}
            className="relative mx-auto flex aspect-square w-full max-w-[420px] items-center justify-center"
          >
            {/* Outer Circle */}
            <div className="absolute inset-[5%] rounded-full border border-dashed border-white/25" />

            {/* Middle Circle */}
            <div className="absolute inset-[15%] rounded-full border border-white/15" />

            {/* Main Circle */}
            <div className="relative flex h-[55%] w-[55%] items-center justify-center rounded-full bg-[#F5F4EF] shadow-[0_20px_60px_rgba(0,0,0,0.2)]">
              <div className="flex h-[82%] w-[82%] items-center justify-center rounded-full bg-[#E0EBD4] text-[#284615]">
                <Recycle
                  size={100}
                  strokeWidth={1.3}
                  className="h-[55%] w-[55%]"
                />
              </div>
            </div>

            {/* Floating Icon 1 */}
            <motion.div
              animate={{ y: [0, -9, 0] }}
              transition={{
                duration: 3.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute left-[5%] top-[19%] flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5F4EF] text-[#284615] shadow-xl sm:h-[76px] sm:w-[76px]"
            >
              <Leaf size={30} />
            </motion.div>

            {/* Floating Icon 2 */}
            <motion.div
              animate={{ y: [0, 9, 0] }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute bottom-[15%] left-[8%] flex h-14 w-14 items-center justify-center rounded-2xl bg-[#B45309] text-white shadow-xl sm:h-[68px] sm:w-[68px]"
            >
              <Sprout size={28} />
            </motion.div>

            {/* Floating Icon 3 */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{
                duration: 3.8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute right-[5%] top-[28%] flex h-14 w-14 items-center justify-center rounded-2xl bg-[#556349] text-white shadow-xl sm:h-[68px] sm:w-[68px]"
            >
              <Globe2 size={27} />
            </motion.div>

            {/* Bottom Label */}
            <div className="absolute bottom-[2%] right-[5%] rounded-full border border-white/20 bg-white/10 px-4 py-2 backdrop-blur-sm">
              <span className="text-[10px] font-semibold tracking-wider text-[#D9E8C8] sm:text-xs">
                WASTE INTO VALUE
              </span>
            </div>
          </motion.div>

          {/* Impact Points */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="flex flex-col"
          >
            {impactPoints.map((point, index) => {
              const Icon = point.icon;

              return (
                <motion.div
                  key={point.number}
                  variants={itemVariants}
                  className={`group flex gap-5 py-6 sm:gap-7 sm:py-8 ${
                    index !== impactPoints.length - 1
                      ? "border-b border-white/15"
                      : ""
                  }`}
                >
                  {/* Number */}
                  <div className="flex shrink-0 flex-col items-center gap-3">
                    <span className="font-mono text-xs text-[#D9E8C8]/60">
                      {point.number}
                    </span>

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#D9E8C8] transition-all duration-300 group-hover:bg-[#D9E8C8] group-hover:text-[#284615] sm:h-12 sm:w-12">
                      <Icon size={22} strokeWidth={1.7} />
                    </div>
                  </div>

                  {/* Text */}
                  <div className="flex-1">
                    <h3 className="font-heading text-lg font-bold text-white sm:text-xl">
                      {point.title}
                    </h3>

                    <p className="mt-2 max-w-[460px] text-sm leading-7 text-white/70">
                      {point.description}
                    </p>
                  </div>

                  <ArrowDownRight
                    size={20}
                    className="mt-1 shrink-0 text-white/30 transition-transform duration-300 group-hover:translate-x-1 group-hover:translate-y-1 group-hover:text-[#D9E8C8]"
                  />
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        {/* Bottom Message */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mt-12 flex flex-col gap-3 border-t border-white/15 pt-7 sm:mt-16 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="font-heading text-lg font-semibold text-[#D9E8C8] sm:text-xl">
            Better waste habits begin with us.
          </p>

          <span className="text-xs font-medium tracking-wider text-white/55">
            COLLECT RESPONSIBLY · RECYCLE CONSCIOUSLY
          </span>
        </motion.div>

      </div>
    </section>
  );
}
