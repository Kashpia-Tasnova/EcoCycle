
"use client";

import { motion } from "motion/react";
import {
  House,
  Building2,
  CheckCircle2,
  Leaf,
  Recycle,
} from "lucide-react";

const audiences = [
  {
    number: "01",
    title: "For Households",
    subtitle: "A cleaner home starts with responsible disposal.",
    description:
      "Make household waste management easier. Schedule convenient pickups for everyday recyclables, track your collections, and discover better ways to manage waste at home.",
    benefits: [
      "Convenient doorstep waste collection",
      "Transparent weight-based pricing",
      "Collection and recycling updates",
    ],
    icon: House,
    theme: "light",
  },
  {
    number: "02",
    title: "For Businesses",
    subtitle: "Make sustainability part of your operations.",
    description:
      "Manage business waste more responsibly with scheduled collections, transparent weighing, and clear recycling records that help your organization make better waste decisions.",
    benefits: [
      "Organized business waste collection",
      "Trackable collection records",
      "Responsible recycling practices",
    ],
    icon: Building2,
    theme: "dark",
  },
];

const sectionVariants = {
  hidden: { opacity: 0, y: 25 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      ease: "easeOut" as const,
    },
  },
};

export default function WhoWeServeSection() {
  return (
    <section className="relative overflow-hidden bg-[#FAF9F4] py-16 sm:py-20 lg:py-24">
      <div className="container-main">

        {/* Section Heading */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          variants={sectionVariants}
          viewport={{ once: true, amount: 0.2 }}
          className="mb-12 max-w-[720px] sm:mb-16"
        >
          <div className="mb-4 inline-flex items-center gap-2">
            <Leaf size={17} className="text-[#556349]" />
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#556349]">
              WHO WE SERVE
            </span>
          </div>

          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-[#1B1C19] sm:text-4xl lg:text-[46px]">
            Better waste management
            <br className="hidden sm:block" />
            for{" "}
            <span className="text-[#556349]">
              every space.
            </span>
          </h2>

          <p className="mt-5 max-w-[580px] text-sm leading-7 text-[#43483E] sm:text-base">
            From everyday household waste to business recycling needs,
            EcoCycle helps make responsible waste management simpler.
          </p>
        </motion.div>

        {/* Audience 01 - Households */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          variants={sectionVariants}
          viewport={{ once: true, amount: 0.15 }}
          className="relative grid overflow-hidden border-y border-[#C3C8BA]/70 py-9 sm:py-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-14 lg:py-14"
        >
          {/* Decorative Number and Icon */}
          <div className="relative flex min-h-[190px] items-center justify-center overflow-hidden bg-[#E9EDE2] sm:min-h-[230px] lg:min-h-[270px]">
            <span className="absolute -left-2 -top-10 font-heading text-[190px] font-bold leading-none text-[#284615]/[0.06] sm:text-[230px]">
              01
            </span>

            <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-[#284615] text-[#D9E8C8] shadow-lg sm:h-36 sm:w-36">
              <House size={58} strokeWidth={1.3} />
            </div>

            <div className="absolute right-[18%] top-[20%] text-[#556349]">
              <Leaf size={30} />
            </div>

            <div className="absolute bottom-[17%] left-[18%] h-4 w-4 rounded-full bg-[#B45309]" />
          </div>

          {/* Household Content */}
          <div className="pt-7 lg:pt-0">
            <span className="font-mono text-xs font-semibold tracking-wider text-[#8A8E83]">
              01 / HOUSEHOLD COLLECTION
            </span>

            <h3 className="mt-3 font-heading text-2xl font-bold text-[#1B1C19] sm:text-3xl">
              For Households
            </h3>

            <p className="mt-2 font-heading text-base font-semibold text-[#556349]">
              A cleaner home starts with responsible disposal.
            </p>

            <p className="mt-4 max-w-[540px] text-sm leading-7 text-[#43483E]">
              Make household waste management easier. Schedule
              convenient pickups for everyday recyclables, track
              your collections, and discover better ways to manage
              waste at home.
            </p>

            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {audiences[0].benefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2.5 text-sm text-[#43483E]"
                >
                  <CheckCircle2
                    size={17}
                    className="mt-0.5 shrink-0 text-[#556349]"
                  />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>

        {/* Audience 02 - Businesses */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          variants={sectionVariants}
          viewport={{ once: true, amount: 0.15 }}
          className="relative grid overflow-hidden border-b border-[#C3C8BA]/70 bg-[#F5F4EF] py-9 sm:py-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-14 lg:py-14"
        >
          {/* Business Content */}
          <div className="order-2 pt-7 lg:order-1 lg:pt-0">
            <span className="font-mono text-xs font-semibold tracking-wider text-[#8A8E83]">
              02 / BUSINESS COLLECTION
            </span>

            <h3 className="mt-3 font-heading text-2xl font-bold text-[#1B1C19] sm:text-3xl">
              For Businesses
            </h3>

            <p className="mt-2 font-heading text-base font-semibold text-[#556349]">
              Make sustainability part of your operations.
            </p>

            <p className="mt-4 max-w-[540px] text-sm leading-7 text-[#43483E]">
              Manage business waste more responsibly with scheduled
              collections, transparent weighing, and clear recycling
              records that help your organization make better waste
              decisions.
            </p>

            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {audiences[1].benefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2.5 text-sm text-[#43483E]"
                >
                  <CheckCircle2
                    size={17}
                    className="mt-0.5 shrink-0 text-[#556349]"
                  />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>

          {/* Decorative Number and Icon */}
          <div className="relative order-1 flex min-h-[190px] items-center justify-center overflow-hidden bg-[#E0EBD4] sm:min-h-[230px] lg:order-2 lg:min-h-[270px]">
            <span className="absolute -right-2 -top-10 font-heading text-[190px] font-bold leading-none text-[#284615]/[0.06] sm:text-[230px]">
              02
            </span>

            <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-[#556349] text-white shadow-lg sm:h-36 sm:w-36">
              <Building2 size={58} strokeWidth={1.3} />
            </div>

            <div className="absolute left-[18%] top-[20%] text-[#556349]">
              <Recycle size={30} />
            </div>

            <div className="absolute bottom-[17%] right-[18%] h-4 w-4 rounded-full bg-[#B45309]" />
          </div>
        </motion.div>

      </div>
    </section>
  );
}
