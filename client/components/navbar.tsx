
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Menu,
  X,
  LayoutDashboard,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import toast from "react-hot-toast";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "About Us", href: "/about-us" },
  { name: "Services", href: "/services" },
  { name: "Categories", href: "/waste-categories" },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);

  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  };

  const closeProfileMenu = () => {
    setProfileMenuOpen(false);
  };

  const isActiveLink = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const getInitial = () => {
    const name = user?.name?.trim();

    if (name) {
      return name.charAt(0).toUpperCase();
    }

    return user?.email?.charAt(0).toUpperCase() || "U";
  };

  const userRole = (
    user as typeof user & { role?: string }
  )?.role;

  const dashboardHref =
    userRole === "admin"
      ? "/admin/dashboard"
      : userRole === "operator"
        ? "/operator/dashboard"
        : "/customer/dashboard";

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const { error } = await authClient.signOut();

      if (error) {
        toast.error(error.message || "Logout failed. Please try again.");
        setLoggingOut(false);
        return;
      }

      toast.success("You have logged out successfully!");

      closeMobileMenu();

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);

      toast.error("Something went wrong while logging out. Please try again.");
      setLoggingOut(false);
    }
  };

  const ProfileAvatar = () => (
    <button
      type="button"
      onClick={() => setProfileMenuOpen((previous) => !previous)}
      aria-label="Open profile menu"
      aria-expanded={profileMenuOpen}
      aria-haspopup="true"
      title="Profile menu"
      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-[#284615] bg-[#284615] text-base font-bold text-white transition-all duration-200 hover:bg-[#3F5E2A] hover:shadow-md"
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
    </button>
  );

  const ProfileDropdown = ({ mobile = false }: { mobile?: boolean }) => (
    <div
      className={`absolute z-[60] w-[min(280px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-[#E3E3DE] bg-white shadow-xl ${
        mobile ? "right-0 top-14" : "right-0 top-14"
      }`}
      role="menu"
    >
      <div className="flex items-center gap-3 border-b border-[#E3E3DE] px-4 py-3.5">
        <div className="flex h-[44px] w-[44px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E3E3DE] bg-[#284615] text-lg font-bold text-white">
          {user?.image ? (
            <Image
              src={user.image}
              alt={user.name || "Profile image"}
              width={44}
              height={44}
              unoptimized
              className="h-full w-full object-cover"
            />
          ) : (
            getInitial()
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#1B1C19]">
            {user?.name || "EcoCycle User"}
          </p>

          <p
            className="break-all text-xs leading-5 text-[#6B7065]"
            title={user?.email || ""}
          >
            {user?.email}
          </p>
        </div>
      </div>

      <div className="p-1.5">
        <Link
          href={dashboardHref}
          onClick={() => {
            closeProfileMenu();
            if (mobile) setMobileMenuOpen(false);
          }}
          className="flex items-center gap-3 rounded-lg px-3 py-3 text-[#1B1C19] transition-colors hover:bg-[#F5F4EF]"
          role="menuitem"
        >
          <LayoutDashboard size={19} strokeWidth={1.8} />
          <span className="text-sm font-medium">Dashboard</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[#D71920] transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
          role="menuitem"
        >
          <LogOut size={19} strokeWidth={1.8} />
          <span className="text-sm font-medium">
            {loggingOut ? "Logging out..." : "Logout"}
          </span>
        </button>
      </div>
    </div>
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
      <nav className="container-main flex min-h-[76px] items-center justify-between gap-3">
        {/* Logo */}
        <Link
          href="/"
          className="flex min-w-0 shrink-0 items-center gap-2"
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
        <div className="hidden items-center gap-5 md:flex lg:gap-8">
          {navLinks.map((link) => {
            const active = isActiveLink(link.href);

            return (
              <Link
                key={link.name}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`group relative whitespace-nowrap py-2 text-sm font-medium transition-colors duration-200 ${
                  active
                    ? "text-[#284615]"
                    : "text-[#43483E] hover:text-[#284615]"
                }`}
              >
                {link.name}

                <span
                  className={`absolute bottom-0 left-0 h-[2px] rounded-full bg-[#284615] transition-all duration-300 ease-out ${
                    active
                      ? "w-full"
                      : "w-0 group-hover:w-full"
                  }`}
                />
              </Link>
            );
          })}
        </div>

        {/* Desktop Authentication */}
        <div className="hidden shrink-0 items-center gap-3 md:flex">
          {isPending ? (
            <div className="h-10 w-10 animate-pulse rounded-full bg-[#F5F4EF]" />
          ) : user ? (
            <div ref={profileRef} className="relative">
              <ProfileAvatar />
              {profileMenuOpen && <ProfileDropdown />}
            </div>
          ) : (
            <AuthButtons />
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen((previous) => !previous);
            setProfileMenuOpen(false);
          }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#284615] transition-colors hover:bg-[#F5F4EF] md:hidden"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-[#C3C8BA] bg-[#FAF9F4] px-4 py-5 sm:px-6 md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => {
              const active = isActiveLink(link.href);

              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={closeMobileMenu}
                  aria-current={active ? "page" : undefined}
                  className={`relative rounded-lg px-3 py-3 text-sm font-medium transition-colors duration-200 ${
                    active
                      ? "bg-[#E9EDE2] text-[#284615]"
                      : "text-[#43483E] hover:bg-[#F5F4EF] hover:text-[#284615]"
                  }`}
                >
                  <span>{link.name}</span>

                  <span
                    className={`absolute bottom-2 left-3 h-[2px] rounded-full bg-[#284615] transition-all duration-300 ${
                      active ? "w-8" : "w-0"
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          <div className="mt-4 border-t border-[#C3C8BA] pt-4">
            {isPending ? (
              <div className="flex justify-center">
                <div className="h-10 w-10 animate-pulse rounded-full bg-[#E9E8E3]" />
              </div>
            ) : user ? (
              <div
                ref={profileRef}
                className="relative flex w-full items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#284615] text-sm font-bold text-white">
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
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#1B1C19]">
                      {user?.name || "EcoCycle User"}
                    </p>
                    <p className="truncate text-xs text-[#6B7065]">
                      {user?.email}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setProfileMenuOpen((previous) => !previous)
                  }
                  aria-label="Open profile menu"
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#DDE1D7] text-[#284615] transition-colors hover:bg-[#F5F4EF]"
                >
                  <ChevronDown
                    size={20}
                    className={`transition-transform duration-200 ${
                      profileMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 top-12 z-[60] w-full max-w-[320px]">
                    <ProfileDropdown mobile />
                  </div>
                )}
              </div>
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
