
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Truck, BadgeCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function HeroSection() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const handlePickupClick = async () => {
    if (isPending) return;

    try {
      // Verify the latest session before choosing the destination.
      const sessionResult = await authClient.getSession();
      const currentUser = sessionResult.data?.user;

      if (!currentUser) {
        router.push("/login");
        return;
      }

      const role = (
        currentUser as typeof currentUser & { role?: string }
      ).role?.toLowerCase();

      switch (role) {
        case "admin":
          router.push("/admin/dashboard");
          break;

        case "operator":
          router.push("/operator/dashboard");
          break;

        case "customer":
        default:
          router.push("/customer/dashboard/request-pickup");
          break;
      }
    } catch {
      router.push("/login");
    }
  };

  return (
    <section className="relative isolate flex min-h-[calc(100svh-60px)] items-center overflow-hidden bg-[#1B1C19]">
      <div
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/hero.jpg')",
        }}
        role="img"
        aria-label="Neighborhood waste collection and recycling area"
      />

      <div className="absolute inset-0 -z-10 bg-black/35" />

      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/55 via-black/25 to-black/5" />

      <div className="container-main relative z-10 w-full py-14 sm:py-16 lg:py-20">
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="max-w-[850px]"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D9E8C8]/50 bg-[#E8F0DC] px-3.5 py-1.5 text-xs font-semibold text-[#284615] shadow-sm sm:mb-6 sm:text-sm">
            <BadgeCheck size={16} className="shrink-0" />
            <span>
              Smarter Collection · Transparent Weighing
            </span>
          </div>

          <h1 className="max-w-[900px] font-heading text-[clamp(2.25rem,5.1vw,4.75rem)] font-bold leading-[1.12] tracking-tight text-white">
            Smart waste collection for{" "}
            <span className="text-[#D9E8C8]">
              cleaner neighborhoods.
            </span>
          </h1>

          <p className="mt-5 max-w-[760px] text-sm leading-6 text-white/90 sm:mt-6 sm:text-base sm:leading-7 lg:text-lg">
            Schedule convenient waste pickups for your home or business,
            get transparent per-kilogram pricing, and follow your waste
            from collection to responsible recycling.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:gap-3">
            <button
              type="button"
              onClick={handlePickupClick}
              disabled={isPending}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#284615] px-4 py-2 text-xs font-semibold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3F5E2A] disabled:cursor-wait disabled:opacity-70 sm:min-h-10 sm:px-4 sm:text-sm"
            >
              <Truck size={16} />
              Request Waste Pickup
            </button>

            <Link
              href="/services"
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-white/80 bg-white px-4 py-2 text-xs font-semibold text-[#284615] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F5F4EF] sm:min-h-10 sm:px-4 sm:text-sm"
            >
              Explore Services
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
