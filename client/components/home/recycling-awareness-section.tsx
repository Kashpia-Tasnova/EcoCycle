
"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  Leaf,
  Recycle,
  Droplets,
  Sprout,
  Check,
} from "lucide-react";

const tips = [
  {
    number: "01",
    title: "Separate before disposal",
    description:
      "Keep paper, plastic, glass, metal, and organic waste separated to make recycling easier.",
    icon: Check,
  },
  {
    number: "02",
    title: "Keep recyclables clean",
    description:
      "Rinse containers and remove leftover food or liquid before putting recyclable materials aside.",
    icon: Droplets,
  },
  {
    number: "03",
    title: "Give materials another life",
    description:
      "Choose responsible collection and recycling so useful materials can become new resources.",
    icon: Sprout,
  },
];

const listVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: 20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut" as const,
    },
  },
};

export default function RecyclingAwarenessSection() {
  return (
    <section className="relative overflow-hidden bg-[#E9EDE2] py-12 sm:py-16 lg:py-20">
      <div className="container-main">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Left Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="relative mx-auto w-full max-w-[420px] lg:max-w-[400px]"
          >
            <div className="relative flex aspect-square max-h-[400px] items-center justify-center overflow-hidden rounded-[48%_48%_12%_12%] bg-[#DDE5D5]">
              {/* Decorative Circles */}
              <div className="absolute h-[78%] w-[78%] rounded-full border border-[#284615]/15" />
              <div className="absolute h-[62%] w-[62%] rounded-full border border-[#284615]/20" />
              <div className="absolute h-[46%] w-[46%] rounded-full bg-[#D9E8C8]" />

              {/* Main Recycling Illustration */}
              <motion.div
                animate={{ y: [0, -7, 0] }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="relative z-10 flex h-28 w-28 items-center justify-center rounded-full bg-[#284615] text-[#D9E8C8] shadow-xl sm:h-36 sm:w-36"
              >
                <Recycle size={68} strokeWidth={1.2} />
              </motion.div>

              {/* Floating Leaf */}
              <motion.div
                animate={{
                  y: [0, -12, 0],
                  rotate: [-18, -10, -18],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute left-[13%] top-[22%] flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#556349] shadow-lg sm:h-16 sm:w-16"
              >
                <Leaf size={28} strokeWidth={1.5} />
              </motion.div>

              {/* Floating Plant */}
              <motion.div
                animate={{
                  y: [0, 12, 0],
                  rotate: [14, 22, 14],
                }}
                transition={{
                  duration: 4.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute bottom-[20%] right-[12%] flex h-14 w-14 items-center justify-center rounded-2xl bg-[#B45309] text-white shadow-lg sm:h-16 sm:w-16"
              >
                <Sprout size={28} strokeWidth={1.5} />
              </motion.div>

              {/* Decorative Dots */}
              <motion.div
                animate={{ scale: [1, 1.3, 1] }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute right-[12%] top-[17%] h-4 w-4 rounded-full bg-[#B45309]"
              />

              <motion.div
                animate={{ scale: [1, 1.25, 1] }}
                transition={{
                  duration: 3.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute bottom-[18%] left-[18%] h-3 w-3 rounded-full bg-[#556349]"
              />
            </div>

            {/* Bottom Caption */}
            <div className="absolute -bottom-3 left-1/2 w-[85%] -translate-x-1/2 rounded-xl border border-[#C3C8BA]/70 bg-white px-4 py-3 text-center shadow-[0_10px_30px_rgba(27,28,25,0.07)]">
              <p className="font-heading text-sm font-bold text-[#284615] sm:text-base">
                Waste less. Reuse more.
              </p>

              <p className="mt-1 text-xs text-[#43483E]">
                Every responsible choice makes a difference.
              </p>
            </div>
          </motion.div>

          {/* Right Content */}
          <div className="pt-5 lg:pt-0">
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6 }}
            >
              {/* Eyebrow */}
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#C3C8BA] bg-white/70 px-3.5 py-2">
                <Leaf size={15} className="text-[#556349]" />

                <span className="text-[11px] font-bold tracking-[0.13em] text-[#556349]">
                  RECYCLE WITH PURPOSE
                </span>
              </div>

              {/* Heading */}
              <h2 className="font-heading text-3xl font-bold leading-[1.15] tracking-tight text-[#1B1C19] sm:text-4xl lg:text-[44px]">
                A cleaner planet
                <br />
                starts with{" "}
                <span className="text-[#556349]">
                  small choices.
                </span>
              </h2>

              {/* Description */}
              <p className="mt-5 max-w-[520px] text-sm leading-7 text-[#43483E] sm:text-base">
                Recycling is more than throwing things into the right bin.
                It is about making thoughtful decisions that reduce waste,
                conserve resources, and support a healthier environment.
              </p>
            </motion.div>

            {/* Recycling Tips */}
            <motion.div
              variants={listVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              className="mt-7"
            >
              {tips.map((tip, index) => {
                const Icon = tip.icon;

                return (
                  <motion.div
                    key={tip.number}
                    variants={itemVariants}
                    className={`flex gap-4 py-4 ${
                      index !== tips.length - 1
                        ? "border-b border-[#C3C8BA]/70"
                        : ""
                    }`}
                  >
                    <span className="pt-1 font-mono text-xs font-semibold text-[#8A8E83]">
                      {tip.number}
                    </span>

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/80 text-[#284615]">
                      <Icon size={19} strokeWidth={1.8} />
                    </div>

                    <div>
                      <h3 className="font-heading text-base font-bold text-[#1B1C19]">
                        {tip.title}
                      </h3>

                      <p className="mt-1.5 text-sm leading-6 text-[#43483E]">
                        {tip.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* CTA */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="mt-6"
            >
              <Link
                href="/waste-categories"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#284615] px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3F5E2A]"
              >
                Explore Waste Categories
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
