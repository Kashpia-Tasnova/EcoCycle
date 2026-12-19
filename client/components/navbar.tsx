
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "About Us", href: "/about-us" },
  { name: "Services", href: "/services" },
  { name: "Categories", href: "/waste-categories" },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: session, isPending } = authClient.useSession();

  const user = session?.user;

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const getInitial = () => {
    const name = user?.name?.trim();

    if (name) {
      return name.charAt(0).toUpperCase();
    }

    return user?.email?.charAt(0).toUpperCase() || "U";
  };

  const ProfileAvatar = () => (
    <Link
      href="/dashboard"
      onClick={closeMobileMenu}
      aria-label="Open dashboard"
      title="My Dashboard"
      className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#C3C8BA] bg-[#F5F4EF] text-base font-bold text-[#284615] transition-all duration-200 hover:border-[#284615] hover:shadow-md"
    >
      {user?.image ? (
        <Image
          src={user.image}
          alt={user.name || "Profile image"}
          width={40}
          height={40}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : (
        getInitial()
      )}
    </Link>
  );

  const AuthButtons = ({ mobile = false }: { mobile?: boolean }) => (
    <>
      <Link
        href="/login"
        onClick={mobile ? closeMobileMenu : undefined}
        className={
          mobile
            ? "rounded-lg px-4 py-2.5 text-center text-sm font-semibold text-[#284615] transition-colors hover:bg-[#F5F4EF]"
            : "rounded-lg px-4 py-2.5 text-sm font-semibold text-[#284615] transition-colors hover:bg-[#F5F4EF]"
        }
      >
        Login
      </Link>

      <Link
        href="/register"
        onClick={mobile ? closeMobileMenu : undefined}
        className="rounded-lg bg-[#284615] px-5 py-2.5 text-center text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#3F5E2A]"
      >
        Get Started
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#C3C8BA] bg-white shadow-sm">
      <nav className="container-main flex min-h-[76px] items-center justify-between">
        {/* Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2"
          aria-label="EcoCycle home"
          onClick={closeMobileMenu}
        >
          <Image
            src="/images/ecocycle-logo.png"
            alt="EcoCycle logo"
            width={44}
            height={44}
            priority
            className="h-11 w-11 object-contain"
          />

          <span className="font-heading text-2xl font-bold tracking-tight text-[#284615]">
            EcoCycle
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className="text-sm font-medium text-[#43483E] transition-colors duration-200 hover:text-[#284615]"
            >
              {link.name}
            </Link>
          ))}
        </div>

        {/* Desktop Authentication */}
        <div className="hidden items-center gap-3 md:flex">
          {isPending ? (
            <div className="h-10 w-10 animate-pulse rounded-full bg-[#F5F4EF]" />
          ) : user ? (
            <ProfileAvatar />
          ) : (
            <AuthButtons />
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-[#284615] transition-colors hover:bg-[#F5F4EF] md:hidden"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-[#C3C8BA] bg-[#FAF9F4] px-6 py-5 md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={closeMobileMenu}
                className="rounded-lg px-3 py-3 text-sm font-medium text-[#43483E] transition-colors hover:bg-[#F5F4EF] hover:text-[#284615]"
              >
                {link.name}
              </Link>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-center gap-3 border-t border-[#C3C8BA] pt-4">
            {isPending ? (
              <div className="h-10 w-10 animate-pulse rounded-full bg-[#E9E8E3]" />
            ) : user ? (
              <>
                <ProfileAvatar />
                <Link
                  href="/dashboard"
                  onClick={closeMobileMenu}
                  className="text-sm font-semibold text-[#284615] transition-colors hover:text-[#3F5E2A]"
                >
                  My Dashboard
                </Link>
              </>
            ) : (
              <div className="flex w-full flex-col gap-3">
                <AuthButtons mobile />
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
