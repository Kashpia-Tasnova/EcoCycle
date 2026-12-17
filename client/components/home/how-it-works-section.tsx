
"use client";

import { motion } from "motion/react";
import {
  ClipboardList,
  ClipboardCheck,
  Truck,
  Recycle,
} from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Submit a Collection Request",
    description:
      "Choose the waste categories, enter estimated quantities, and provide your pickup address and preferred time.",
    icon: ClipboardList,
  },
  {
    number: "02",
    title: "Review & Approval",
    description:
      "Our Admin reviews your request, approves it, and assigns an Operator to handle your collection.",
    icon: ClipboardCheck,
  },
  {
    number: "03",
    title: "Pickup & Verified Weighing",
    description:
      "Your assigned Operator confirms the pickup schedule, collects your waste, and records the actual weight.",
    icon: Truck,
  },
  {
    number: "04",
    title: "Payment & Recycling",
    description:
      "Pay the final collection fee and follow the sorting process as recyclable materials are processed responsibly.",
    icon: Recycle,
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
    y: 30,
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

export default function HowItWorksSection() {
  return (
    <section className="relative overflow-hidden bg-[#FAF9F4] py-16 sm:py-20 lg:py-24">
      {/* Background Decoration */}
      <div className="pointer-events-none absolute -right-32 top-10 h-72 w-72 rounded-full bg-[#E9EDE2] opacity-60 blur-3xl" />

      <div className="container-main relative z-10">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mx-auto mb-10 max-w-[680px] text-center sm:mb-12"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#C3C8BA] bg-white px-3 py-1.5">
            <Recycle size={14} className="text-[#556349]" />

            <span className="text-[11px] font-bold tracking-[0.12em] text-[#556349]">
              SIMPLE & TRANSPARENT
            </span>
          </div>

          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-[#1B1C19] sm:text-4xl lg:text-[46px]">
            How EcoCycle{" "}
            <span className="text-[#556349]">
              works.
            </span>
          </h2>

          <p className="mx-auto mt-4 max-w-[570px] text-sm leading-7 text-[#43483E] sm:text-base">
            Getting your waste collected and recycled is simple.
            Follow four easy steps and stay informed throughout
            the entire process.
          </p>
        </motion.div>

        {/* Process Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <motion.article
                key={step.number}
                variants={cardVariants}
                whileHover={{ y: -4 }}
                className="group relative flex min-h-[245px] flex-col rounded-xl border border-[#C3C8BA]/70 bg-white p-5 transition-all duration-300 hover:border-[#556349]/50 hover:shadow-[0_12px_28px_rgba(27,28,25,0.07)] sm:min-h-[265px] sm:p-6"
              >
                {/* Step Number and Icon */}
                <div className="mb-6 flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E9EDE2] text-[#284615] transition-colors duration-300 group-hover:bg-[#284615] group-hover:text-white">
                    <Icon size={23} strokeWidth={1.8} />
                  </div>

                  <span className="font-mono text-sm font-semibold text-[#8A8E83]">
                    {step.number}
                  </span>
                </div>

                {/* Step Title */}
                <h3 className="font-heading text-base font-bold leading-snug text-[#1B1C19] sm:text-lg">
                  {step.title}
                </h3>

                {/* Step Description */}
                <p className="mt-3 flex-1 text-sm leading-6 text-[#43483E]">
                  {step.description}
                </p>

                {/* Bottom Accent */}
                <div className="mt-5 h-1 w-10 rounded-full bg-[#556349] transition-all duration-300 group-hover:w-16" />
              </motion.article>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
