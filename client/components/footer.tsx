
import Image from "next/image";
import Link from "next/link";
import {
  Mail,
  Phone,
  MapPin,
  ArrowUpRight,
  Recycle,
} from "lucide-react";

// Social media icons using custom SVGs
function SocialIcon({ name }: { name: string }) {
  if (name === "Facebook") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-[17px] w-[17px]"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.5 1.6-1.5h1.7V3.1c-.3 0-1.4-.1-2.7-.1-2.7 0-4.5 1.6-4.5 4.6v2H6.7v3.2h2.9V21h3.9Z" />
      </svg>
    );
  }

  if (name === "Instagram") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-[17px] w-[17px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle
          cx="17.5"
          cy="6.5"
          r="0.8"
          fill="currentColor"
          stroke="none"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[17px] w-[17px]"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M5.2 3.5A2.2 2.2 0 1 0 5.2 7.9a2.2 2.2 0 0 0 0-4.4ZM3.3 9.5h3.8V21H3.3V9.5Zm6.2 0h3.6v1.6h.1c.5-.9 1.7-1.9 3.5-1.9 3.8 0 4.5 2.5 4.5 5.7V21h-3.8v-5.4c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9.5V9.5Z" />
    </svg>
  );
}

const quickLinks = [
  { name: "Home", href: "/" },
  { name: "About Us", href: "/about-us" },
  { name: "Services", href: "/services" },
  { name: "Waste Categories", href: "/waste-categories" },
];

const categoryLinks = [
  { name: "Plastic Waste", href: "/waste-categories" },
  { name: "Paper Waste", href: "/waste-categories" },
  { name: "Glass Waste", href: "/waste-categories" },
  { name: "Metal Waste", href: "/waste-categories" },
  { name: "Organic Waste", href: "/waste-categories" },
];

const socialLinks = [
  { name: "Facebook", href: "https://www.facebook.com/" },
  { name: "Instagram", href: "https://www.instagram.com/" },
  { name: "LinkedIn", href: "https://www.linkedin.com/" },
];

export default function Footer() {
  return (
    <footer className="border-t border-[#C3C8BA] bg-[#F5F4EF]">
      <div className="container-main pt-14 pb-8 md:pt-16">
        {/* Main Footer Content */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          {/* Brand Information */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link
              href="/"
              aria-label="EcoCycle home"
              className="mb-5 inline-flex items-center gap-2"
            >
              <Image
                src="/images/ecocycle-logo.png"
                alt="EcoCycle logo"
                width={44}
                height={44}
                className="h-11 w-11 object-contain"
              />

              <span className="font-heading text-2xl font-bold tracking-tight text-[#284615]">
                EcoCycle
              </span>
            </Link>

            <p className="max-w-sm text-sm leading-7 text-[#43483E]">
              Making waste management smarter and recycling easier.
              Together, we can build cleaner communities and a greener
              future for generations to come.
            </p>

            {/* Social Links */}
            <div className="mt-6 flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#C3C8BA] text-[#284615] transition-all duration-200 hover:border-[#284615] hover:bg-[#284615] hover:text-white"
                >
                  <SocialIcon name={social.name} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-5 font-heading text-base font-bold text-[#1B1C19]">
              Quick Links
            </h3>

            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-1 text-sm text-[#43483E] transition-colors hover:text-[#284615]"
                  >
                    {link.name}
                    <ArrowUpRight
                      size={13}
                      className="opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Waste Categories */}
          <div>
            <h3 className="mb-5 font-heading text-base font-bold text-[#1B1C19]">
              Waste Categories
            </h3>

            <ul className="space-y-3">
              {categoryLinks.map((category) => (
                <li key={category.name}>
                  <Link
                    href={category.href}
                    className="text-sm text-[#43483E] transition-colors hover:text-[#284615]"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="mb-5 font-heading text-base font-bold text-[#1B1C19]">
              Get in Touch
            </h3>

            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <Mail
                  size={18}
                  className="mt-0.5 shrink-0 text-[#556349]"
                />

                <a
                  href="mailto:hello@ecocycle.com"
                  className="text-sm text-[#43483E] transition-colors hover:text-[#284615]"
                >
                  hello@ecocycle.com
                </a>
              </li>

              <li className="flex items-start gap-3">
                <Phone
                  size={18}
                  className="mt-0.5 shrink-0 text-[#556349]"
                />

                <a
                  href="tel:+8801700000000"
                  className="text-sm text-[#43483E] transition-colors hover:text-[#284615]"
                >
                  +880 1700-000000
                </a>
              </li>

              <li className="flex items-start gap-3">
                <MapPin
                  size={18}
                  className="mt-0.5 shrink-0 text-[#556349]"
                />

                <span className="text-sm text-[#43483E]">
                  Chattogram, Bangladesh
                </span>
              </li>
            </ul>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#E3E3DE] px-3 py-2 text-xs font-medium text-[#284615]">
              <Recycle size={15} />
              Smarter Waste. Greener Future.
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="mt-12 border-t border-[#C3C8BA] pt-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <p className="text-xs text-[#43483E]">
              © {new Date().getFullYear()} EcoCycle. All rights reserved.
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link
                href="/privacy-policy"
                className="text-xs text-[#43483E] transition-colors hover:text-[#284615]"
              >
                Privacy Policy
              </Link>

              <Link
                href="/terms"
                className="text-xs text-[#43483E] transition-colors hover:text-[#284615]"
              >
                Terms & Conditions
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
