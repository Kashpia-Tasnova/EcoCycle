
"use client";

import { motion } from "motion/react";
import {
  ShieldCheck,
  ClipboardCheck,
  UsersRound,
  Sprout,
} from "lucide-react";

const coreValues = [
  {
    number: "01",
    title: "Responsibility",
    description:
      "We take responsibility for every step of the waste management process, encouraging thoughtful collection, proper handling, and responsible disposal.",
    icon: ShieldCheck,
    theme: "bg-[#E9EDE2]",
    iconColor: "text-[#284615]",
    decoration: "bg-[#D9E8C8]",
  },
  {
    number: "02",
    title: "Transparency",
    description:
      "We believe trust starts with clarity. From pickup scheduling to verified weighing and pricing, every stage should be easy to understand.",
    icon: ClipboardCheck,
    theme: "bg-[#F2DFC5]",
    iconColor: "text-[#8E3E00]",
    decoration: "bg-[#E8CEAA]",
  },
  {
    number: "03",
    title: "Community",
    description:
      "We bring households, businesses, and collection Operators together to create cleaner surroundings through shared responsibility.",
    icon: UsersRound,
    theme: "bg-[#EFEEE9]",
    iconColor: "text-[#556349]",
    decoration: "bg-[#E0E4D6]",
  },
  {
    number: "04",
    title: "Sustainability",
    description:
      "We encourage responsible recycling and material recovery to reduce unnecessary waste and make better use of valuable resources.",
    icon: Sprout,
    theme: "bg-[#DDE5D5]",
    iconColor: "text-[#284615]",
    decoration: "bg-[#C9D8BE]",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 20,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut" as const,
    },
  },
};

export default function CoreValuesSection() {
  return (
    <section className="relative overflow-hidden bg-[#FAF9F4] py-12 sm:py-14 lg:py-16">
      <div className="container-main relative z-10">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55 }}
          className="mb-8 max-w-[620px] sm:mb-9 lg:mb-10"
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#C3C8BA] bg-white px-3 py-1.5">
            <Sprout size={14} className="text-[#556349]" />

            <span className="text-[10px] font-bold tracking-[0.14em] text-[#556349]">
              OUR CORE VALUES
            </span>
          </div>

          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-[#1B1C19] sm:text-4xl lg:text-[44px]">
            The principles behind
            <span className="block text-[#556349]">
              everything we do.
            </span>
          </h2>

          <p className="mt-3 max-w-[500px] text-[13px] leading-6 text-[#43483E] sm:text-sm">
            These principles guide how we serve our community,
            manage resources, and build a more responsible
            waste management experience.
          </p>
        </motion.div>

        {/* Core Values Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:gap-5"
        >
          {coreValues.map((value) => {
            const Icon = value.icon;

            return (
              <motion.article
                key={value.number}
                variants={cardVariants}
                whileHover={{ y: -3 }}
                className={`group relative flex min-h-[190px] flex-col overflow-hidden rounded-xl border border-[#C3C8BA]/60 ${value.theme} p-4 transition-shadow duration-300 hover:shadow-[0_10px_24px_rgba(27,28,25,0.07)] sm:min-h-[195px] sm:p-5 lg:min-h-[205px] lg:p-6`}
              >
                {/* Decorative Circle */}
                <div
                  className={`pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full ${value.decoration} opacity-70 transition-transform duration-500 group-hover:scale-125`}
                />

                {/* Card Header */}
                <div className="relative z-10 flex items-start justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg bg-white/75 ${value.iconColor} shadow-sm transition-transform duration-300 group-hover:scale-105 sm:h-11 sm:w-11`}
                  >
                    <Icon size={22} strokeWidth={1.7} />
                  </div>

                  <span className="font-mono text-[11px] font-semibold tracking-wider text-[#74796D]">
                    {value.number}
                  </span>
                </div>

                {/* Card Content */}
                <div className="relative z-10 mt-4 flex-1 sm:mt-5">
                  <h3 className="font-heading text-lg font-bold text-[#1B1C19] sm:text-xl">
                    {value.title}
                  </h3>

                  <p className="mt-1.5 max-w-[460px] text-xs leading-5 text-[#43483E] sm:text-[13px] sm:leading-6">
                    {value.description}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
