
"use client";

import { motion } from "motion/react";
import {
  ClipboardList,
  UserCheck,
  Truck,
  CreditCard,
  Recycle,
} from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Request a pickup",
    description:
      "Choose your waste categories, enter estimated weights, and select your preferred pickup date.",
    icon: ClipboardList,
  },
  {
    number: "02",
    title: "Get approval",
    description:
      "Our Admin reviews your request and assigns an available Operator for your collection.",
    icon: UserCheck,
  },
  {
    number: "03",
    title: "Waste collection",
    description:
      "Your Operator confirms the pickup schedule, collects your waste, and records its actual weight.",
    icon: Truck,
  },
  {
    number: "04",
    title: "Make payment",
    description:
      "Your final bill is calculated using the actual collected weight and the agreed category prices.",
    icon: CreditCard,
  },
  {
    number: "05",
    title: "Recycle responsibly",
    description:
      "Your waste is sorted and processed. Track the recycling results through your EcoCycle account.",
    icon: Recycle,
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

const stepVariants = {
  hidden: {
    opacity: 0,
    y: 25,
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
    <section className="relative overflow-hidden bg-[#284615] py-16 sm:py-20 lg:py-24">
      {/* Background Decoration */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full border border-white/10" />

      <div className="container-main relative z-10">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="mx-auto mb-16 max-w-[700px] text-center sm:mb-20"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2">
            <Recycle size={15} className="text-[#D9E8C8]" />
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#D9E8C8]">
              SIMPLE · TRANSPARENT · RESPONSIBLE
            </span>
          </div>

          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-[46px]">
            From your doorstep
            <br className="hidden sm:block" />
            to a{" "}
            <span className="text-[#D9E8C8]">
              greener future.
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-[570px] text-sm leading-7 text-white/75 sm:text-base">
            Responsible waste management doesn't have to be complicated.
            Follow five simple steps and let EcoCycle take care of the rest.
          </p>
        </motion.div>

        {/* Process Timeline */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          className="relative"
        >
          {/* Desktop Connecting Line */}
          <div className="absolute left-[10%] right-[10%] top-[30px] hidden h-px bg-white/25 md:block" />

          {/* Mobile Connecting Line */}
          <div className="absolute bottom-10 left-[25px] top-8 w-px bg-white/25 md:hidden" />

          <div className="grid grid-cols-1 gap-9 md:grid-cols-5 md:gap-5">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <motion.div
                  key={step.number}
                  variants={stepVariants}
                  className="relative flex gap-5 md:flex-col md:items-center md:gap-0 md:text-center"
                >
                  {/* Timeline Icon */}
                  <div className="relative z-10 flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#3F5E2A] text-[#D9E8C8] shadow-[0_0_0_8px_#284615] transition-all duration-300 hover:border-[#D9E8C8] hover:bg-[#D9E8C8] hover:text-[#284615] md:mb-8">
                    <Icon size={22} strokeWidth={1.8} />
                  </div>

                  {/* Step Content */}
                  <div className="flex-1 pb-2 md:pb-0">
                    <span className="font-mono text-xs font-semibold tracking-wider text-[#D9E8C8]">
                      STEP {step.number}
                    </span>

                    <h3 className="mt-2 font-heading text-lg font-bold text-white sm:text-xl">
                      {step.title}
                    </h3>

                    <p className="mt-3 max-w-[230px] text-sm leading-6 text-white/70 md:mx-auto">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Bottom Message */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mt-16 border-t border-white/20 pt-7 text-center sm:mt-20"
        >
          <p className="font-heading text-base font-semibold text-white sm:text-lg">
            Small actions today. A cleaner tomorrow.
          </p>
          <p className="mt-2 text-sm text-white/65">
            Start your responsible recycling journey with EcoCycle.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
