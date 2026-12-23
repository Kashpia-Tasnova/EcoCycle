
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Leaf, Recycle } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function FinalCTASection() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const handlePickupClick = () => {
    if (isPending) return;

    if (!session?.user) {
      router.push("/login");
      return;
    }

    const role = (
      session.user as typeof session.user & { role?: string }
    ).role?.toLowerCase();

    if (role === "admin") {
      router.push("/admin/dashboard");
    } else if (role === "operator") {
      router.push("/operator/dashboard");
    } else {
      router.push("/customer/dashboard/request-pickup");
    }
  };

  return (
    <section className="w-full bg-[#284615] py-14 sm:py-20 lg:py-24">
      <div className="w-full px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65 }}
          className="relative isolate mx-auto w-full max-w-[1280px] overflow-hidden px-4 py-4 text-center sm:px-8 lg:px-12"
        >
          {/* Decorative Circles */}
          <div className="pointer-events-none absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-8 -top-20 -z-10 h-56 w-56 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-40 -left-24 -z-10 h-80 w-80 rounded-full border border-white/10" />

          {/* Decorative Icon */}
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#D9E8C8]">
            <Recycle size={28} strokeWidth={1.5} />
          </div>

          {/* Content */}
          <div className="mx-auto max-w-[760px]">
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-[#D9E8C8]">
              <Leaf size={15} />
              YOUR JOURNEY STARTS HERE
            </span>

            <h2 className="mt-5 font-heading text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              Ready to make your
              <br className="hidden sm:block" />
              waste matter?
            </h2>

            <p className="mx-auto mt-5 max-w-[590px] text-sm leading-7 text-white/75 sm:text-base">
              Make responsible waste disposal part of your everyday routine.
              Schedule a collection with EcoCycle and take one more step
              towards a cleaner, greener community.
            </p>

            {/* Buttons */}
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handlePickupClick}
                disabled={isPending}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-bold text-[#284615] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F5F4EF] disabled:cursor-wait disabled:opacity-70 sm:w-auto"
              >
                Start a Collection
              </button>

              <Link
                href="/waste-categories"
                className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-white/40 px-6 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/10 sm:w-auto"
              >
                Explore Waste Categories
              </Link>
            </div>

            <p className="mt-7 text-xs font-medium tracking-wide text-white/55">
              SMALL STEPS. RESPONSIBLE COLLECTION. GREENER FUTURE.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
