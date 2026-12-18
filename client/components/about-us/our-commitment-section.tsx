
"use client";

import { motion } from "motion/react";
import {
  Leaf,
  Recycle,
  Truck,
  Scale,
  Factory,
  CheckCircle2,
} from "lucide-react";

const commitments = [
  "Making waste collection more organized and accessible.",
  "Keeping weighing and pricing transparent.",
  "Encouraging responsible recycling and material recovery.",
];

const processSteps = [
  {
    number: "01",
    title: "Collection",
    description: "Convenient and organized pickup",
    icon: Truck,
    background: "bg-[#D9E8C8]",
    iconColor: "text-[#284615]",
  },
  {
    number: "02",
    title: "Verification",
    description: "Accurate weighing and clear pricing",
    icon: Scale,
    background: "bg-[#F2DFC5]",
    iconColor: "text-[#8E3E00]",
  },
  {
    number: "03",
    title: "Recovery",
    description: "Responsible recycling and processing",
    icon: Factory,
    background: "bg-[#DDE5D5]",
    iconColor: "text-[#284615]",
  },
];

export default function OurCommitmentSection() {
  return (
    <section className="relative overflow-hidden bg-[#284615] py-12 sm:py-14 lg:py-16">
      {/* Background Decorations */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#3F5E2A]/50 blur-3xl" />

      <div className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-[#556349]/40 blur-3xl" />

      <div className="container-main relative z-10">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 xl:gap-20">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -22 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="max-w-[590px]"
          >
            {/* Eyebrow */}
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5">
              <Leaf size={14} className="text-[#D9E8C8]" />

              <span className="text-[10px] font-bold tracking-[0.14em] text-[#D9E8C8]">
                OUR COMMITMENT
              </span>
            </div>

            {/* Heading */}
            <h2 className="font-heading text-3xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-[42px] xl:text-[46px]">
              A cleaner tomorrow
              <span className="block text-[#D9E8C8]">
                starts with what we do today.
              </span>
            </h2>

            {/* Description */}
            <p className="mt-4 max-w-[520px] text-[13px] leading-6 text-white/80 sm:text-sm sm:leading-7">
              Our commitment goes beyond collecting waste. We aim
              to make responsible waste management easier through
              dependable collection, transparent processes, and
              meaningful recycling practices.
            </p>

            {/* Commitment Points */}
            <div className="mt-6 space-y-3.5">
              {commitments.map((item, index) => (
                <motion.div
                  key={item}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.4,
                    delay: index * 0.1,
                  }}
                  className="flex items-start gap-3"
                >
                  <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D9E8C8] text-[#284615]">
                    <CheckCircle2 size={14} />
                  </div>

                  <p className="text-[13px] leading-6 text-white/85 sm:text-sm">
                    {item}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right Side: Three-Stage Process */}
          <motion.div
            initial={{ opacity: 0, x: 22 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="relative mx-auto w-full max-w-[490px]"
          >
            {/* Illustration Heading */}
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold tracking-[0.15em] text-[#D9E8C8]">
                  HOW WE MAKE A DIFFERENCE
                </p>

                <h3 className="mt-1 font-heading text-lg font-bold text-white sm:text-xl">
                  From pickup to recovery
                </h3>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#D9E8C8]">
                <Recycle size={21} />
              </div>
            </div>

            {/* Process Cards */}
            <div className="space-y-3">
              {processSteps.map((step, index) => {
                const Icon = step.icon;

                return (
                  <motion.div
                    key={step.number}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.45,
                      delay: index * 0.12,
                    }}
                    whileHover={{ y: -2 }}
                    className="relative flex min-h-[88px] items-center gap-4 overflow-hidden rounded-xl border border-[#C3C8BA]/70 bg-white p-4 shadow-[0_5px_18px_rgba(27,28,25,0.08)] sm:min-h-[96px] sm:gap-5 sm:p-5"
                  >
                    {/* Step Icon */}
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${step.background} ${step.iconColor} sm:h-14 sm:w-14`}
                    >
                      <Icon size={25} strokeWidth={1.6} />
                    </div>

                    {/* Step Text */}
                    <div className="relative z-10 min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold text-[#8A8E83]">
                          {step.number}
                        </span>

                        <div className="h-px w-6 bg-[#C3C8BA]" />
                      </div>

                      <h4 className="font-heading text-base font-bold text-[#1B1C19] sm:text-lg">
                        {step.title}
                      </h4>

                      <p className="mt-0.5 text-xs leading-5 text-[#556349] sm:text-[13px]">
                        {step.description}
                      </p>
                    </div>

                    {/* Decorative Number */}
                    <span className="font-heading text-3xl font-bold text-[#EFEEE9] sm:text-4xl">
                      {step.number}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {/* Bottom Detail */}
            <div className="mt-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/25" />

              <span className="text-[9px] font-bold tracking-[0.13em] text-[#D9E8C8]">
                RESPONSIBLE AT EVERY STEP
              </span>

              <div className="h-px flex-1 bg-white/25" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
