
"use client";

import { motion } from "motion/react";
import {
  Leaf,
  Recycle,
  Truck,
  Scale,
  Factory,
  Check,
} from "lucide-react";

import OurStorySection from "@/components/about-us/our-story-section";
import MissionVisionSection from "@/components/about-us/mission-vision-section";
import CoreValuesSection from "@/components/about-us/core-values-section";
import OurCommitmentSection from "@/components/about-us/our-commitment-section";

const sortingBins = [
  {
    name: "Collection",
    number: "01",
    label: "SMART PICKUP",
    icon: Truck,
    color: "bg-[#D9E8C8]",
    iconColor: "text-[#284615]",
    float: [0, -8, 0],
    duration: 3.8,
  },
  {
    name: "Weighing",
    number: "02",
    label: "VERIFIED WEIGHT",
    icon: Scale,
    color: "bg-[#F2DFC5]",
    iconColor: "text-[#8E3E00]",
    float: [0, 9, 0],
    duration: 4.2,
  },
  {
    name: "Recovery",
    number: "03",
    label: "MATERIAL RECOVERY",
    icon: Factory,
    color: "bg-[#DDE5D5]",
    iconColor: "text-[#556349]",
    float: [0, -7, 0],
    duration: 4.5,
  },
];

export default function AboutUsPage() {
  return (
    <main className="bg-[#FAF9F4]">
      {/* About Us Hero */}
      <section className="relative isolate flex min-h-[calc(100svh-76px)] items-center overflow-hidden bg-[#284615] py-7 sm:py-9 lg:py-5">
        {/* Background Decorations */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-[#3F5E2A]/40 blur-3xl" />

        <div className="container-main relative z-10 grid w-full items-center gap-7 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="max-w-[590px]"
          >
            {/* Label */}
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5">
              <Leaf size={14} className="text-[#D9E8C8]" />

              <span className="text-[10px] font-semibold tracking-[0.14em] text-[#D9E8C8]">
                GET TO KNOW ECOCYCLE
              </span>
            </div>

            {/* Heading */}
            <h1 className="font-heading text-[clamp(2.25rem,4.4vw,4rem)] font-bold leading-[1.08] tracking-tight text-white">
              Building a cleaner world,
              <span className="mt-1.5 block text-[#D9E8C8]">
                one collection at a time.
              </span>
            </h1>

            {/* Description */}
            <p className="mt-4 max-w-[500px] text-[13px] leading-6 text-white/85 sm:text-sm sm:leading-7 lg:text-[15px]">
              At EcoCycle, we believe responsible waste management
              should be simple, transparent, and accessible to everyone.
              We connect communities with smarter collection services
              and give valuable materials a chance at a new life.
            </p>
          </motion.div>

          {/* Right Side: Floating Sorting Station */}
          <motion.div
            initial={{ opacity: 0, x: 25, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.15, ease: "easeOut" }}
            className="relative mx-auto flex w-full max-w-[490px] items-center justify-center px-3 py-9 sm:px-6 lg:px-2"
          >
            {/* Illustration Background */}
            <div className="absolute inset-x-[8%] inset-y-[8%] rounded-[45%] bg-[#3F5E2A]/65" />

            <div className="absolute inset-x-[15%] inset-y-[14%] rounded-[45%] border border-dashed border-white/20" />

            {/* Top Label */}
            <div className="absolute left-1/2 top-0 z-20 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-[#1B3707] px-4 py-2">
              <Recycle size={15} className="text-[#D9E8C8]" />

              <span className="text-[10px] font-bold tracking-[0.13em] text-white">
                SORT · RECOVER · REUSE
              </span>
            </div>

            {/* Sorting Station */}
            <div className="relative z-10 w-full max-w-[390px] pt-8">
              {/* Three Floating Containers */}
              <div className="flex items-end justify-center gap-2.5 sm:gap-4">
                {sortingBins.map((bin, index) => {
                  const Icon = bin.icon;

                  return (
                    <motion.div
                      key={bin.number}
                      initial={{ opacity: 0, y: 25 }}
                      animate={{
                        opacity: 1,
                        y: bin.float,
                      }}
                      transition={{
                        opacity: {
                          duration: 0.6,
                          delay: 0.2 + index * 0.15,
                        },
                        y: {
                          duration: bin.duration,
                          repeat: Infinity,
                          ease: "easeInOut",
                          delay: index * 0.25,
                        },
                      }}
                      className={`relative flex w-[31%] flex-col items-center ${
                        index === 1 ? "mb-5" : ""
                      }`}
                    >
                      {/* Bin Lid */}
                      <div className="relative z-10 h-3 w-[108%] rounded-t-lg bg-[#1B2912] shadow-md" />

                      {/* Bin Body */}
                      <div
                        className={`relative flex h-[150px] w-full flex-col items-center justify-center rounded-b-xl ${bin.color} shadow-[0_12px_24px_rgba(0,0,0,0.18)] sm:h-[175px]`}
                      >
                        <span
                          className={`absolute left-2 top-3 font-mono text-[9px] font-bold ${bin.iconColor} opacity-70`}
                        >
                          {bin.number}
                        </span>

                        <Icon
                          size={index === 1 ? 43 : 38}
                          strokeWidth={1.5}
                          className={bin.iconColor}
                        />

                        <span
                          className={`mt-3 text-xs font-bold ${bin.iconColor}`}
                        >
                          {bin.name}
                        </span>

                        <span
                          className={`mt-1 text-[7px] font-semibold tracking-wider ${bin.iconColor} opacity-70`}
                        >
                          {bin.label}
                        </span>

                        <div
                          className={`mt-2 h-1 w-8 rounded-full ${
                            index === 1
                              ? "bg-[#8E3E00]/30"
                              : "bg-[#284615]/25"
                          }`}
                        />
                      </div>

                      {/* Small Front Detail */}
                      <div className="mt-1 h-1.5 w-[80%] rounded-full bg-black/20" />
                    </motion.div>
                  );
                })}
              </div>

              {/* Conveyor Base */}
              <div className="relative mx-auto mt-4 h-12 w-[94%] rounded-xl border border-white/20 bg-[#1B2912] shadow-[0_15px_25px_rgba(0,0,0,0.2)]">
                <div className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between">
                  {Array.from({ length: 7 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-5 w-1 rounded-full bg-[#8A9A78]/50"
                    />
                  ))}
                </div>
              </div>

              {/* Floating Check Label - Vertical Movement Only */}
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{
                  duration: 3.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute -bottom-5 -left-3 flex items-center gap-2 rounded-xl border border-[#C3C8BA]/70 bg-[#FAF9F4] px-3 py-2.5 shadow-xl sm:-left-6"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D9F2E1] text-[#1E6B3A]">
                  <Check size={15} />
                </div>

                <div>
                  <p className="text-[10px] font-bold text-[#284615]">
                    Sorted responsibly
                  </p>

                  <p className="text-[9px] text-[#556349]">
                    A better next chapter
                  </p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Our Story Section */}
      <OurStorySection />

      {/* Mission & Vision Section */}
      <MissionVisionSection />

      <CoreValuesSection />
      <OurCommitmentSection />

    </main>
  );
}
