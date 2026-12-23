
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Leaf,
  Recycle,
  Sprout,
} from "lucide-react";

export default function NotFound() {
  const router = useRouter();

  return (
    <main className="relative flex min-h-screen items-center overflow-hidden bg-[#FAF9F4] px-5 py-12 sm:px-8 lg:px-16">
      {/* Background decorations */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-[#E8EDDF]/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 -right-32 h-[500px] w-[500px] rounded-full bg-[#F0E7D6]/70 blur-3xl" />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-14 lg:grid-cols-2 lg:gap-10">

        {/* Left content */}
        <section className="order-2 text-center lg:order-1 lg:text-left">
          {/* Brand */}
          <Link
            href="/"
            className="mb-12 inline-flex items-center gap-2.5"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#284615] text-white shadow-lg shadow-[#284615]/15">
              <Recycle size={25} strokeWidth={2} />
            </div>

            <span className="text-xl font-extrabold tracking-tight text-[#284615]">
              EcoCycle
            </span>
          </Link>

          {/* Error label */}
          <div className="mb-5 flex items-center justify-center gap-2 lg:justify-start">
            <span className="h-2 w-2 rounded-full bg-[#B45309]" />
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#B45309]">
              Error 404
            </span>
          </div>

          {/* Main heading */}
          <h1 className="font-heading text-6xl font-extrabold leading-[1.05] tracking-tight text-[#1B1C19] sm:text-7xl lg:text-[88px]">
            Lost in
            <span className="block text-[#284615]">
              the wrong
            </span>
            direction?
          </h1>

          <p className="mx-auto mt-7 max-w-md text-base leading-8 text-[#6B7065] lg:mx-0">
            Well, this is a little unexpected! The page you are
            looking for seems to have wandered off. Let's help
            you find your way back to a greener journey.
          </p>

          {/* Buttons */}
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
            <Link
              href="/"
              className="group inline-flex items-center justify-center gap-3 rounded-xl bg-[#284615] px-7 py-4 text-sm font-bold text-white shadow-lg shadow-[#284615]/15 transition duration-300 hover:-translate-y-1 hover:bg-[#3F5E2A] hover:shadow-xl"
            >
              <span>Back to Homepage</span>
              <ArrowRight
                size={18}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>

            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center justify-center gap-3 rounded-xl border border-[#D8DCCF] bg-white/80 px-7 py-4 text-sm font-bold text-[#284615] transition duration-300 hover:-translate-y-1 hover:border-[#284615] hover:bg-[#F1F4EC]"
            >
              <ArrowLeft size={18} />
              Go Back
            </button>
          </div>

          {/* Bottom note */}
          <div className="mt-12 flex items-center justify-center gap-3 lg:justify-start">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8EDDF] text-[#284615]">
              <Sprout size={19} />
            </div>
            <p className="text-xs font-medium leading-5 text-[#858B7D]">
              Every little step makes our planet greener.
            </p>
          </div>
        </section>

        {/* Right illustration */}
        <section className="order-1 flex items-center justify-center lg:order-2">
          <div className="relative w-full max-w-[540px]">

            {/* Decorative circles */}
            <div className="absolute left-1/2 top-1/2 h-[390px] w-[390px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#AAB79A]/50 sm:h-[470px] sm:w-[470px]" />

            <div className="absolute left-1/2 top-1/2 h-[310px] w-[310px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#D8DFD0] sm:h-[380px] sm:w-[380px]" />

            {/* Main illustration card */}
            <div className="relative mx-auto aspect-square w-full max-w-[450px] overflow-hidden rounded-[42px] border border-[#E5E8DE] bg-gradient-to-br from-[#F1F4EA] via-[#E7EDDF] to-[#DCE6D2] shadow-[0_25px_80px_rgba(40,70,21,0.12)]">

              {/* Background shapes */}
              <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/35" />
              <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#C6D5B8]/50" />

              {/* Big 404 */}
              <div className="absolute inset-x-0 top-10 text-center">
                <span className="select-none text-[100px] font-black leading-none tracking-tighter text-[#284615]/10 sm:text-[130px]">
                  404
                </span>
              </div>

              {/* Central illustration */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-white/70 bg-white/35 shadow-inner backdrop-blur-sm sm:h-72 sm:w-72">

                  {/* Orbit */}
                  <div className="absolute inset-5 rounded-full border border-dashed border-[#9EAF8D]/70" />

                  {/* Main plant pot */}
                  <div className="relative mt-12 flex flex-col items-center">
                    <div className="relative z-10 flex h-28 w-32 items-end justify-center">
                      <svg
                        viewBox="0 0 160 150"
                        className="h-full w-full overflow-visible"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        {/* Stems */}
                        <path
                          d="M80 117 C80 83 79 56 79 30"
                          stroke="#284615"
                          strokeWidth="5"
                          strokeLinecap="round"
                        />
                        <path
                          d="M78 88 C55 80 44 63 43 48"
                          stroke="#284615"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                        <path
                          d="M80 72 C103 66 115 48 117 34"
                          stroke="#284615"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />

                        {/* Leaves */}
                        <path
                          d="M78 67 C49 68 30 53 34 29 C59 26 79 42 78 67Z"
                          fill="#64824A"
                        />
                        <path
                          d="M81 53 C78 29 92 10 118 12 C125 37 105 53 81 53Z"
                          fill="#3F5E2A"
                        />
                        <path
                          d="M79 95 C55 103 43 92 39 75 C58 66 76 79 79 95Z"
                          fill="#78965B"
                        />
                        <path
                          d="M82 81 C105 89 121 77 126 58 C105 52 87 64 82 81Z"
                          fill="#556F3D"
                        />

                        {/* Leaf details */}
                        <path
                          d="M43 34 C52 43 63 53 75 63"
                          stroke="#B8CEA4"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M115 18 C105 31 95 42 84 51"
                          stroke="#B8CEA4"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />

                        {/* Pot */}
                        <path
                          d="M38 111 H122 L110 146 H50 L38 111Z"
                          fill="#B45309"
                        />
                        <path
                          d="M33 106 Q80 98 127 106 L124 119 Q80 125 36 119Z"
                          fill="#8F4008"
                        />
                        <path
                          d="M52 126 L57 140"
                          stroke="#D98B4F"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Small orbit icons */}
                  <div className="absolute left-5 top-16 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#284615] shadow-lg shadow-[#284615]/10">
                    <Leaf size={24} />
                  </div>

                  <div className="absolute bottom-12 right-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#284615] text-white shadow-lg">
                    <Recycle size={24} />
                  </div>
                </div>
              </div>

              {/* Floating decorative leaves */}
              <Leaf
                size={26}
                className="absolute right-12 top-24 rotate-45 text-[#64824A]/70"
              />
              <Leaf
                size={19}
                className="absolute bottom-20 left-10 -rotate-45 text-[#64824A]/60"
              />

              {/* Ground decoration */}
              <div className="absolute bottom-0 left-0 right-0 h-14 bg-[#284615]/5" />
            </div>

            {/* Floating badge - top right */}
            <div className="absolute -right-2 top-12 flex animate-bounce items-center gap-2 rounded-2xl border border-[#E6E9E0] bg-white px-4 py-3 shadow-xl shadow-[#284615]/10 sm:-right-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8EDDF] text-[#284615]">
                <Leaf size={19} />
              </div>
              <div>
                <p className="text-xs font-bold text-[#284615]">
                  Stay Green
                </p>
                <p className="text-[10px] text-[#8A8F82]">
                  Keep exploring
                </p>
              </div>
            </div>

            {/* Floating badge - bottom left */}
            <div className="absolute -bottom-5 left-1 flex items-center gap-3 rounded-2xl border border-[#E6E9E0] bg-white px-4 py-3 shadow-xl shadow-[#284615]/10 sm:-left-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5E8D9] text-[#B45309]">
                <Sprout size={21} />
              </div>
              <div>
                <p className="text-sm font-bold text-[#284615]">
                  A greener future
                </p>
                <p className="text-[10px] text-[#8A8F82]">
                  Starts with every step
                </p>
              </div>
              <ArrowUpRight
                size={17}
                className="ml-2 text-[#8A8F82]"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Copyright */}
      <div className="absolute bottom-5 left-0 right-0 text-center">
        <p className="text-[11px] tracking-wide text-[#9A9E93]">
          © {new Date().getFullYear()} EcoCycle. Building a cleaner tomorrow.
        </p>
      </div>
    </main>
  );
}
