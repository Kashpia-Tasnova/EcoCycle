
"use client";

import { motion } from "motion/react";
import {
  Recycle,
  Sprout,
  Leaf,
  Globe2,
  Package,
  FileText,
  Wine,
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

const materials = [
  {
    name: "Plastic",
    label: "REUSABLE MATERIAL",
    icon: Package,
    position: "top-5 left-0 sm:left-1",
  },
  {
    name: "Paper",
    label: "RECOVERED RESOURCE",
    icon: FileText,
    position: "top-[32%] right-[-32px] sm:right-[-44px]",
  },
  {
    name: "Glass",
    label: "READY FOR RECYCLING",
    icon: Wine,
    position: "bottom-[52px] left-[-8px] sm:bottom-[60px] sm:left-[-16px]",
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
    <section className="relative overflow-hidden bg-[#E9EDE2] py-16 text-[#1B1C19] sm:py-20 lg:py-24">
      {/* Background Decorations */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-[#C3C8BA]/50" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-[#C3C8BA]/50" />

      <div className="container-main relative z-10">
        {/* Section Heading */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          variants={itemVariants}
          viewport={{ once: true, amount: 0.2 }}
          className="mb-12 max-w-[760px] lg:mb-16"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C3C8BA] bg-white/70 px-3.5 py-2">
            <Leaf size={15} className="text-[#284615]" />

            <span className="text-[11px] font-bold tracking-[0.14em] text-[#284615]">
              OUR ENVIRONMENTAL IMPACT
            </span>
          </div>

          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-[50px]">
            Small actions.
            <br />
            <span className="text-[#556349]">
              A greener tomorrow.
            </span>
          </h2>

          <p className="mt-5 max-w-[600px] text-sm leading-7 text-[#43483E] sm:text-base">
            Every responsible collection is an opportunity to reduce
            waste, recover valuable materials, and create healthier
            communities. Together, we can make a difference.
          </p>
        </motion.div>

        {/* Main Content */}
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          {/* Animated Recycling Ecosystem */}
          <motion.div
            initial={{ opacity: 0, x: -25 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="relative mx-auto flex min-h-[410px] w-full max-w-[460px] items-center justify-center sm:min-h-[460px]"
          >
            {/* Rounded Background Shape */}
            <div className="absolute left-[10%] top-[10%] h-[80%] w-[80%] rounded-[48%] bg-[#DCE6D2]" />

            {/* Rounded Dashed Border */}
            <div className="absolute left-[17%] top-[17%] h-[66%] w-[66%] rounded-full border border-dashed border-[#556349]/30" />

            {/* Central Plant Illustration */}
            <motion.div
              animate={{ y: [0, -9, 0] }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="relative z-10 flex h-36 w-36 items-center justify-center rounded-full border-[5px] border-[#556349]/30 bg-[#284615] text-[#D9E8C8] shadow-[0_20px_45px_rgba(40,70,21,0.2)] sm:h-44 sm:w-44"
            >
              <Sprout
                size={90}
                strokeWidth={1.2}
                className="h-[58%] w-[58%]"
              />
            </motion.div>

            {/* Floating Material Panels */}
            {materials.map((material, index) => {
              const Icon = material.icon;

              return (
                <motion.div
                  key={material.name}
                  animate={{
                    y: index % 2 === 0 ? [0, -10, 0] : [0, 10, 0],
                    rotate: index % 2 === 0 ? [0, 2, 0] : [0, -2, 0],
                  }}
                  transition={{
                    duration: 3.5 + index * 0.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: index * 0.25,
                  }}
                  className={`absolute ${material.position} z-20 flex w-[165px] items-center gap-3 rounded-xl border border-[#C3C8BA]/70 bg-white p-3 shadow-[0_12px_30px_rgba(27,28,25,0.09)] sm:w-[185px] sm:p-4`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E9EDE2] text-[#284615] sm:h-11 sm:w-11">
                    <Icon size={21} strokeWidth={1.7} />
                  </div>

                  <div className="min-w-0">
                    <p className="font-heading text-sm font-bold text-[#1B1C19]">
                      {material.name}
                    </p>

                    <p className="mt-1 text-[8px] font-semibold tracking-wider text-[#556349] sm:text-[9px]">
                      {material.label}
                    </p>
                  </div>
                </motion.div>
              );
            })}

            {/* Decorative Moving Leaves */}
            <motion.div
              animate={{
                rotate: [0, 15, 0],
                y: [0, -5, 0],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute right-[12%] top-[10%] text-[#556349]"
            >
              <Leaf size={29} />
            </motion.div>

            <motion.div
              animate={{
                rotate: [0, -15, 0],
                y: [0, 6, 0],
              }}
              transition={{
                duration: 4.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute bottom-[11%] right-[17%] text-[#B45309]"
            >
              <Leaf size={24} />
            </motion.div>

            {/* Small Decorative Dots */}
            <div className="absolute left-[17%] top-[42%] h-3 w-3 rounded-full bg-[#B45309]" />
            <div className="absolute bottom-[20%] right-[8%] h-2.5 w-2.5 rounded-full bg-[#556349]" />

            {/* Bottom Label */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#C3C8BA] bg-white/80 px-4 py-2">
              <span className="text-[10px] font-bold tracking-wider text-[#284615] sm:text-xs">
                WASTE INTO VALUE
              </span>
            </div>
          </motion.div>

          {/* Environmental Impact Points */}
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
                      ? "border-b border-[#C3C8BA]"
                      : ""
                  }`}
                >
                  {/* Number and Icon */}
                  <div className="flex shrink-0 flex-col items-center gap-3">
                    <span className="font-mono text-xs text-[#556349]">
                      {point.number}
                    </span>

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#284615] transition-all duration-300 group-hover:bg-[#284615] group-hover:text-white sm:h-12 sm:w-12">
                      <Icon size={22} strokeWidth={1.7} />
                    </div>
                  </div>

                  {/* Text */}
                  <div className="flex-1">
                    <h3 className="font-heading text-lg font-bold text-[#1B1C19] sm:text-xl">
                      {point.title}
                    </h3>

                    <p className="mt-2 max-w-[460px] text-sm leading-7 text-[#43483E]">
                      {point.description}
                    </p>
                  </div>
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
          className="mt-12 flex flex-col gap-3 border-t border-[#C3C8BA] pt-7 sm:mt-16 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="font-heading text-lg font-semibold text-[#284615] sm:text-xl">
            Better waste habits begin with us.
          </p>

          <span className="text-xs font-medium tracking-wider text-[#556349]">
            COLLECT RESPONSIBLY · RECYCLE CONSCIOUSLY
          </span>
        </motion.div>
      </div>
    </section>
  );
}
