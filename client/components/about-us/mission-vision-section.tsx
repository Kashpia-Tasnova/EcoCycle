
"use client";

import { motion } from "motion/react";
import { Target, Eye, Leaf } from "lucide-react";

const sections = [
  {
    label: "OUR MISSION",
    title: "Making responsible waste management easier for everyone.",
    description:
      "Our mission is to simplify waste collection through an organized and transparent platform. We connect customers with reliable collection services, provide verified weighing and clear pricing, and encourage responsible waste processing.",
    icon: Target,
    keywords: [
      "Accessible collection",
      "Transparent pricing",
      "Responsible recycling",
    ],
  },
  {
    label: "OUR VISION",
    title: "A future where every material has a better purpose.",
    description:
      "We envision cleaner communities where waste is managed thoughtfully, recyclable materials are given new opportunities, and individuals and businesses can contribute to a more sustainable environment.",
    icon: Eye,
    keywords: [
      "Cleaner communities",
      "Smarter systems",
      "Sustainable future",
    ],
  },
];

export default function MissionVisionSection() {
  return (
    <section className="relative overflow-hidden bg-[#284615] py-10 sm:py-11 md:py-12 lg:py-16">
      {/* Background Decorations */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full border border-white/[0.08]" />

      <div className="pointer-events-none absolute -bottom-40 -left-32 h-80 w-80 rounded-full border border-white/[0.08]" />

      <div className="pointer-events-none absolute right-1/4 top-1/3 h-64 w-64 rounded-full bg-[#3F5E2A]/40 blur-3xl" />

      <div className="container-main relative z-10">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="mb-7 max-w-[650px] sm:mb-8 md:mb-9 lg:mb-11"
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 sm:mb-4">
            <Leaf size={14} className="text-[#D9E8C8]" />

            <span className="text-[10px] font-bold tracking-[0.14em] text-[#D9E8C8]">
              WHAT DRIVES US
            </span>
          </div>

          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-[44px]">
            Guided by purpose.
            <span className="block text-[#D9E8C8]">
              Driven by possibility.
            </span>
          </h2>

          <p className="mt-3 max-w-[550px] text-[13px] leading-6 text-white/75 sm:text-sm sm:leading-6 md:text-base">
            Every step we take is shaped by a clear purpose and a
            shared belief in a cleaner, more responsible future.
          </p>
        </motion.div>

        {/* Mission & Vision */}
        <div className="grid grid-cols-1 gap-7 sm:gap-8 md:gap-7 lg:grid-cols-2 lg:gap-0">
          {sections.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.article
                key={item.label}
                initial={{
                  opacity: 0,
                  y: 22,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.55,
                  delay: index * 0.12,
                }}
                className={`group relative flex flex-col ${
                  index === 0
                    ? "border-b border-white/20 pb-7 sm:pb-8 md:pb-7 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8 xl:pr-10"
                    : "lg:pl-8 xl:pl-10"
                }`}
              >
                {/* Icon */}
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/[0.08] text-[#D9E8C8] transition-all duration-300 group-hover:bg-[#D9E8C8] group-hover:text-[#284615] sm:mb-5 sm:h-11 sm:w-11">
                  <Icon size={22} strokeWidth={1.7} />
                </div>

                {/* Label */}
                <p className="text-[10px] font-bold tracking-[0.18em] text-[#D9E8C8]">
                  {item.label}
                </p>

                {/* Title */}
                <h3 className="mt-2.5 max-w-[490px] font-heading text-xl font-bold leading-[1.3] tracking-tight text-white sm:mt-3 sm:text-2xl lg:text-[27px] xl:text-[29px]">
                  {item.title}
                </h3>

                {/* Description */}
                <p className="mt-2.5 max-w-[490px] text-[13px] leading-6 text-white/75 sm:mt-3 sm:text-sm sm:leading-6">
                  {item.description}
                </p>

                {/* Key Principles */}
                <div className="mt-4 flex flex-wrap gap-2 sm:mt-5">
                  {item.keywords.map((keyword) => (
                    <span
                      key={keyword}
                      className="rounded-full border border-white/20 bg-white/[0.06] px-3 py-1.5 text-[10px] font-medium text-white/85 sm:text-[11px]"
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
