
"use client";

import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Leaf,
  Recycle,
  Truck,
} from "lucide-react";

const storyPoints = [
  {
    number: "01",
    title: "The challenge",
    description:
      "Waste collection can be difficult to coordinate. Unclear pricing, inconsistent pickup arrangements, and limited visibility make responsible disposal harder.",
    icon: AlertCircle,
  },
  {
    number: "02",
    title: "A smarter approach",
    description:
      "EcoCycle brings customers, collection Operators, and waste management together through one organized platform.",
    icon: Truck,
  },
  {
    number: "03",
    title: "A better outcome",
    description:
      "With verified weighing, transparent pricing, and recycling records, collected materials can be directed toward more responsible processing.",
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

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 24,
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

export default function OurStorySection() {
  return (
    <section className="relative overflow-hidden bg-[#FAF9F4] py-16 sm:py-20 lg:py-24">
      {/* Background Decoration */}
      <div className="pointer-events-none absolute -right-32 top-20 h-80 w-80 rounded-full bg-[#E9EDE2]/70 blur-3xl" />

      <div className="container-main relative z-10">
        <div className="grid items-start gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          {/* Left: Story Introduction */}
          <motion.div
            initial={{ opacity: 0, x: -25 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="lg:sticky lg:top-28"
          >
            {/* Eyebrow */}
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C3C8BA] bg-white px-3.5 py-2">
              <Leaf size={14} className="text-[#556349]" />

              <span className="text-[10px] font-bold tracking-[0.14em] text-[#556349]">
                OUR STORY
              </span>
            </div>

            {/* Heading */}
            <h2 className="font-heading text-3xl font-bold leading-[1.15] tracking-tight text-[#1B1C19] sm:text-4xl lg:text-[48px]">
              A better way to
              <br />
              manage waste.
              <span className="mt-2 block text-[#556349]">
                A better future to build.
              </span>
            </h2>

            {/* Description */}
            <p className="mt-6 max-w-[510px] text-sm leading-7 text-[#43483E] sm:text-base">
              We believe waste management should be more than simply
              collecting and disposing of unwanted materials. It should
              be a clear, organized process that makes responsible
              choices easier for everyone.
            </p>

            <p className="mt-4 max-w-[510px] text-sm leading-7 text-[#43483E] sm:text-base">
              That belief is what drives EcoCycle. We bring collection
              requests, verified weighing, transparent payments, and
              recycling information into one connected experience.
            </p>

            {/* Bottom Statement */}
            <div className="mt-9 border-l-[3px] border-[#556349] pl-5">
              <p className="font-heading text-lg font-semibold leading-relaxed text-[#284615] sm:text-xl">
                Better systems create better habits. Better habits
                create a cleaner tomorrow.
              </p>
            </div>

            {/* Small Decorative Detail */}
            <div className="mt-10 hidden items-center gap-3 lg:flex">
              <div className="h-px w-12 bg-[#C3C8BA]" />
              <span className="font-mono text-[10px] tracking-[0.15em] text-[#74796D]">
                SMARTER WASTE. GREENER FUTURE.
              </span>
            </div>
          </motion.div>

          {/* Right: Our Journey */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="relative"
          >
            {/* Journey Heading */}
            <div className="mb-8 flex items-end justify-between border-b border-[#C3C8BA] pb-5">
              <div>
                <p className="text-[10px] font-bold tracking-[0.14em] text-[#74796D]">
                  THE IDEA BEHIND ECOCYCLE
                </p>

                <h3 className="mt-2 font-heading text-xl font-bold text-[#1B1C19] sm:text-2xl">
                  From challenge to change
                </h3>
              </div>

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E9EDE2] text-[#284615]">
                <Leaf size={21} />
              </div>
            </div>

            {/* Journey Timeline */}
            <div className="relative">
              {/* Connecting Line */}
              <div className="absolute bottom-12 left-[23px] top-8 w-px bg-[#C3C8BA]" />

              <div className="space-y-5">
                {storyPoints.map((point, index) => {
                  const Icon = point.icon;

                  return (
                    <motion.article
                      key={point.number}
                      variants={itemVariants}
                      className="group relative grid grid-cols-[48px_1fr] gap-4 sm:grid-cols-[52px_1fr] sm:gap-5"
                    >
                      {/* Icon */}
                      <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-[#C3C8BA] bg-[#FAF9F4] text-[#556349] transition-all duration-300 group-hover:border-[#284615] group-hover:bg-[#284615] group-hover:text-white sm:h-[52px] sm:w-[52px]">
                        <Icon size={21} strokeWidth={1.7} />
                      </div>

                      {/* Content */}
                      <div className="border-b border-[#C3C8BA]/70 pb-6 pt-1 transition-colors duration-300 group-hover:border-[#556349] sm:pb-7">
                        <div className="mb-2 flex items-center gap-3">
                          <span className="font-mono text-[10px] font-semibold tracking-wider text-[#8A8E83]">
                            {point.number}
                          </span>

                          <div className="h-px w-7 bg-[#C3C8BA]" />
                        </div>

                        <h4 className="font-heading text-lg font-bold text-[#1B1C19] transition-colors duration-300 group-hover:text-[#284615] sm:text-xl">
                          {point.title}
                        </h4>

                        <p className="mt-2 max-w-[460px] text-sm leading-6 text-[#43483E]">
                          {point.description}
                        </p>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </div>

      
          </motion.div>
        </div>
      </div>
    </section>
  );
}
