"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Edit3,
  Filter,
  Globe,
  ImagePlus,
  Leaf,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Recycle,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UploadCloud,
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
  role?: string;
  image?: string | null;
}

interface Category {
  _id: string;
  name: string;
  description: string;
  image: string;
  acceptedWaste: string[];
  pricePerKg?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface CategoryForm {
  name: string;
  description: string;
  image: string;
  acceptedWaste: string[];
  pricePerKg: string;
  isActive: boolean;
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

const emptyForm: CategoryForm = {
  name: "",
  description: "",
  image: "",
  acceptedWaste: [],
  pricePerKg: "",
  isActive: true,
};

const acceptedWasteOptions = [
  "Plastic bottles",
  "Plastic containers",
  "Paper",
  "Cardboard",
  "Newspapers",
  "Glass bottles",
  "Glass jars",
  "Metal cans",
  "Aluminium",
  "Steel",
  "Electronic devices",
  "Batteries",
  "Food scraps",
  "Garden waste",
  "Textiles",
  "Clothing",
  "Wood",
  "Other recyclable materials",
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

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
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
        <aside className="hidden w-[270px] shrink-0 border-r border-[#E8E6DC] bg-white p-5 lg:block">
          <div className="h-10 w-36 rounded-lg bg-[#E9E8DF]" />
          <div className="mt-12 h-3 w-24 rounded bg-[#E9E8DF]" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="h-10 rounded-lg bg-[#E9E8DF]" />
            ))}
          </div>
          <div className="mt-16 h-32 rounded-xl bg-[#E9E8DF]" />
        </aside>
        <main className="min-w-0 flex-1 p-5 md:p-9">
          <div className="h-12 rounded-xl bg-[#E9E8DF]" />
          <div className="mt-8 h-48 rounded-3xl bg-[#E9E8DF]" />
          <div className="mt-8 h-20 rounded-2xl bg-[#E9E8DF]" />
          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-72 rounded-2xl bg-[#E9E8DF]" />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <div className="group rounded-2xl border border-[#E8E6DC] bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#D5DDCA] hover:shadow-[0_8px_24px_rgba(40,70,21,0.06)] sm:p-5">
      <div className="flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F3EC] text-[#45652E] transition-colors group-hover:bg-[#E6EBDD]">
          <Icon size={19} />
        </div>
        <span className="rounded-full bg-[#F5F4EF] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#89917C]">
          Categories
        </span>
      </div>
      <p className="mt-4 text-xs font-semibold text-[#74796D]">{label}</p>
      <p className="mt-1 font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-extrabold tracking-tight text-[#284615]">
        {value}
      </p>
      <p className="mt-1 text-[10px] text-[#A0A496]">{description}</p>
    </div>
  );
}

function CategoryModal({
  open,
  editing,
  form,
  saving,
  uploading,
  onClose,
  onSubmit,
  onChange,
  onImageUpload,
  onToggleWaste,
}: {
  open: boolean;
  editing: boolean;
  form: CategoryForm;
  saving: boolean;
  uploading: boolean;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onChange: (field: keyof CategoryForm, value: string | boolean) => void;
  onImageUpload: (file: File) => void;
  onToggleWaste: (value: string) => void;
}) {
  const [customWaste, setCustomWaste] = useState("");

  useEffect(() => {
    if (open) setCustomWaste("");
  }, [open]);

  const addCustomWaste = () => {
    const value = customWaste.trim();

    if (!value) return;

    if (
      form.acceptedWaste.some(
        (item) => item.toLowerCase() === value.toLowerCase()
      )
    ) {
      toast.error("This accepted waste type has already been added.");
      return;
    }

    onToggleWaste(value);
    setCustomWaste("");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#17220F]/55 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="my-auto w-full max-w-2xl overflow-hidden rounded-[24px] border border-[#E8E6DC] bg-white shadow-2xl"
          >
            <div className="relative overflow-hidden bg-[#284615] px-5 py-6 text-white sm:px-7">
              <div className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full border-[24px] border-white/[0.06]" />
              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.2em] text-[#D8E5CC]">
                    <Leaf size={13} />
                    Category management
                  </span>
                  <h2 className="mt-2 font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-extrabold sm:text-2xl">
                    {editing ? "Update category" : "Create a category"}
                  </h2>
                  <p className="mt-1.5 max-w-md text-xs leading-5 text-white/70">
                    Keep category information accurate for customers and
                    collection operations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close category form"
                  className="relative rounded-xl border border-white/15 p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            <form
              onSubmit={onSubmit}
              className="max-h-[75vh] space-y-5 overflow-y-auto p-5 sm:p-7"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-xs font-bold text-[#46513C]">
                    Category name <span className="text-[#B45309]">*</span>
                  </label>
                  <input
                    value={form.name}
                    onChange={(event) => onChange("name", event.target.value)}
                    placeholder="e.g. Plastic Waste"
                    required
                    maxLength={80}
                    className="w-full rounded-xl border border-[#E3E5DA] bg-[#FAF9F4] px-4 py-3 text-sm text-[#284615] outline-none transition placeholder:text-[#A5A99B] focus:border-[#789064] focus:bg-white focus:ring-2 focus:ring-[#789064]/10"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-xs font-bold text-[#46513C]">
                    Description <span className="text-[#B45309]">*</span>
                  </label>
                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      onChange("description", event.target.value)
                    }
                    placeholder="Explain what this category includes and how it should be handled..."
                    required
                    maxLength={1000}
                    rows={3}
                    className="w-full resize-y rounded-xl border border-[#E3E5DA] bg-[#FAF9F4] px-4 py-3 text-sm leading-6 text-[#284615] outline-none transition placeholder:text-[#A5A99B] focus:border-[#789064] focus:bg-white focus:ring-2 focus:ring-[#789064]/10"
                  />
                  <p className="mt-1 text-right text-[10px] text-[#A0A496]">
                    {form.description.length}/1000
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-xs font-bold text-[#46513C]">
                    Category image <span className="text-[#B45309]">*</span>
                  </label>

                  <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
                    <label className="flex min-h-[145px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D9DFD0] bg-[#FAF9F4] px-5 py-6 text-center transition hover:border-[#789064] hover:bg-[#F4F6EF]">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        className="sr-only"
                        disabled={uploading}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) onImageUpload(file);
                          event.currentTarget.value = "";
                        }}
                      />
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6EBDD] text-[#45652E]">
                        {uploading ? (
                          <Loader2 size={21} className="animate-spin" />
                        ) : (
                          <UploadCloud size={21} />
                        )}
                      </div>
                      <p className="mt-3 text-xs font-bold text-[#45652E]">
                        {uploading ? "Uploading image..." : "Choose an image"}
                      </p>
                      <p className="mt-1 text-[10px] leading-5 text-[#929589]">
                        JPG, PNG, WebP or AVIF · Maximum 5 MB
                      </p>
                    </label>

                    <div className="flex min-h-[145px] items-center justify-center overflow-hidden rounded-2xl border border-[#E8E6DC] bg-[#F5F4EF]">
                      {form.image ? (
                        <img
                          src={form.image}
                          alt="Category preview"
                          className="h-full max-h-[180px] w-full object-cover"
                        />
                      ) : (
                        <div className="px-3 text-center text-[#A0A496]">
                          <ImagePlus size={25} className="mx-auto" />
                          <p className="mt-2 text-[10px] font-medium">
                            Image preview
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  {!form.image && (
                    <p className="mt-2 text-[10px] text-[#A45B36]">
                      Please upload a category image before saving.
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label className="text-xs font-bold text-[#46513C]">
                      Accepted waste types{" "}
                      <span className="text-[#B45309]">*</span>
                    </label>
                    <span className="text-[10px] text-[#929589]">
                      {form.acceptedWaste.length} selected
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] p-3 sm:grid-cols-2">
                    {acceptedWasteOptions.map((option) => {
                      const checked = form.acceptedWaste.includes(option);

                      return (
                        <label
                          key={option}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition ${
                            checked
                              ? "bg-[#E8EEDF] font-semibold text-[#284615]"
                              : "text-[#74796D] hover:bg-white"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleWaste(option)}
                            className="h-4 w-4 accent-[#45652E]"
                          />
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      value={customWaste}
                      onChange={(event) => setCustomWaste(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addCustomWaste();
                        }
                      }}
                      placeholder="Add another accepted waste type..."
                      maxLength={60}
                      className="min-w-0 flex-1 rounded-xl border border-[#E3E5DA] bg-white px-3.5 py-2.5 text-xs text-[#284615] outline-none focus:border-[#789064]"
                    />
                    <button
                      type="button"
                      onClick={addCustomWaste}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D9DFD0] px-4 py-2.5 text-xs font-bold text-[#45652E] transition hover:bg-[#EDF2E8]"
                    >
                      <Plus size={14} />
                      Add type
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold text-[#46513C]">
                    Price per kg (USD){" "}
                    <span className="text-[#B45309]">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#89917C]">
                      $
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.pricePerKg}
                      onChange={(event) =>
                        onChange("pricePerKg", event.target.value)
                      }
                      placeholder="0.00"
                      required
                      className="w-full rounded-xl border border-[#E3E5DA] bg-[#FAF9F4] py-3 pl-8 pr-4 text-sm text-[#284615] outline-none transition focus:border-[#789064] focus:bg-white focus:ring-2 focus:ring-[#789064]/10"
                    />
                  </div>
                  <p className="mt-1.5 text-[10px] leading-4 text-[#929589]">
                    This rate is saved with new pickup requests.
                  </p>
                </div>

                <div className="flex items-end">
                  <label className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E3E5DA] bg-[#FAF9F4] px-4 py-3">
                    <span>
                      <span className="block text-xs font-bold text-[#46513C]">
                        Active category
                      </span>
                      <span className="mt-1 block text-[10px] text-[#929589]">
                        Available for new requests
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(event) =>
                        onChange("isActive", event.target.checked)
                      }
                      className="h-5 w-5 accent-[#45652E]"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-[#E8E6DC] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="rounded-xl border border-[#E3E5DA] px-5 py-3 text-xs font-bold text-[#74796D] transition hover:bg-[#F5F4EF] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading || !form.image}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-6 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Saving category...
                    </>
                  ) : (
                    <>
                      <Check size={15} />
                      {editing ? "Save changes" : "Create category"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DeleteConfirmationModal({
  category,
  deleting,
  onClose,
  onConfirm,
}: {
  category: Category | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <AnimatePresence>
      {category && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#17220F]/55 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              onClose();
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
            className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#E8E6DC] bg-white shadow-2xl"
          >
            <div className="p-6 sm:p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF0EC] text-[#A45B49]">
                <ShieldAlert size={24} />
              </div>

              <h2
                id="delete-category-title"
                className="mt-5 text-xl font-extrabold text-[#284615]"
              >
                Delete category?
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#74796D]">
                Are you sure you want to delete{" "}
                <span className="font-bold text-[#284615]">
                  {category.name}
                </span>
                ?
              </p>

              <div className="mt-4 rounded-xl border border-[#F0E3DE] bg-[#FBF6F3] p-3.5">
                <p className="text-xs leading-5 text-[#8E6253]">
                  Categories already used in collection requests cannot be
                  deleted. If this category has existing requests, deactivate
                  it instead so those records remain unchanged.
                </p>
              </div>

              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={deleting}
                  className="rounded-xl border border-[#E3E5DA] px-5 py-3 text-xs font-bold text-[#74796D] transition hover:bg-[#F5F4EF] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={deleting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A34F3C] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#873D2E] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deleting ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={15} />
                      Delete category
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function AdminCategoriesPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);

  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null
  );
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(
    null
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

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

      const result = await response.json();

      if (!result.success || !result.data) {
        throw new Error(result.message || "Unable to load your account.");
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
      console.error("Admin category profile error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the Admin workspace."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  const loadCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true);

      const response = await authenticatedFetch("/api/categories/admin/all");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        throw new Error("You do not have Admin permission.");
      }

      if (!response.ok) {
        throw new Error("Unable to retrieve waste categories.");
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message || "Unable to retrieve categories.");
      }

      const rawData = result.data;
      const categoryList = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.categories)
          ? rawData.categories
          : [];

      setCategories(categoryList);
    } catch (err) {
      console.error("Admin categories loading error:", err);
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to load waste categories."
      );
    } finally {
      setCategoriesLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (profile?.role === "admin") {
      void loadCategories();
    }
  }, [profile, loadCategories]);

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      toast.success("You have been logged out.");
      router.replace("/login");
    } catch {
      toast.error("Unable to log out. Please try again.");
    }
  };

  const activeCount = categories.filter((item) => item.isActive).length;
  const inactiveCount = categories.length - activeCount;

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesSearch =
        !query ||
        category.name.toLowerCase().includes(query) ||
        category.description.toLowerCase().includes(query) ||
        category.acceptedWaste.some((item) =>
          item.toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && category.isActive) ||
        (statusFilter === "INACTIVE" && !category.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      description: category.description,
      image: category.image,
      acceptedWaste: Array.isArray(category.acceptedWaste)
        ? category.acceptedWaste
        : [],
      pricePerKg:
        category.pricePerKg === undefined
          ? ""
          : String(category.pricePerKg),
      isActive: category.isActive,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving || uploading) return;
    setModalOpen(false);
    setEditingCategory(null);
    setForm(emptyForm);
  };

  const updateForm = (
    field: keyof CategoryForm,
    value: string | boolean
  ) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const toggleAcceptedWaste = (value: string) => {
    setForm((previous) => ({
      ...previous,
      acceptedWaste: previous.acceptedWaste.includes(value)
        ? previous.acceptedWaste.filter((item) => item !== value)
        : [...previous.acceptedWaste, value],
    }));
  };

  const handleImageUpload = async (file: File) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Choose a JPG, PNG, WebP, or AVIF image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("The image must not exceed 5 MB.");
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append("categoryImage", file);

      const response = await authenticatedFetch(
        "/api/uploads/category-image",
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success || !result.data?.imageUrl) {
        throw new Error(
          result.message || "Unable to upload the category image."
        );
      }

      setForm((previous) => ({
        ...previous,
        image: result.data.imageUrl,
      }));

      toast.success("Category image uploaded successfully.");
    } catch (err) {
      console.error("Category image upload error:", err);
      toast.error(
        err instanceof Error
          ? err.message
          : "Image upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!form.name.trim()) {
      toast.error("Enter a category name.");
      return;
    }

    if (!form.description.trim()) {
      toast.error("Enter a category description.");
      return;
    }

    if (!form.image) {
      toast.error("Please upload a category image.");
      return;
    }

    if (form.acceptedWaste.length === 0) {
      toast.error("Select at least one accepted waste type.");
      return;
    }

    const price = Number(form.pricePerKg);

    if (
      form.pricePerKg.trim() === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      toast.error("Enter a valid price per kg.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      image: form.image,
      acceptedWaste: form.acceptedWaste,
      pricePerKg: price,
      isActive: form.isActive,
    };

    try {
      setSaving(true);

      const response = await authenticatedFetch(
        editingCategory
          ? `/api/categories/${editingCategory._id}`
          : "/api/categories",
        {
          method: editingCategory ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            `Unable to ${editingCategory ? "update" : "create"} category.`
        );
      }

      toast.success(
        editingCategory
          ? "Category updated successfully."
          : "Category created successfully."
      );

      setModalOpen(false);
      setEditingCategory(null);
      setForm(emptyForm);

      await loadCategories();
    } catch (err) {
      console.error("Category save error:", err);
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to save category. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (category: Category) => {
    const nextStatus = !category.isActive;

    try {
      const response = await authenticatedFetch(
        `/api/categories/${category._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ isActive: nextStatus }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update category status."
        );
      }

      setCategories((previous) =>
        previous.map((item) =>
          item._id === category._id
            ? { ...item, isActive: nextStatus }
            : item
        )
      );

      toast.success(
        nextStatus
          ? "Category activated. Customers can now select it."
          : "Category deactivated. It is unavailable for new requests."
      );
    } catch (err) {
      console.error("Category status update error:", err);
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to update category status."
      );
    }
  };

  // Open the custom confirmation modal.
  const handleDelete = (category: Category) => {
    setDeletingCategory(category);
  };

  // Delete only after the Admin confirms in the custom modal.
  const confirmDelete = async () => {
    if (!deletingCategory || deletingCategoryId) return;

    const category = deletingCategory;

    try {
      setDeletingCategoryId(category._id);

      const response = await authenticatedFetch(
        `/api/categories/${category._id}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to delete this category."
        );
      }

      setCategories((previous) =>
        previous.filter((item) => item._id !== category._id)
      );

      setDeletingCategory(null);

      toast.success("Category deleted successfully.");
    } catch (err) {
      console.error("Category deletion error:", err);
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to delete category."
      );
    } finally {
      setDeletingCategoryId(null);
    }
  };

  if (loading) return <PageSkeleton />;

  if (error || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F4] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8E6DC] bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F3EC] text-[#284615]">
            <ShieldCheck size={27} />
          </div>
          <h1 className="mt-6 text-2xl font-bold text-[#1B1C19]">
            Unable to load categories
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#74796D]">
            {error || "We could not retrieve your account information."}
          </p>
          <button
            type="button"
            onClick={() => void loadProfile()}
            className="mt-7 rounded-xl bg-[#284615] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => router.replace("/login")}
            className="mt-4 block w-full text-sm font-medium text-[#556349] hover:text-[#284615]"
          >
            Back to login
          </button>
        </div>
      </div>
    );
  }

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
                  Waste Categories
                </p>
                <p className="hidden text-xs text-[#929589] sm:block">
                  Organize the materials collected through EcoCycle.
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
            {/* Intro hero */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45 }}
              className="relative isolate overflow-hidden rounded-[26px] bg-[#284615] px-6 py-7 text-white sm:px-9 sm:py-9"
            >
              <div className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full border-[38px] border-white/[0.055]" />
              <div className="pointer-events-none absolute -bottom-32 right-[28%] -z-10 h-60 w-60 rounded-full bg-white/[0.035]" />

              <div className="relative">
                <div className="max-w-2xl">
                  <div className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D8E5CC]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B7CE9E]" />
                    EcoCycle resource library
                  </div>
                  <h1 className="font-[family-name:var(--font-plus-jakarta-sans)] text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                    Every material has
                    <br className="hidden sm:block" /> a better next chapter.
                  </h1>
                  <p className="mt-3 max-w-xl text-sm leading-7 text-white/75">
                    Build a clear catalog of recyclable materials. Your
                    categories, accepted waste types, and rates help customers
                    understand what they can submit and what happens next.
                  </p>
                </div>
              </div>

              <div className="relative mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/15 pt-5 text-[11px] font-medium text-white/65">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={14} />
                  Admin-managed catalog
                </span>
                <span className="flex items-center gap-2">
                  <Recycle size={14} />
                  Customer-facing information
                </span>
                <span className="flex items-center gap-2">
                  <Activity size={14} />
                  Live category records
                </span>
              </div>
            </motion.section>

            {/* Statistics */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.4, delay: 0.05 }}
            >
              <div className="mb-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-[#89917C]">
                  CATALOG OVERVIEW
                </p>
                <h2 className="mt-1.5 font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-bold tracking-tight text-[#1B1C19] sm:text-2xl">
                  Your waste catalog
                </h2>
                <p className="mt-1.5 text-sm text-[#74796D]">
                  Monitor the categories available across the platform.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <StatCard
                  label="Total categories"
                  value={categories.length}
                  description="All configured waste categories"
                  icon={Recycle}
                />
                <StatCard
                  label="Active categories"
                  value={activeCount}
                  description="Available for new pickup requests"
                  icon={CheckCircle2}
                />
                <StatCard
                  label="Inactive categories"
                  value={inactiveCount}
                  description="Hidden from new customer requests"
                  icon={Activity}
                />
              </div>
            </motion.section>

            {/* Category listing */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.4, delay: 0.1 }}
            >
              <div className="mb-5 flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-[#89917C]">
                    CATEGORY DIRECTORY
                  </p>
                  <h2 className="mt-1.5 font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-bold tracking-tight text-[#1B1C19] sm:text-2xl">
                    Manage your categories
                  </h2>
                  <p className="mt-1.5 text-sm text-[#74796D]">
                    Add new materials, update rates, and control availability.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex w-fit self-start items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                >
                  <Plus size={16} />
                  Create category
                </button>
              </div>

              {/* Search and filters */}
              <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#E8E6DC] bg-white p-3 sm:flex-row sm:items-center sm:p-4">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929589]"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search categories or accepted waste..."
                    className="w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] py-3 pl-10 pr-4 text-xs text-[#284615] outline-none transition placeholder:text-[#A0A496] focus:border-[#789064] focus:bg-white"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Filter size={15} className="shrink-0 text-[#89917C]" />
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-3 py-3 text-xs font-semibold text-[#556349] outline-none focus:border-[#789064] sm:w-40"
                  >
                    <option value="ALL">All categories</option>
                    <option value="ACTIVE">Active only</option>
                    <option value="INACTIVE">Inactive only</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("ALL");
                    }}
                    className="rounded-xl px-3 py-3 text-[11px] font-bold text-[#74796D] transition hover:bg-[#F1F3EC] hover:text-[#284615]"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#74796D]">
                  Showing{" "}
                  <span className="font-extrabold text-[#284615]">
                    {filteredCategories.length}
                  </span>{" "}
                  of {categories.length} categories
                </p>
                <button
                  type="button"
                  onClick={() => void loadCategories()}
                  disabled={categoriesLoading}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#45652E] transition hover:text-[#284615] disabled:opacity-50"
                >
                  <Activity
                    size={14}
                    className={categoriesLoading ? "animate-spin" : ""}
                  />
                  Refresh
                </button>
              </div>

              {categoriesLoading && categories.length === 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-[350px] animate-pulse rounded-2xl bg-[#E9E8DF]"
                    />
                  ))}
                </div>
              ) : filteredCategories.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DCE2D5] bg-white px-6 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDF2E8] text-[#556349]">
                    {categories.length === 0 ? (
                      <Recycle size={26} />
                    ) : (
                      <Search size={25} />
                    )}
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#284615]">
                    {categories.length === 0
                      ? "Your category catalog is ready to grow"
                      : "No matching categories"}
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-[#929589]">
                    {categories.length === 0
                      ? "Create your first waste category with an image, accepted materials, and a price per kilogram. Active categories will become available to customers."
                      : "Try another search term or change the status filter to find a category."}
                  </p>
                  {categories.length === 0 ? (
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                    >
                      <Plus size={15} />
                      Create your first category
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("ALL");
                      }}
                      className="mt-5 text-xs font-bold text-[#45652E] underline"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredCategories.map((category, index) => (
                    <motion.article
                      key={category._id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.35,
                        delay: Math.min(index * 0.045, 0.25),
                      }}
                      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E8E6DC] bg-white transition-all duration-200 hover:-translate-y-1 hover:border-[#D5DDCA] hover:shadow-[0_10px_28px_rgba(40,70,21,0.07)]"
                    >
                      <div className="relative h-48 overflow-hidden bg-[#F0F0E9]">
                        {category.image ? (
                          <img
                            src={category.image}
                            alt={category.name}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[#A0A496]">
                            <ImagePlus size={35} />
                          </div>
                        )}

                        <div className="absolute left-3 top-3">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider shadow-sm ${
                              category.isActive
                                ? "bg-[#EDF5E8] text-[#45652E]"
                                : "bg-white/95 text-[#8B6C54]"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                category.isActive
                                  ? "bg-[#789064]"
                                  : "bg-[#B58B65]"
                              }`}
                            />
                            {category.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>

                        <div className="absolute bottom-3 right-3 rounded-xl border border-white/70 bg-white/95 px-3 py-2 shadow-sm backdrop-blur">
                          <p className="text-[9px] font-bold uppercase tracking-wider text-[#89917C]">
                            Rate per kg
                          </p>
                          <p className="mt-0.5 text-sm font-extrabold text-[#284615]">
                            {category.pricePerKg !== undefined
                              ? formatCurrency(category.pricePerKg)
                              : "Not set"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="break-words font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-extrabold tracking-tight text-[#284615]">
                              {category.name}
                            </h3>
                            <p className="mt-1 text-[10px] text-[#A0A496]">
                              Added {formatDate(category.createdAt)}
                            </p>
                          </div>
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F1F3EC] text-[#45652E]">
                            <Recycle size={17} />
                          </div>
                        </div>

                        <p className="mt-3 line-clamp-3 min-h-[60px] text-xs leading-5 text-[#74796D]">
                          {category.description}
                        </p>

                        <div className="mt-4 border-t border-[#F0EFE8] pt-4">
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#89917C]">
                              Accepted materials
                            </p>
                            <span className="text-[9px] font-semibold text-[#A0A496]">
                              {category.acceptedWaste?.length || 0} types
                            </span>
                          </div>
                          <div className="flex min-h-[58px] flex-wrap content-start gap-1.5">
                            {(category.acceptedWaste || [])
                              .slice(0, 5)
                              .map((item) => (
                                <span
                                  key={item}
                                  className="rounded-lg bg-[#F1F3EC] px-2.5 py-1.5 text-[9px] font-semibold text-[#556349]"
                                >
                                  {item}
                                </span>
                              ))}
                            {(category.acceptedWaste || []).length > 5 && (
                              <span className="rounded-lg bg-[#E6EBDD] px-2.5 py-1.5 text-[9px] font-bold text-[#45652E]">
                                +{category.acceptedWaste.length - 5} more
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EFE8] pt-4">
                          <button
                            type="button"
                            onClick={() => void handleToggleStatus(category)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold transition ${
                              category.isActive
                                ? "bg-[#F5F4EF] text-[#74796D] hover:bg-[#F9EDE7] hover:text-[#9A4B35]"
                                : "bg-[#EDF2E8] text-[#45652E] hover:bg-[#DFE9D7]"
                            }`}
                          >
                            {category.isActive ? (
                              <>
                                <X size={12} />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <Check size={12} />
                                Activate
                              </>
                            )}
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(category)}
                              aria-label={`Edit ${category.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E6DC] text-[#556349] transition hover:border-[#C8D0BE] hover:bg-[#EDF2E8] hover:text-[#284615]"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(category)}
                              aria-label={`Delete ${category.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F0E3DE] text-[#A45B49] transition hover:border-[#E6C5B9] hover:bg-[#FBF0EC]"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              )}
            </motion.section>

            {/* Customer-facing note */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.4, delay: 0.15 }}
              className="relative overflow-hidden rounded-2xl border border-[#DCE2D5] bg-[#F0F3EA] p-5 sm:p-6"
            >
              <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full border-[22px] border-[#789064]/10" />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#45652E]">
                    <Globe size={19} />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#284615]">
                      Your catalog powers the public website
                    </h3>
                    <p className="mt-1 max-w-2xl text-xs leading-5 text-[#66745A]">
                      Active categories are displayed to customers on the
                      Home and Waste Categories pages. Inactive categories
                      are hidden from new pickup requests, while existing
                      requests retain their saved category and price details.
                    </p>
                  </div>
                </div>
                <Link
                  href="/waste-categories"
                  className="inline-flex shrink-0 items-center gap-2 text-xs font-bold text-[#45652E] transition hover:gap-3 hover:text-[#284615]"
                >
                  Preview public categories
                  <ArrowRight size={15} />
                </Link>
              </div>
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

      <CategoryModal
        open={modalOpen}
        editing={Boolean(editingCategory)}
        form={form}
        saving={saving}
        uploading={uploading}
        onClose={closeModal}
        onSubmit={handleSubmit}
        onChange={updateForm}
        onImageUpload={handleImageUpload}
        onToggleWaste={toggleAcceptedWaste}
      />

      <DeleteConfirmationModal
        category={deletingCategory}
        deleting={deletingCategoryId === deletingCategory?._id}
        onClose={() => {
          if (!deletingCategoryId) {
            setDeletingCategory(null);
          }
        }}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}