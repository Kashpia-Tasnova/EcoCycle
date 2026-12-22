"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  Ban,
  Bell,
  Check,
  ChevronDown,
  ClipboardList,
  Globe,
  Leaf,
  Loader2,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Recycle,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

interface AdminProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  image?: string | null;
}

interface ProfileResponse {
  success: boolean;
  message?: string;
  data: AdminProfile;
}

interface ServiceArea {
  id: string;
  name: string;
  city: string;
  district: string;
}

interface Operator {
  id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string | null;
  isActive: boolean;
  serviceAreaIds?: string[];
  serviceAreas?: ServiceArea[];
  createdAt?: string;
  updatedAt?: string;
}

interface ServiceAreasResponse {
  success: boolean;
  message?: string;
  data: Array<{
    id?: string;
    _id?: string;
    name: string;
    city: string;
    district: string;
  }>;
}

interface OperatorsResponse {
  success: boolean;
  message?: string;
  data: Operator[];
}

interface OperatorResponse {
  success: boolean;
  message?: string;
  data?: Operator;
}

interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const navigationItems: NavigationItem[] = [
  { label: "Overview", href: "/admin/dashboard", icon: Globe },
  { label: "Collection Requests", href: "/admin/requests", icon: ClipboardList },
  { label: "Waste Categories", href: "/admin/categories", icon: Recycle },
  { label: "Pricing", href: "/admin/pricing", icon: Wallet },
  { label: "Operators", href: "/admin/operators", icon: Users },
  { label: "Service Areas", href: "/admin/areas", icon: Globe },
  { label: "Recycling Centers", href: "/admin/recycling-centers", icon: Leaf },
  { label: "My Profile", href: "/admin/profile", icon: UserRound },
];

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0 },
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(date?: string) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
}

function SidebarNavigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-1">
      {navigationItems.map((item) => {
        const Icon = item.icon;

        const active =
          pathname === item.href ||
          (item.href !== "/admin/dashboard" &&
            pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all ${
              active
                ? "bg-[#EDF2E8] text-[#284615]"
                : "text-[#74796D] hover:bg-[#F5F4EF] hover:text-[#284615]"
            }`}
          >
            <Icon
              size={17}
              strokeWidth={active ? 2.3 : 1.8}
              className="shrink-0"
            />
            <span className="min-w-0 flex-1">{item.label}</span>
            {active && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#556F3E]" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarPromotion() {
  return (
    <div className="w-full min-w-0 shrink-0 rounded-xl bg-[#F5F4EF] p-4">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6EBDD] text-[#284615]">
        <Leaf size={17} />
      </div>

      <p className="mt-2.5 whitespace-normal break-words text-[13px] font-bold leading-5 text-[#284615]">
        Managing a greener future.
      </p>

      <p className="mt-1 whitespace-normal break-words text-[11px] leading-[18px] text-[#74796D]">
        Keep EcoCycle operations organized and running smoothly.
      </p>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-[#FAF9F4]">
      <div className="flex min-h-screen">
        <div className="hidden w-[270px] shrink-0 border-r border-[#E8E6DC] bg-white p-5 lg:block">
          <div className="h-10 w-36 rounded-lg bg-[#E9E8DF]" />
          <div className="mt-12 h-3 w-24 rounded bg-[#E9E8DF]" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="h-10 rounded-lg bg-[#E9E8DF]" />
            ))}
          </div>
          <div className="mt-16 h-32 rounded-xl bg-[#E9E8DF]" />
        </div>

        <div className="min-w-0 flex-1 p-5 md:p-9">
          <div className="h-12 rounded-xl bg-[#E9E8DF]" />
          <div className="mt-10 h-40 rounded-2xl bg-[#E9E8DF]" />
          <div className="mt-8 h-20 rounded-xl bg-[#E9E8DF]" />
          <div className="mt-5 h-80 rounded-2xl bg-[#E9E8DF]" />
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  search,
  onCreate,
}: {
  search: string;
  onCreate: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDF2E8] text-[#45652E]">
        <Users size={25} />
      </div>

      <h3 className="mt-5 font-[family-name:var(--font-plus-jakarta-sans)] text-base font-bold text-[#284615]">
        {search ? "No operators found" : "No operators yet"}
      </h3>

      <p className="mt-2 max-w-sm text-xs leading-6 text-[#929589]">
        {search
          ? "Try another name, email address, or search term."
          : "Create your first operator account to start managing collection operations."}
      </p>

      {!search && (
        <button
          type="button"
          onClick={onCreate}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
        >
          <Plus size={15} />
          Add operator
        </button>
      )}
    </div>
  );
}

function OperatorAvatar({ operator }: { operator: Operator }) {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E6EBDD] text-sm font-extrabold text-[#284615]">
      {operator.image ? (
        <img
          src={operator.image}
          alt={operator.name}
          className="h-full w-full object-cover"
        />
      ) : (
        getInitials(operator.name)
      )}
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-bold ${
        active
          ? "bg-[#EDF2E8] text-[#45652E]"
          : "bg-[#F1F0EA] text-[#85877B]"
      }`}
    >
      {active ? <ShieldCheck size={12} /> : <Ban size={12} />}
      {active ? "Active" : "Inactive"}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*                         CREATE / EDIT OPERATOR MODAL                       */
/* -------------------------------------------------------------------------- */

function OperatorModal({
  mode,
  operator,
  saving,
  serviceAreas,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  operator: Operator | null;
  saving: boolean;
  serviceAreas: ServiceArea[];
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    email: string;
    password: string;
    phone: string;
    serviceAreaIds: string[];
  }) => void;
}) {
  const [name, setName] = useState(operator?.name ?? "");
  const [email, setEmail] = useState(operator?.email ?? "");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState(operator?.phone ?? "");

  const [selectedServiceAreaIds, setSelectedServiceAreaIds] = useState<
    string[]
  >(
    operator?.serviceAreaIds ??
      operator?.serviceAreas?.map((area) => area.id) ??
      []
  );

  const [showPassword, setShowPassword] = useState(false);
  const [serviceAreaDropdownOpen, setServiceAreaDropdownOpen] =
    useState(false);

  const selectedServiceAreas = serviceAreas.filter((area) =>
    selectedServiceAreaIds.includes(area.id)
  );

  const toggleServiceArea = (areaId: string) => {
    setSelectedServiceAreaIds((current) =>
      current.includes(areaId)
        ? current.filter((id) => id !== areaId)
        : [...current, areaId]
    );
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter the operator's name.");
      return;
    }

    if (!email.trim()) {
      toast.error("Please enter an email address.");
      return;
    }

    if (mode === "create" && password.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    if (mode === "edit" && password.length > 0 && password.length < 8) {
      toast.error("New password must contain at least 8 characters.");
      return;
    }

    onSubmit({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone: phone.trim(),
      serviceAreaIds: selectedServiceAreaIds,
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/40 px-4 py-8 backdrop-blur-[2px]"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 15, scale: 0.97 }}
          transition={{ duration: 0.2 }}
          className="my-auto max-h-[calc(100dvh-4rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E8E6DC] bg-white shadow-2xl"
        >
          <div className="flex items-start justify-between border-b border-[#E8E6DC] px-6 py-5">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2E8] text-[#45652E]">
                {mode === "create" ? <Plus size={19} /> : <Pencil size={18} />}
              </div>

              <h2 className="mt-3 font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-extrabold text-[#284615]">
                {mode === "create" ? "Create an operator" : "Edit operator"}
              </h2>

              <p className="mt-1 text-xs leading-5 text-[#929589]">
                {mode === "create"
                  ? "Create a new account for your collection team."
                  : "Update the operator's account information."}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="Close modal"
              className="rounded-lg p-2 text-[#74796D] transition hover:bg-[#F5F4EF] hover:text-[#284615] disabled:opacity-50"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-6">
            <div>
              <label
                htmlFor="operator-name"
                className="mb-2 block text-xs font-bold text-[#556349]"
              >
                Full name <span className="text-[#B45309]">*</span>
              </label>

              <input
                id="operator-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter operator's full name"
                required
                maxLength={100}
                className="w-full rounded-xl border border-[#E3E5DA] bg-[#FAF9F4] px-4 py-3 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A0A496] focus:border-[#789064] focus:bg-white focus:ring-2 focus:ring-[#789064]/10"
              />
            </div>

            <div>
              <label
                htmlFor="operator-email"
                className="mb-2 block text-xs font-bold text-[#556349]"
              >
                Email address <span className="text-[#B45309]">*</span>
              </label>

              <input
                id="operator-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="operator@example.com"
                required
                maxLength={254}
                disabled={mode === "edit"}
                className="w-full rounded-xl border border-[#E3E5DA] bg-[#FAF9F4] px-4 py-3 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A0A496] focus:border-[#789064] focus:bg-white focus:ring-2 focus:ring-[#789064]/10 disabled:cursor-not-allowed disabled:opacity-65"
              />

              {mode === "edit" && (
                <p className="mt-1.5 text-[10px] text-[#929589]">
                  Email addresses cannot be changed here.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="operator-password"
                className="mb-2 block text-xs font-bold text-[#556349]"
              >
                {mode === "create" ? "Temporary password" : "New password"}{" "}
                {mode === "create" ? (
                  <span className="text-[#B45309]">*</span>
                ) : (
                  <span className="ml-1 font-normal text-[#A0A496]">
                    (optional)
                  </span>
                )}
              </label>

              <div className="relative">
                <input
                  id="operator-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={
                    mode === "create"
                      ? "At least 8 characters"
                      : "Leave blank to keep the current password"
                  }
                  required={mode === "create"}
                  minLength={mode === "create" || password ? 8 : undefined}
                  maxLength={128}
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-[#E3E5DA] bg-[#FAF9F4] px-4 py-3 pr-20 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A0A496] focus:border-[#789064] focus:bg-white focus:ring-2 focus:ring-[#789064]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#45652E] hover:text-[#284615]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <p className="mt-1.5 text-[10px] text-[#929589]">
                {mode === "create"
                  ? "The operator can use this password to sign in."
                  : "Enter a new password only if you want to change it. Minimum 8 characters."}
              </p>
            </div>

            <div>
              <label
                htmlFor="operator-phone"
                className="mb-2 block text-xs font-bold text-[#556349]"
              >
                Phone number
                <span className="ml-1 font-normal text-[#A0A496]">
                  (optional)
                </span>
              </label>

              <input
                id="operator-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Enter phone number"
                maxLength={25}
                className="w-full rounded-xl border border-[#E3E5DA] bg-[#FAF9F4] px-4 py-3 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A0A496] focus:border-[#789064] focus:bg-white focus:ring-2 focus:ring-[#789064]/10"
              />
            </div>

            {/* Assigned service areas multi-select dropdown */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label className="block text-xs font-bold text-[#556349]">
                  Assigned service areas
                </label>

                <span className="text-[10px] font-semibold text-[#929589]">
                  {selectedServiceAreaIds.length} selected
                </span>
              </div>

              <p className="mb-3 text-[10px] leading-5 text-[#929589]">
                Select the areas this operator is responsible for. Only active
                service areas are listed.
              </p>

              {serviceAreas.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D9DECF] bg-[#FAF9F4] px-4 py-4 text-xs leading-5 text-[#929589]">
                  No active service areas are available. Create or activate a
                  service area first.
                </div>
              ) : (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setServiceAreaDropdownOpen((current) => !current)
                    }
                    aria-expanded={serviceAreaDropdownOpen}
                    aria-haspopup="listbox"
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-[#FAF9F4] px-4 py-3 text-left text-xs transition ${
                      serviceAreaDropdownOpen
                        ? "border-[#789064] bg-white ring-2 ring-[#789064]/10"
                        : "border-[#E3E5DA] hover:border-[#C8D0BE]"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold text-[#556349]">
                        {selectedServiceAreaIds.length > 0
                          ? `${selectedServiceAreaIds.length} service area(s) selected`
                          : "Select service areas"}
                      </span>

                      <span className="mt-1 block text-[10px] text-[#929589]">
                        {selectedServiceAreaIds.length > 0
                          ? "Click to change your selection"
                          : "Choose one or more areas"}
                      </span>
                    </span>

                    <ChevronDown
                      size={17}
                      className={`shrink-0 text-[#74796D] transition-transform ${
                        serviceAreaDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {serviceAreaDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-0 right-0 top-full z-[100] mt-2 overflow-hidden rounded-xl border border-[#E3E5DA] bg-white shadow-xl"
                      >
                        <div className="flex items-center justify-between border-b border-[#F0EFE8] px-4 py-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#89917C]">
                            Available service areas
                          </p>

                          <button
                            type="button"
                            onClick={() =>
                              setSelectedServiceAreaIds(
                                selectedServiceAreaIds.length ===
                                  serviceAreas.length
                                  ? []
                                  : serviceAreas.map((area) => area.id)
                              )
                            }
                            className="text-[10px] font-bold text-[#45652E] transition hover:text-[#284615]"
                          >
                            {selectedServiceAreaIds.length ===
                            serviceAreas.length
                              ? "Clear all"
                              : "Select all"}
                          </button>
                        </div>

                        <div
                          role="listbox"
                          aria-multiselectable="true"
                          className="max-h-52 overflow-y-auto p-2"
                        >
                          {serviceAreas.map((area) => {
                            const checked = selectedServiceAreaIds.includes(
                              area.id
                            );

                            return (
                              <button
                                key={area.id}
                                type="button"
                                role="option"
                                aria-selected={checked}
                                onClick={() => toggleServiceArea(area.id)}
                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition ${
                                  checked
                                    ? "bg-[#EDF2E8]"
                                    : "hover:bg-[#FAF9F4]"
                                }`}
                              >
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                                    checked
                                      ? "border-[#45652E] bg-[#45652E] text-white"
                                      : "border-[#C9CEBF] bg-white"
                                  }`}
                                >
                                  {checked && <Check size={11} />}
                                </span>

                                <span className="min-w-0 flex-1">
                                  <span className="block text-xs font-bold text-[#284615]">
                                    {area.name}
                                  </span>

                                  <span className="mt-0.5 block text-[10px] text-[#929589]">
                                    {area.city}, {area.district}
                                  </span>
                                </span>

                                {checked && (
                                  <Check
                                    size={15}
                                    className="shrink-0 text-[#45652E]"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="border-t border-[#F0EFE8] px-3 py-2">
                          <button
                            type="button"
                            onClick={() => setServiceAreaDropdownOpen(false)}
                            className="w-full rounded-lg bg-[#284615] px-3 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#3F5E2A]"
                          >
                            Done
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {selectedServiceAreas.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {selectedServiceAreas.map((area) => (
                        <span
                          key={area.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9E2D0] bg-[#EDF2E8] py-1.5 pl-2.5 pr-1.5 text-[10px] font-semibold text-[#45652E]"
                        >
                          {area.name}

                          <button
                            type="button"
                            onClick={() => toggleServiceArea(area.id)}
                            aria-label={`Remove ${area.name}`}
                            className="rounded-md p-0.5 transition hover:bg-[#D9E2D0]"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-[#E8E6DC] pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-xl border border-[#E3E5DA] px-5 py-3 text-xs font-bold text-[#74796D] transition hover:bg-[#F7F7F2] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    {mode === "create" ? (
                      <Plus size={15} />
                    ) : (
                      <Check size={15} />
                    )}
                    {mode === "create" ? "Create operator" : "Save changes"}
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*                           DELETE CONFIRMATION                              */
/* -------------------------------------------------------------------------- */

function DeleteConfirmation({
  operator,
  deleting,
  onClose,
  onConfirm,
}: {
  operator: Operator;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 px-4 py-8 backdrop-blur-[2px]"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !deleting) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.97 }}
          className="w-full max-w-md rounded-2xl border border-[#E8E6DC] bg-white p-6 shadow-2xl"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FBF0EC] text-[#A34F38]">
            <Trash2 size={21} />
          </div>

          <h2 className="mt-5 font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-extrabold text-[#284615]">
            Delete operator?
          </h2>

          <p className="mt-2 text-sm leading-6 text-[#74796D]">
            You are about to delete{" "}
            <span className="font-bold text-[#284615]">{operator.name}</span>
            &apos;s operator account.
          </p>

          <p className="mt-3 rounded-xl bg-[#F7F1E9] px-4 py-3 text-xs leading-5 text-[#8A4A18]">
            Operators with assigned collection request history cannot be
            deleted. Deactivate the account instead to preserve operational
            records.
          </p>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              className="rounded-xl border border-[#E3E5DA] px-5 py-3 text-xs font-bold text-[#74796D] transition hover:bg-[#F7F7F2] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={deleting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A34F38] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#873C29] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {deleting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 size={15} />
                  Delete operator
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*                           ADMIN OPERATORS PAGE                              */
/* -------------------------------------------------------------------------- */

export default function AdminOperatorsPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);

  const [loading, setLoading] = useState(true);
  const [operatorsLoading, setOperatorsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [selectedOperator, setSelectedOperator] =
    useState<Operator | null>(null);
  const [operatorToDelete, setOperatorToDelete] =
    useState<Operator | null>(null);

  /* ------------------------------ Load profile ----------------------------- */

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await authenticatedFetch("/api/users/me");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to retrieve your account information.");
      }

      const result: ProfileResponse = await response.json();

      if (!result.success || !result.data) {
        throw new Error(
          result.message || "Unable to retrieve your account information."
        );
      }

      if (result.data.role !== "admin") {
        toast.error("You do not have permission to access this page.");

        router.replace(
          result.data.role === "operator"
            ? "/operator/dashboard"
            : "/customer/dashboard"
        );
        return;
      }

      setProfile(result.data);
    } catch (err) {
      console.error("Admin operators profile error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your account."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  /* ---------------------------- Load service areas ------------------------- */

  const loadServiceAreas = useCallback(async () => {
    try {
      const API_URL =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

      // This endpoint is public, so it does not need a Better Auth token.
      const response = await fetch(`${API_URL}/api/service-areas/active`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const responseText = await response.text();
      let result: ServiceAreasResponse;

      try {
        result = JSON.parse(responseText) as ServiceAreasResponse;
      } catch {
        console.error("Invalid service areas API response:", responseText);
        throw new Error(
          `Service areas API returned an invalid response (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        console.error("Service areas API error:", {
          status: response.status,
          response: result,
        });

        throw new Error(
          result.message ||
            `Unable to load service areas (HTTP ${response.status}).`
        );
      }

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || "Invalid service areas response.");
      }

      setServiceAreas(
        result.data
          .map((area) => ({
            id: area.id ?? area._id ?? "",
            name: area.name,
            city: area.city,
            district: area.district,
          }))
          .filter((area) => area.id)
      );
    } catch (err) {
      console.error("Service area loading error:", err);

      toast.error(
        err instanceof Error ? err.message : "Unable to load service areas."
      );
    }
  }, []);

  /* ----------------------------- Load operators --------------------------- */

  const loadOperators = useCallback(async () => {
    try {
      setOperatorsLoading(true);
      setError("");

      const response = await authenticatedFetch("/api/operators");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        throw new Error("You do not have Admin permission.");
      }

      if (!response.ok) {
        throw new Error("Unable to load operator accounts.");
      }

      const result: OperatorsResponse = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error(
          result.message || "Unable to retrieve operator accounts."
        );
      }

      setOperators(
        result.data.map((operator) => ({
          ...operator,
          serviceAreaIds: (operator.serviceAreaIds ?? []).map(String),
          serviceAreas: (operator.serviceAreas ?? [])
            .map((area) => ({
              ...area,
              id:
                area.id ||
                (area as ServiceArea & { _id?: string })._id ||
                "",
            }))
            .filter((area) => area.id),
        }))
      );
    } catch (err) {
      console.error("Operator loading error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading operators."
      );
    } finally {
      setOperatorsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (profile?.role === "admin") {
      void loadOperators();
      void loadServiceAreas();
    }
  }, [profile, loadOperators, loadServiceAreas]);

  /* ------------------------------ Filter data ------------------------------ */

  const filteredOperators = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return operators.filter((operator) => {
      const matchesSearch =
        !normalizedSearch ||
        operator.name.toLowerCase().includes(normalizedSearch) ||
        operator.email.toLowerCase().includes(normalizedSearch) ||
        (operator.phone ?? "").toLowerCase().includes(normalizedSearch) ||
        (operator.serviceAreas ?? []).some((area) =>
          `${area.name} ${area.city} ${area.district}`
            .toLowerCase()
            .includes(normalizedSearch)
        );

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && operator.isActive !== false) ||
        (statusFilter === "inactive" && operator.isActive === false);

      return matchesSearch && matchesStatus;
    });
  }, [operators, search, statusFilter]);

  const activeCount = operators.filter(
    (operator) => operator.isActive !== false
  ).length;

  const inactiveCount = operators.length - activeCount;

  /* ----------------------------- Modal handlers --------------------------- */

  const openCreateModal = () => {
    setSelectedOperator(null);
    setModalMode("create");
  };

  const openEditModal = (operator: Operator) => {
    setSelectedOperator(operator);
    setModalMode("edit");
  };

  const closeOperatorModal = () => {
    if (saving) return;
    setModalMode(null);
    setSelectedOperator(null);
  };

  /* ----------------------------- Save operator ---------------------------- */

  const handleOperatorSubmit = async (values: {
    name: string;
    email: string;
    password: string;
    phone: string;
    serviceAreaIds: string[];
  }) => {
    try {
      setSaving(true);

      const isCreating = modalMode === "create";

      const url = isCreating
        ? "/api/operators"
        : `/api/operators/${selectedOperator?.id}`;

      const method = isCreating ? "POST" : "PATCH";

      const body = isCreating
        ? {
            name: values.name,
            email: values.email,
            password: values.password,
            phone: values.phone || undefined,
            serviceAreaIds: values.serviceAreaIds,
          }
        : {
            name: values.name,
            phone: values.phone,
            serviceAreaIds: values.serviceAreaIds,
            ...(values.password ? { password: values.password } : {}),
          };

      const response = await authenticatedFetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const result: OperatorResponse = await response.json();

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            (isCreating
              ? "Unable to create the operator."
              : "Unable to update the operator.")
        );
      }

      toast.success(
        isCreating
          ? "Operator account created successfully."
          : values.password
            ? "Operator details and password updated successfully."
            : "Operator details updated successfully."
      );

      setModalMode(null);
      setSelectedOperator(null);

      await loadOperators();
    } catch (err) {
      console.error("Operator save error:", err);

      toast.error(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  /* --------------------------- Toggle operator status --------------------- */

  const handleToggleStatus = async (operator: Operator) => {
    const nextStatus = operator.isActive === false;

    try {
      const response = await authenticatedFetch(
        `/api/operators/${operator.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ isActive: nextStatus }),
        }
      );

      const result: OperatorResponse = await response.json();

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update operator status.");
      }

      setOperators((current) =>
        current.map((item) =>
          item.id === operator.id ? { ...item, isActive: nextStatus } : item
        )
      );

      toast.success(
        nextStatus
          ? "Operator account activated."
          : "Operator account deactivated."
      );
    } catch (err) {
      console.error("Operator status update error:", err);

      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to update operator status."
      );
    }
  };

  /* ----------------------------- Delete operator -------------------------- */

  const handleDeleteOperator = async () => {
    if (!operatorToDelete) return;

    try {
      setDeleting(true);

      const response = await authenticatedFetch(
        `/api/operators/${operatorToDelete.id}`,
        { method: "DELETE" }
      );

      const result: OperatorResponse = await response.json();

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (response.status === 409) {
        throw new Error(
          result.message ||
            "This operator has assigned collection history and cannot be deleted. Deactivate the account instead."
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to delete this operator.");
      }

      setOperators((current) =>
        current.filter((item) => item.id !== operatorToDelete.id)
      );

      toast.success("Operator account deleted successfully.");
      setOperatorToDelete(null);
    } catch (err) {
      console.error("Operator deletion error:", err);

      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to delete this operator."
      );
    } finally {
      setDeleting(false);
    }
  };

  /* --------------------------------- Logout -------------------------------- */

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      toast.success("You have been logged out.");
      router.replace("/login");
    } catch {
      toast.error("Unable to log out. Please try again.");
    }
  };

  /* -------------------------------- Loading -------------------------------- */

  if (loading) return <PageSkeleton />;

  if (error && !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F4] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8E6DC] bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F3EC] text-[#284615]">
            <ShieldCheck size={27} />
          </div>

          <h1 className="mt-6 font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-bold text-[#1B1C19]">
            Unable to load operators
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#74796D]">{error}</p>

          <button
            type="button"
            onClick={() => void loadProfile()}
            className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
          >
            Try again
            <ArrowRight size={16} />
          </button>

          <button
            type="button"
            onClick={() => router.replace("/login")}
            className="mt-4 block w-full text-sm font-medium text-[#556349] transition hover:text-[#284615]"
          >
            Back to login
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return <PageSkeleton />;

  const firstName = profile.name.trim().split(/\s+/)[0] || "Admin";

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#1B1C19]">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[270px] shrink-0 flex-col overflow-hidden border-r border-[#E8E6DC] bg-white px-5 py-5 lg:flex">
          {/* Fixed logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 px-1">
            <Image
              src="/images/ecocycle-logo.png"
              alt="EcoCycle logo"
              width={38}
              height={38}
              priority
              className="h-9 w-9 shrink-0 object-contain"
            />
            <span className="font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-extrabold tracking-tight text-[#284615]">
              EcoCycle
            </span>
          </Link>

          {/* Fixed workspace heading */}
          <div className="mt-8 shrink-0">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A0A496]">
              ADMIN WORKSPACE
            </p>
          </div>

          {/* Only navigation menu scrolls */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
            <SidebarNavigation pathname={pathname} />
          </div>

          {/* Fixed promotion panel */}
          <div className="mt-auto shrink-0 pt-4">
            <SidebarPromotion />
          </div>
        </aside>

        {/* Mobile sidebar */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.button
                type="button"
                aria-label="Close navigation menu"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 z-40 bg-black/40 lg:hidden"
              />

              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ duration: 0.25 }}
                className="fixed inset-y-0 left-0 z-50 flex w-[270px] max-w-[85vw] flex-col overflow-hidden border-r border-[#E8E6DC] bg-white px-5 py-5 shadow-2xl lg:hidden"
              >
                {/* Fixed logo and close button */}
                <div className="flex shrink-0 items-center justify-between">
                  <Link
                    href="/"
                    className="flex items-center gap-2.5"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Image
                      src="/images/ecocycle-logo.png"
                      alt="EcoCycle logo"
                      width={38}
                      height={38}
                      priority
                      className="h-9 w-9 object-contain"
                    />
                    <span className="font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-extrabold tracking-tight text-[#284615]">
                      EcoCycle
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="rounded-lg p-2 text-[#62685A] transition hover:bg-[#F5F4EF]"
                  >
                    <X size={21} />
                  </button>
                </div>

                {/* Fixed workspace heading */}
                <div className="mt-8 shrink-0">
                  <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A0A496]">
                    ADMIN WORKSPACE
                  </p>
                </div>

                {/* Only navigation menu scrolls */}
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
                  <SidebarNavigation
                    pathname={pathname}
                    onNavigate={() => setMobileMenuOpen(false)}
                  />
                </div>

                {/* Fixed promotion panel */}
                <div className="mt-auto shrink-0 pt-4">
                  <SidebarPromotion />
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          {/* Header */}
          <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-[#E8E6DC] bg-[#FAF9F4]/95 px-5 backdrop-blur-md md:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-xl p-2 text-[#284615] transition hover:bg-[#EDEFE8] lg:hidden"
              >
                <Menu size={22} />
              </button>

              <div>
                <p className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                  Operator Management
                </p>
                <p className="hidden text-xs text-[#929589] sm:block">
                  Manage your EcoCycle collection team
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(!notificationsOpen);
                    setProfileMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  aria-expanded={notificationsOpen}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E6DC] bg-white text-[#556349] transition hover:border-[#C8D0BE] hover:text-[#284615]"
                >
                  <Bell size={18} />
                </button>

                <AnimatePresence>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-14 z-50 w-[min(320px,calc(100vw-40px))] rounded-2xl border border-[#E8E6DC] bg-white p-4 shadow-xl"
                    >
                      <h3 className="font-bold text-[#1B1C19]">
                        Notifications
                      </h3>
                      <div className="py-8 text-center">
                        <Bell size={25} className="mx-auto text-[#A3A797]" />
                        <p className="mt-3 text-sm font-semibold text-[#556349]">
                          Notification center
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#929589]">
                          Notifications will appear here once the notification
                          service is connected.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Admin profile */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(!profileMenuOpen);
                    setNotificationsOpen(false);
                  }}
                  aria-expanded={profileMenuOpen}
                  aria-label="Open admin profile menu"
                  className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-[#F0EFE8] sm:gap-3"
                >
                  <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#E6EBDD] text-xs font-bold text-[#284615]">
                    {profile.image ? (
                      <img
                        src={profile.image}
                        alt={profile.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(profile.name)
                    )}
                  </div>

                  <div className="hidden text-left sm:block">
                    <p className="max-w-[130px] truncate text-xs font-bold text-[#1B1C19]">
                      {profile.name}
                    </p>
                    <p className="text-[10px] text-[#74796D]">
                      Administrator
                    </p>
                  </div>

                  <ChevronDown
                    size={15}
                    className="hidden text-[#74796D] sm:block"
                  />
                </button>

                <AnimatePresence>
                  {profileMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-14 z-50 w-56 rounded-2xl border border-[#E8E6DC] bg-white p-2 shadow-xl"
                    >
                      <div className="border-b border-[#F0EFE8] px-3 py-3">
                        <p className="truncate text-sm font-bold text-[#1B1C19]">
                          {profile.name}
                        </p>
                        <p className="truncate text-xs text-[#74796D]">
                          {profile.email}
                        </p>
                        <span className="mt-2 inline-flex rounded-full bg-[#EDF2E8] px-2.5 py-1 text-[10px] font-bold text-[#45652E]">
                          Administrator
                        </span>
                      </div>

                      <Link
                        href="/admin/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#556349] transition hover:bg-[#F5F4EF] hover:text-[#284615]"
                      >
                        <UserRound size={16} />
                        My Profile
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#9A4B35] transition hover:bg-[#FBF0EC]"
                      >
                        <LogOut size={16} />
                        Log out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] space-y-8 px-5 py-7 md:px-8 md:py-9">
            {/* Welcome section */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45 }}
              className="relative isolate overflow-hidden rounded-[24px] bg-[#284615] px-6 py-7 text-white sm:px-9 sm:py-9"
            >
              <div className="pointer-events-none absolute -right-16 -top-28 -z-10 h-80 w-80 rounded-full border-[42px] border-white/[0.055]" />
              <div className="pointer-events-none absolute -bottom-40 right-[25%] -z-10 h-72 w-72 rounded-full bg-white/[0.035]" />

              <div className="relative">
                <div className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D8E5CC]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B7CE9E]" />
                  EcoCycle team management
                </div>

                <h1 className="font-[family-name:var(--font-plus-jakarta-sans)] text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[40px]">
                  Build your collection team, {firstName}.
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-7 text-white/75">
                  Create operator accounts, manage team access, and keep your
                  waste collection operations organized.
                </p>
              </div>

              <div className="relative mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/15 pt-5 text-[11px] font-medium text-white/65">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={14} />
                  Admin-controlled access
                </span>
                <span className="flex items-center gap-2">
                  <Users size={14} />
                  Operator account management
                </span>
              </div>
            </motion.section>

            {/* Statistics */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45, delay: 0.06 }}
            >
              <div className="mb-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-[#89917C]">
                  TEAM OVERVIEW
                </p>
                <h2 className="mt-1.5 font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-bold tracking-tight text-[#1B1C19] sm:text-2xl">
                  Operator statistics
                </h2>
                <p className="mt-1.5 text-sm text-[#74796D]">
                  An overview of your registered collection team.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  {
                    label: "Total operators",
                    value: operators.length,
                    icon: Users,
                    description: "All registered operators",
                  },
                  {
                    label: "Active operators",
                    value: activeCount,
                    icon: ShieldCheck,
                    description: "Accounts with access",
                  },
                  {
                    label: "Inactive operators",
                    value: inactiveCount,
                    icon: Ban,
                    description: "Deactivated accounts",
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="group rounded-xl border border-[#E8E6DC] bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5DDCA] hover:shadow-[0_5px_18px_rgba(40,70,21,0.06)]"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F3EC] text-[#45652E] transition-colors group-hover:bg-[#E6EBDD]">
                        <Icon size={17} />
                      </div>
                      <p className="mt-3 text-[11px] font-semibold text-[#74796D]">
                        {item.label}
                      </p>
                      <p className="mt-1 font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-extrabold tracking-tight text-[#284615]">
                        {item.value}
                      </p>
                      <p className="mt-1 text-[10px] text-[#A0A496]">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </motion.section>

            {/* Operator management */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45, delay: 0.12 }}
            >
              <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-[#89917C]">
                    TEAM DIRECTORY
                  </p>
                  <h2 className="mt-1.5 font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-bold tracking-tight text-[#1B1C19] sm:text-2xl">
                    Manage operators
                  </h2>
                  <p className="mt-1.5 text-sm text-[#74796D]">
                    View, create, update, and manage operator accounts.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                >
                  <Plus size={16} />
                  Add operator
                </button>
              </div>

              {/* Search and status dropdown */}
              <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#E8E6DC] bg-white p-4 sm:flex-row sm:items-center">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929589]"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by name, email, or phone..."
                    className="w-full rounded-xl border border-[#E3E5DA] bg-[#FAF9F4] py-3 pl-10 pr-4 text-xs text-[#1B1C19] outline-none transition placeholder:text-[#A0A496] focus:border-[#789064] focus:bg-white focus:ring-2 focus:ring-[#789064]/10"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(
                        event.target.value as "all" | "active" | "inactive"
                      )
                    }
                    aria-label="Filter operators by status"
                    className="min-w-36 flex-1 cursor-pointer appearance-none rounded-xl border border-[#E3E5DA] bg-[#FAF9F4] px-4 py-3 text-xs font-semibold text-[#556349] outline-none transition focus:border-[#789064] focus:bg-white focus:ring-2 focus:ring-[#789064]/10 sm:flex-none"
                  >
                    <option value="all">All operators</option>
                    <option value="active">Active operators</option>
                    <option value="inactive">Inactive operators</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => void loadOperators()}
                    disabled={operatorsLoading}
                    aria-label="Refresh operators"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E3E5DA] text-[#556349] transition hover:bg-[#EDF2E8] disabled:opacity-50"
                  >
                    <Activity
                      size={16}
                      className={operatorsLoading ? "animate-spin" : ""}
                    />
                  </button>
                </div>
              </div>

              {/* Error message */}
              {error && profile && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-l-2 border-[#B45309] bg-[#F7F1E9] px-4 py-3">
                  <p className="text-sm text-[#8A4A18]">{error}</p>
                  <button
                    type="button"
                    onClick={() => void loadOperators()}
                    className="text-xs font-bold text-[#8A4A18] underline"
                  >
                    Try again
                  </button>
                </div>
              )}

              {/* Operator directory */}
              <div className="overflow-hidden rounded-2xl border border-[#E8E6DC] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E6DC] px-5 py-4">
                  <div>
                    <h3 className="font-[family-name:var(--font-plus-jakarta-sans)] text-sm font-bold text-[#284615]">
                      Operator directory
                    </h3>
                    <p className="mt-1 text-[10px] text-[#929589]">
                      {filteredOperators.length} of {operators.length} operators
                      displayed
                    </p>
                  </div>

                  <span className="rounded-lg bg-[#F1F3EC] px-3 py-2 text-[10px] font-bold text-[#556349]">
                    {statusFilter === "all"
                      ? "All accounts"
                      : `${statusFilter.charAt(0).toUpperCase()}${statusFilter.slice(1)} accounts`}
                  </span>
                </div>

                {operatorsLoading && operators.length === 0 ? (
                  <div className="space-y-4 p-6">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <div
                        key={index}
                        className="flex animate-pulse items-center gap-4"
                      >
                        <div className="h-11 w-11 rounded-xl bg-[#E9E8DF]" />
                        <div className="flex-1 space-y-2">
                          <div className="h-3 w-40 rounded bg-[#E9E8DF]" />
                          <div className="h-2.5 w-56 max-w-full rounded bg-[#E9E8DF]" />
                        </div>
                        <div className="h-7 w-16 rounded-full bg-[#E9E8DF]" />
                      </div>
                    ))}
                  </div>
                ) : filteredOperators.length === 0 ? (
                  <EmptyState
                    search={search || statusFilter !== "all" ? "filtered" : ""}
                    onCreate={openCreateModal}
                  />
                ) : (
                  <>
                    {/* Desktop table */}
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full min-w-[940px] text-left">
                        <thead>
                          <tr className="border-b border-[#E8E6DC] bg-[#FAF9F4]">
                            <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#89917C]">
                              Operator
                            </th>
                            <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#89917C]">
                              Contact
                            </th>
                            <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#89917C]">
                              Service areas
                            </th>
                            <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#89917C]">
                              Joined
                            </th>
                            <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#89917C]">
                              Status
                            </th>
                            <th className="px-5 py-4 text-right text-[10px] font-bold uppercase tracking-wider text-[#89917C]">
                              Actions
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-[#F0EFE8]">
                          {filteredOperators.map((operator) => (
                            <tr
                              key={operator.id}
                              className="transition hover:bg-[#FAF9F4]/70"
                            >
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <OperatorAvatar operator={operator} />
                                  <div className="min-w-0">
                                    <p className="max-w-[190px] truncate text-xs font-bold text-[#284615]">
                                      {operator.name}
                                    </p>
                                    <p className="mt-1 text-[10px] text-[#929589]">
                                      Collection Operator
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="px-5 py-4">
                                <p className="max-w-[210px] truncate text-xs font-semibold text-[#556349]">
                                  {operator.email}
                                </p>
                                <p className="mt-1 text-[10px] text-[#929589]">
                                  {operator.phone || "No phone provided"}
                                </p>
                              </td>

                              <td className="max-w-[230px] px-5 py-4">
                                {operator.serviceAreas?.length ? (
                                  <div className="flex max-w-[220px] flex-wrap gap-1.5">
                                    {operator.serviceAreas.map((area) => (
                                      <span
                                        key={area.id}
                                        title={`${area.name} — ${area.city}, ${area.district}`}
                                        className="rounded-md bg-[#EDF2E8] px-2 py-1 text-[9px] font-semibold text-[#45652E]"
                                      >
                                        {area.name}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-[#A0A496]">
                                    No areas assigned
                                  </span>
                                )}
                              </td>

                              <td className="px-5 py-4 text-xs font-medium text-[#74796D]">
                                {formatDate(operator.createdAt)}
                              </td>

                              <td className="px-5 py-4">
                                <StatusBadge
                                  active={operator.isActive !== false}
                                />
                              </td>

                              <td className="px-5 py-4">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(operator)}
                                    title="Edit operator"
                                    aria-label={`Edit ${operator.name}`}
                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#556349] transition hover:bg-[#EDF2E8] hover:text-[#284615]"
                                  >
                                    <Pencil size={15} />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleToggleStatus(operator)
                                    }
                                    title={
                                      operator.isActive !== false
                                        ? "Deactivate operator"
                                        : "Activate operator"
                                    }
                                    aria-label={
                                      operator.isActive !== false
                                        ? `Deactivate ${operator.name}`
                                        : `Activate ${operator.name}`
                                    }
                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#556349] transition hover:bg-[#EDF2E8] hover:text-[#284615]"
                                  >
                                    {operator.isActive !== false ? (
                                      <Ban size={16} />
                                    ) : (
                                      <ShieldCheck size={16} />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOperatorToDelete(operator)
                                    }
                                    title="Delete operator"
                                    aria-label={`Delete ${operator.name}`}
                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A34F38] transition hover:bg-[#FBF0EC]"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile cards */}
                    <div className="divide-y divide-[#F0EFE8] md:hidden">
                      {filteredOperators.map((operator) => (
                        <div key={operator.id} className="p-4">
                          <div className="flex items-start gap-3">
                            <OperatorAvatar operator={operator} />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="min-w-0 flex-1 truncate text-sm font-bold text-[#284615]">
                                  {operator.name}
                                </p>
                                <StatusBadge
                                  active={operator.isActive !== false}
                                />
                              </div>

                              <p className="mt-1 break-all text-[11px] text-[#74796D]">
                                {operator.email}
                              </p>
                              <p className="mt-1 text-[10px] text-[#929589]">
                                {operator.phone || "No phone provided"}
                              </p>

                              <div className="mt-2">
                                <p className="mb-1 text-[9px] font-bold uppercase tracking-wide text-[#929589]">
                                  Service areas
                                </p>

                                {operator.serviceAreas?.length ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {operator.serviceAreas.map((area) => (
                                      <span
                                        key={area.id}
                                        className="rounded-md bg-[#EDF2E8] px-2 py-1 text-[9px] font-semibold text-[#45652E]"
                                      >
                                        {area.name}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-[10px] text-[#A0A496]">
                                    No areas assigned
                                  </p>
                                )}
                              </div>

                              <p className="mt-2 text-[10px] text-[#929589]">
                                Joined {formatDate(operator.createdAt)}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F0EFE8] pt-3">
                            <button
                              type="button"
                              onClick={() => openEditModal(operator)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EDF2E8] px-3 py-2 text-[10px] font-bold text-[#45652E] transition hover:bg-[#E6EBDD]"
                            >
                              <Pencil size={13} />
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleToggleStatus(operator)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F4EF] px-3 py-2 text-[10px] font-bold text-[#556349] transition hover:bg-[#EDEFE8]"
                            >
                              {operator.isActive !== false ? (
                                <Ban size={13} />
                              ) : (
                                <ShieldCheck size={13} />
                              )}
                              {operator.isActive !== false
                                ? "Deactivate"
                                : "Activate"}
                            </button>

                            <button
                              type="button"
                              onClick={() => setOperatorToDelete(operator)}
                              aria-label={`Delete ${operator.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FBF0EC] text-[#A34F38] transition hover:bg-[#F6E2DB]"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </motion.section>

            {/* Information section */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.4, delay: 0.2 }}
              className="flex flex-col justify-between gap-5 border-t border-[#E4E5DA] py-7 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6EBDD] text-[#45652E]">
                  <ShieldCheck size={20} />
                </div>

                <div>
                  <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-sm font-bold text-[#284615]">
                    Secure operator management
                  </h2>
                  <p className="mt-1 max-w-xl text-xs leading-5 text-[#74796D]">
                    Only administrators can create and manage operator
                    accounts. Operators with collection history should be
                    deactivated rather than deleted.
                  </p>
                </div>
              </div>

              <Link
                href="/admin/dashboard"
                className="inline-flex shrink-0 items-center gap-2 text-xs font-bold text-[#45652E] transition hover:gap-3 hover:text-[#284615]"
              >
                Back to overview
                <ArrowRight size={15} />
              </Link>
            </motion.section>

         <footer className="grid grid-cols-1 items-center gap-3 border-t border-[#E8E6DC] pb-3 pt-5 text-center text-[11px] font-normal text-[#929589] sm:grid-cols-3">
  <div className="hidden sm:block" />

  <p className="text-center">
    © {new Date().getFullYear()} EcoCycle. Building a cleaner tomorrow,
    together.
  </p>

  <div className="flex justify-center sm:justify-end">
    <Link
      href="/"
      className="text-[11px] font-normal text-[#929589] transition-colors hover:text-[#556349]"
    >
      Public Website
    </Link>
  </div>
</footer>
          </div>
        </main>
      </div>

      {/* Create / Edit modal */}
      {modalMode && (
        <OperatorModal
          mode={modalMode}
          operator={selectedOperator}
          saving={saving}
          serviceAreas={serviceAreas}
          onClose={closeOperatorModal}
          onSubmit={handleOperatorSubmit}
        />
      )}

      {/* Delete confirmation */}
      {operatorToDelete && (
        <DeleteConfirmation
          operator={operatorToDelete}
          deleting={deleting}
          onClose={() => {
            if (!deleting) setOperatorToDelete(null);
          }}
          onConfirm={() => void handleDeleteOperator()}
        />
      )}
    </div>
  );
}