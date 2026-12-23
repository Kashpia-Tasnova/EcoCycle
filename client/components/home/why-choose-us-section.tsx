
"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Hourglass,
  CalendarCheck,
  ListChecks,
  Bot,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

const features = [
  {
    title: "Fair, weight-verified billing",
    description:
      "You only pay for the actual collected weight recorded by your Operator, with transparent per-kilogram pricing.",
    icon: Hourglass,
  },
  {
    title: "Confirmed pickup windows",
    description:
      "Choose your preferred date and time slot, and receive Operator confirmation before collection day.",
    icon: CalendarCheck,
  },
  {
    title: "End-to-end sorting proof",
    description:
      "Every collection includes a breakdown of recyclable and non-recyclable waste after processing.",
    icon: ListChecks,
  },
  {
    title: "AI recycling guidance",
    description:
      "Not sure which category fits your items? Ask the built-in Recycling Assistant before scheduling.",
    icon: Bot,
  },
];

const cardVariants = {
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

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.13,
    },
  },
};

export default function WhyChooseUsSection() {
  const router = useRouter();

  const handleCollectionClick = async () => {
    try {
      const { data, error } = await authClient.getSession();

      if (error || !data?.user) {
        router.push("/login");
        return;
      }

      const role = (
        data.user as typeof data.user & { role?: string }
      ).role?.toLowerCase();

      if (role === "admin") {
        router.push("/admin/dashboard");
      } else if (role === "operator") {
        router.push("/operator/dashboard");
      } else {
        router.push("/customer/dashboard/request-pickup");
      }
    } catch (error) {
      console.error("Collection button navigation error:", error);
      router.push("/login");
    }
  };

  return (
    <section className="relative overflow-hidden bg-[#F5F4EF] py-16 sm:py-20 lg:py-24">
      <div className="container-main">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[0.95fr_1.4fr] lg:gap-12 xl:gap-16">

          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
            className="max-w-[570px]"
          >
            <h2 className="font-heading text-3xl font-bold leading-[1.15] tracking-tight text-[#1B1C19] sm:text-4xl lg:text-[42px] xl:text-[46px]">
              Why households
              <br className="hidden sm:block" />
              {" "}& businesses
              <br />
              choose{" "}
              <span className="text-[#556349]">
                EcoCycle
              </span>
            </h2>

            <p className="mt-5 max-w-[570px] text-sm leading-7 text-[#43483E] sm:text-base">
              Traditional waste collection can leave you guessing
              when Operators arrive and where your recyclables end
              up. EcoCycle brings transparency to every step, from
              pickup scheduling and verified weighing to responsible
              recycling.
            </p>

            {/* Action Buttons */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={handleCollectionClick}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#284615] px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3F5E2A] hover:shadow-md"
              >
                Start your first collection request
              </button>

              <Link
                href="/about-us"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#284615] bg-transparent px-5 py-3 text-sm font-semibold text-[#284615] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#E9EDE2]"
              >
                Read our story
              </Link>
            </div>
          </motion.div>

          {/* Right Feature Cards */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.12 }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5"
          >
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <motion.article
                  key={feature.title}
                  variants={cardVariants}
                  whileHover={{ y: -3 }}
                  className="group min-h-[220px] rounded-xl border border-[#C3C8BA]/80 bg-white p-5 transition-all duration-300 hover:border-[#556349]/50 hover:shadow-[0_10px_25px_rgba(27,28,25,0.06)] sm:min-h-[245px] sm:p-6 lg:p-7"
                >
                  {/* Icon */}
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#E0EBD4] text-[#284615] transition-colors duration-300 group-hover:bg-[#284615] group-hover:text-white">
                    <Icon size={23} strokeWidth={2} />
                  </div>

                  {/* Title */}
                  <h3 className="font-heading text-base font-semibold leading-snug text-[#1B1C19] sm:text-lg">
                    {feature.title}
                  </h3>

                  {/* Description */}
                  <p className="mt-3 text-sm leading-6 text-[#43483E]">
                    {feature.description}
                  </p>
                </motion.article>
              );
            })}
          </motion.div>

        </div>
      </div>
    </section>
  );
}
