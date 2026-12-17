
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "About Us", href: "/about-us" },
  { name: "Services", href: "/services" },
  { name: "Categories", href: "/waste-categories" },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#C3C8BA] bg-[#FAF9F4]/95 backdrop-blur-md">
      <nav className="container-main flex h-20 items-center justify-between">
        {/* Logo and Brand Name */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="EcoCycle Home"
        >
          <Image
            src="/images/ecocycle-logo.png"
            alt="EcoCycle logo"
            width={46}
            height={46}
            priority
            className="h-11 w-11 object-contain"
          />

          <span className="font-heading text-2xl font-bold tracking-tight">
            <span className="text-[#284615]">Eco</span>
            <span className="text-[#B45309]">Cycle</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-8 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className="text-sm font-medium text-[#43483E] transition-colors duration-150 hover:text-[#284615]"
            >
              {link.name}
            </Link>
          ))}
        </div>

        {/* Desktop Authentication Buttons */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/login"
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-[#284615] transition-colors duration-150 hover:bg-[#E0E4D6]"
          >
            Login
          </Link>

          <Link
            href="/register"
            className="rounded-lg bg-[#284615] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#3F5E2A]"
          >
            Register
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-[#284615] transition-colors hover:bg-[#E0E4D6] lg:hidden"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </nav>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-[#C3C8BA] bg-[#FAF9F4] px-6 py-5 lg:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-4 py-3 text-sm font-medium text-[#43483E] transition-colors hover:bg-[#E0E4D6] hover:text-[#284615]"
              >
                {link.name}
              </Link>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-[#C3C8BA] pt-4">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-4 py-3 text-center text-sm font-semibold text-[#284615] transition-colors hover:bg-[#E0E4D6]"
            >
              Login
            </Link>

            <Link
              href="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg bg-[#284615] px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#3F5E2A]"
            >
              Register
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
