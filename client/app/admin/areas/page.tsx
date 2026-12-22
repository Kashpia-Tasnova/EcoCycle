"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Globe,
  Leaf,
  Loader2,
  LogOut,
  MapPin,
  MapPinned,
  Menu,
  Pencil,
  Plus,
  Recycle,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

type ServiceArea = {
  _id: string;
  name: string;
  city: string;
  district: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type AreaForm = {
  name: string;
  city: string;
  district: string;
  description: string;
  isActive: boolean;
};

interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role?: string;
  image?: string | null;
}

interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const emptyForm: AreaForm = {
  name: "",
  city: "",
  district: "",
  description: "",
  isActive: true,
};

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

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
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
      <p className="mt-2.5 text-[13px] font-bold leading-5 text-[#284615]">
        Managing a greener future.
      </p>
      <p className="mt-1 text-[11px] leading-[18px] text-[#74796D]">
        Keep EcoCycle operations organized and running smoothly.
      </p>
    </div>
  );
}

export default function AdminServiceAreasPage() {
  const pathname = usePathname();
  const router = useRouter();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingArea, setEditingArea] = useState<ServiceArea | null>(null);
  const [form, setForm] = useState<AreaForm>(emptyForm);

  const [deletingArea, setDeletingArea] = useState<ServiceArea | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const response = await authenticatedFetch("/api/users/me");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || "Unable to load your profile.");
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
    } catch (error) {
      console.error("Profile loading error:", error);
      toast.error("Unable to load your profile.");
    }
  }, [router]);

  const loadAreas = useCallback(async () => {
    setLoading(true);

    try {
      const response = await authenticatedFetch("/api/service-areas");
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load service areas.");
      }

      setAreas(Array.isArray(result.data) ? result.data : []);
    } catch (error) {
      console.error("Service areas loading error:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to load service areas."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
    void loadAreas();
  }, [loadProfile, loadAreas]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const filteredAreas = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return areas.filter((area) => {
      const matchesSearch =
        !search ||
        area.name.toLowerCase().includes(search) ||
        area.city.toLowerCase().includes(search) ||
        area.district.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && area.isActive) ||
        (statusFilter === "inactive" && !area.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [areas, searchTerm, statusFilter]);

  const activeCount = areas.filter((area) => area.isActive).length;
  const inactiveCount = areas.length - activeCount;

  function openCreateModal() {
    setEditingArea(null);
    setForm(emptyForm);
    setIsFormOpen(true);
  }

  function openEditModal(area: ServiceArea) {
    setEditingArea(area);
    setForm({
      name: area.name,
      city: area.city,
      district: area.district,
      description: area.description || "",
      isActive: area.isActive,
    });
    setIsFormOpen(true);
  }

  function closeFormModal() {
    if (saving) return;
    setIsFormOpen(false);
    setEditingArea(null);
    setForm(emptyForm);
  }

  function updateForm<K extends keyof AreaForm>(field: K, value: AreaForm[K]) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      toast.success("You have been logged out.");
      router.replace("/login");
    } catch {
      toast.error("Unable to log out. Please try again.");
    }
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = form.name.trim();
    const city = form.city.trim();
    const district = form.district.trim();

    if (!name || !city || !district) {
      toast.error("Please fill in the area name, city, and district.");
      return;
    }

    const payload = {
      name,
      city,
      district,
      description: form.description.trim(),
      isActive: form.isActive,
    };

    setSaving(true);

    try {
      const isEditing = Boolean(editingArea);

      const response = await authenticatedFetch(
        isEditing
          ? `/api/service-areas/${editingArea?._id}`
          : "/api/service-areas",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            `Failed to ${isEditing ? "update" : "create"} service area.`
        );
      }

      toast.success(
        isEditing
          ? "Service area updated successfully."
          : "Service area created successfully."
      );

      setIsFormOpen(false);
      setEditingArea(null);
      setForm(emptyForm);

      await loadAreas();
    } catch (error) {
      console.error("Service area save error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(area: ServiceArea) {
    setUpdatingStatusId(area._id);

    try {
      const response = await authenticatedFetch(
        `/api/service-areas/${area._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: area.name,
            city: area.city,
            district: area.district,
            description: area.description || "",
            isActive: !area.isActive,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update service area.");
      }

      setAreas((previous) =>
        previous.map((item) =>
          item._id === area._id ? { ...item, isActive: !area.isActive } : item
        )
      );

      toast.success(
        area.isActive ? "Service area deactivated." : "Service area activated."
      );
    } catch (error) {
      console.error("Service area status update error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update service area status."
      );
    } finally {
      setUpdatingStatusId(null);
    }
  }

  async function confirmDelete() {
    if (!deletingArea || deletingId) return;

    setDeletingId(deletingArea._id);

    try {
      const response = await authenticatedFetch(
        `/api/service-areas/${deletingArea._id}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Unable to delete this service area. It may already be in use."
        );
      }

      setAreas((previous) =>
        previous.filter((area) => area._id !== deletingArea._id)
      );

      toast.success("Service area deleted successfully.");
      setDeletingArea(null);
    } catch (error) {
      console.error("Service area deletion error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete service area."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const adminName = profile?.name || "Admin";

  const logo = (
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
  );

  const workspaceHeading = (
    <p className="mb-3 mt-8 shrink-0 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A0A496]">
      ADMIN WORKSPACE
    </p>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#1B1C19]">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[270px] shrink-0 flex-col overflow-hidden border-r border-[#E8E6DC] bg-white px-5 py-5 lg:flex">
          {logo}
          {workspaceHeading}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
            <SidebarNavigation pathname={pathname} />
          </div>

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
                <div className="flex shrink-0 items-center justify-between">
                  {logo}
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="rounded-lg p-2 text-[#62685A] transition hover:bg-[#F5F4EF]"
                  >
                    <X size={21} />
                  </button>
                </div>

                {workspaceHeading}

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
                  <SidebarNavigation
                    pathname={pathname}
                    onNavigate={() => setMobileMenuOpen(false)}
                  />
                </div>

                <div className="mt-auto shrink-0 pt-4">
                  <SidebarPromotion />
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main content */}
        <main className="flex min-h-screen min-w-0 flex-1 flex-col">
          {/* Header */}
          <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between gap-3 border-b border-[#E8E6DC] bg-[#FAF9F4]/95 px-4 backdrop-blur-md md:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-xl p-2 text-[#284615] transition hover:bg-[#EDEFE8] lg:hidden"
              >
                <Menu size={22} />
              </button>
              <div className="min-w-0">
                <p className="truncate font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                  Service Areas
                </p>
                <p className="hidden text-xs text-[#929589] sm:block">
                  Your EcoCycle administration workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              {/* Refresh */}
              <button
                type="button"
                onClick={() => void loadAreas()}
                disabled={loading}
                aria-label="Refresh service areas"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E6DC] bg-white text-[#556349] transition hover:text-[#284615] disabled:opacity-50"
              >
                <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
              </button>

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
                      className="fixed right-4 top-[62px] z-50 w-[min(320px,calc(100vw-32px))] rounded-2xl border border-[#E8E6DC] bg-white p-4 shadow-xl"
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
                    {profile?.image ? (
                      <img
                        src={profile.image}
                        alt={adminName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(adminName)
                    )}
                  </div>
                  <div className="hidden text-left sm:block">
                    <p className="max-w-[130px] truncate text-xs font-bold text-[#1B1C19]">
                      {adminName}
                    </p>
                    <p className="text-[10px] text-[#74796D]">Administrator</p>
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
                          {adminName}
                        </p>
                        <p className="truncate text-xs text-[#74796D]">
                          {profile?.email}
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

          <div className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
            {/* Page introduction */}
            <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#EDF2E8] px-3 py-1.5 text-xs font-semibold text-[#486132]">
                  <MapPin size={14} />
                  Location management
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-[#1B1C19] sm:text-3xl">
                  Manage Service Areas
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#74796D]">
                  Add and manage the cities and districts covered by
                  EcoCycle&apos;s waste collection services.
                </p>
              </div>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3F5E2A]"
              >
                <Plus size={18} />
                Add Service Area
              </button>
            </div>

            {/* Statistics */}
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                title="Total Areas"
                value={areas.length}
                icon={<MapPinned size={21} />}
                description="All registered service areas"
              />
              <StatCard
                title="Active Areas"
                value={activeCount}
                icon={<CheckCircle2 size={21} />}
                description="Available for pickup requests"
              />
              <StatCard
                title="Inactive Areas"
                value={inactiveCount}
                icon={<XCircle size={21} />}
                description="Currently unavailable"
              />
            </div>

            {/* Search and filters */}
            <section className="overflow-hidden rounded-2xl border border-[#E8E6DC] bg-white shadow-sm">
              <div className="border-b border-[#E8E6DC] p-4 sm:p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="font-bold text-[#1B1C19]">
                      All Service Areas
                    </h3>
                    <p className="mt-1 text-xs text-[#929589]">
                      {filteredAreas.length}{" "}
                      {filteredAreas.length === 1 ? "area" : "areas"} found
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative">
                      <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#929589]"
                      />
                      <input
                        type="search"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search areas..."
                        className="w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-[#A1A395] focus:border-[#82966E] focus:ring-2 focus:ring-[#284615]/10 sm:w-60"
                      />
                    </div>

                    <select
                      value={statusFilter}
                      onChange={(event) =>
                        setStatusFilter(
                          event.target.value as "all" | "active" | "inactive"
                        )
                      }
                      className="rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 py-2.5 text-sm outline-none focus:border-[#82966E]"
                    >
                      <option value="all">All statuses</option>
                      <option value="active">Active only</option>
                      <option value="inactive">Inactive only</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Area list */}
              {loading ? (
                <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
                  <Loader2 size={30} className="animate-spin text-[#284615]" />
                  <p className="text-sm text-[#85897B]">
                    Loading service areas...
                  </p>
                </div>
              ) : filteredAreas.length === 0 ? (
                <div className="flex min-h-[300px] flex-col items-center justify-center px-5 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F1F2EB] text-[#71805F]">
                    <MapPinned size={29} />
                  </div>
                  <h4 className="font-bold text-[#1B1C19]">
                    {areas.length === 0
                      ? "No service areas yet"
                      : "No matching service areas"}
                  </h4>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-[#85897B]">
                    {areas.length === 0
                      ? "Create your first service area to define where customers can request waste collection."
                      : "Try changing your search term or status filter."}
                  </p>
                  {areas.length === 0 && (
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
                    >
                      <Plus size={17} />
                      Add First Area
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left">
                      <thead className="bg-[#F8F8F3] text-[11px] font-bold uppercase tracking-wider text-[#85897B]">
                        <tr>
                          <th className="px-6 py-4">Service Area</th>
                          <th className="px-6 py-4">City</th>
                          <th className="px-6 py-4">District</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-[#EEEDE6]">
                        {filteredAreas.map((area) => (
                          <tr
                            key={area._id}
                            className="transition hover:bg-[#FCFCF9]"
                          >
                            <td className="px-6 py-5">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF0E6] text-[#486132]">
                                  <MapPin size={19} />
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-[#344329]">
                                    {area.name}
                                  </p>
                                  {area.description && (
                                    <p className="mt-1 max-w-[250px] truncate text-xs text-[#929486]">
                                      {area.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-5 text-sm text-[#626957]">
                              {area.city}
                            </td>
                            <td className="px-6 py-5 text-sm text-[#626957]">
                              {area.district}
                            </td>
                            <td className="px-6 py-5">
                              <StatusBadge active={area.isActive} />
                            </td>
                            <td className="px-6 py-5">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleToggleStatus(area)}
                                  disabled={updatingStatusId === area._id}
                                  title={
                                    area.isActive
                                      ? "Deactivate area"
                                      : "Activate area"
                                  }
                                  className="rounded-lg border border-[#E8E6DC] p-2 text-[#68735B] transition hover:bg-[#F1F2EB] disabled:opacity-50"
                                >
                                  {updatingStatusId === area._id ? (
                                    <Loader2
                                      size={16}
                                      className="animate-spin"
                                    />
                                  ) : area.isActive ? (
                                    <XCircle size={16} />
                                  ) : (
                                    <CheckCircle2 size={16} />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(area)}
                                  title="Edit area"
                                  className="rounded-lg border border-[#E8E6DC] p-2 text-[#68735B] transition hover:bg-[#F1F2EB]"
                                >
                                  <Pencil size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingArea(area)}
                                  title="Delete area"
                                  className="rounded-lg border border-[#F0DEDA] p-2 text-[#B45C4C] transition hover:bg-[#FFF3F0]"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <div className="divide-y divide-[#EEEDE6] md:hidden">
                    {filteredAreas.map((area) => (
                      <div key={area._id} className="p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF0E6] text-[#486132]">
                              <MapPin size={19} />
                            </div>
                            <div className="min-w-0">
                              <h4 className="truncate text-sm font-bold">
                                {area.name}
                              </h4>
                              <p className="mt-1 text-xs text-[#85897B]">
                                {area.city}, {area.district}
                              </p>
                            </div>
                          </div>
                          <StatusBadge active={area.isActive} />
                        </div>

                        {area.description && (
                          <p className="mt-3 text-xs leading-5 text-[#85897B]">
                            {area.description}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(area)}
                            disabled={updatingStatusId === area._id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E6DC] px-3 py-2 text-xs font-semibold text-[#68735B] disabled:opacity-50"
                          >
                            {updatingStatusId === area._id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : area.isActive ? (
                              <XCircle size={14} />
                            ) : (
                              <CheckCircle2 size={14} />
                            )}
                            {area.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(area)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E6DC] px-3 py-2 text-xs font-semibold text-[#68735B]"
                          >
                            <Pencil size={14} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingArea(area)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0DEDA] px-3 py-2 text-xs font-semibold text-[#B45C4C]"
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* Information box */}
            <div className="mb-8 mt-5 flex items-start gap-2 rounded-xl border border-[#E8E6DC] bg-white p-4 text-xs leading-5 text-[#777C6D]">
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0 text-[#71805F]"
              />
              <p>
                Deleting a service area may be restricted if existing waste
                collection requests already reference it. In that case,
                deactivate the area instead.
              </p>
            </div>

           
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

      {/* Create / edit modal */}
      <AnimatePresence>
        {isFormOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeFormModal();
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.98 }}
              className="my-auto w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E8E6DC] px-6 py-5">
                <div>
                  <h3 className="text-lg font-bold text-[#1B1C19]">
                    {editingArea ? "Edit Service Area" : "Add Service Area"}
                  </h3>
                  <p className="mt-1 text-xs text-[#85897B]">
                    Enter the location details below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={saving}
                  className="rounded-lg p-2 text-[#85897B] transition hover:bg-[#F1F2EB] disabled:opacity-50"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="space-y-5 px-6 py-6">
                  <div>
                    <label
                      htmlFor="area-name"
                      className="mb-2 block text-sm font-semibold text-[#1B1C19]"
                    >
                      Area Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="area-name"
                      type="text"
                      required
                      maxLength={100}
                      value={form.name}
                      onChange={(event) =>
                        updateForm("name", event.target.value)
                      }
                      placeholder="e.g. Agrabad Service Area"
                      className="w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 py-3 text-sm outline-none transition placeholder:text-[#A1A395] focus:border-[#82966E] focus:ring-2 focus:ring-[#284615]/10"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="area-city"
                        className="mb-2 block text-sm font-semibold text-[#1B1C19]"
                      >
                        City <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="area-city"
                        type="text"
                        required
                        maxLength={100}
                        value={form.city}
                        onChange={(event) =>
                          updateForm("city", event.target.value)
                        }
                        placeholder="e.g. Chattogram"
                        className="w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 py-3 text-sm outline-none transition placeholder:text-[#A1A395] focus:border-[#82966E] focus:ring-2 focus:ring-[#284615]/10"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="area-district"
                        className="mb-2 block text-sm font-semibold text-[#1B1C19]"
                      >
                        District <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="area-district"
                        type="text"
                        required
                        maxLength={100}
                        value={form.district}
                        onChange={(event) =>
                          updateForm("district", event.target.value)
                        }
                        placeholder="e.g. Chattogram"
                        className="w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 py-3 text-sm outline-none transition placeholder:text-[#A1A395] focus:border-[#82966E] focus:ring-2 focus:ring-[#284615]/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="area-description"
                      className="mb-2 block text-sm font-semibold text-[#1B1C19]"
                    >
                      Description
                      <span className="ml-1 font-normal text-[#929486]">
                        (Optional)
                      </span>
                    </label>
                    <textarea
                      id="area-description"
                      rows={3}
                      maxLength={500}
                      value={form.description}
                      onChange={(event) =>
                        updateForm("description", event.target.value)
                      }
                      placeholder="Add a short description of this service area..."
                      className="w-full resize-none rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 py-3 text-sm outline-none transition placeholder:text-[#A1A395] focus:border-[#82966E] focus:ring-2 focus:ring-[#284615]/10"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] p-4">
                    <div>
                      <p className="text-sm font-semibold text-[#1B1C19]">
                        Active Area
                      </p>
                      <p className="mt-1 text-xs text-[#85897B]">
                        Customers can select this area for pickup requests.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(event) =>
                        updateForm("isActive", event.target.checked)
                      }
                      className="h-5 w-5 accent-[#284615]"
                    />
                  </label>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-[#E8E6DC] bg-[#FCFCF9] px-6 py-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeFormModal}
                    disabled={saving}
                    className="rounded-xl border border-[#E8E6DC] px-5 py-3 text-sm font-semibold text-[#68735B] transition hover:bg-[#F1F2EB] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving && <Loader2 size={16} className="animate-spin" />}
                    {saving
                      ? "Saving..."
                      : editingArea
                        ? "Save Changes"
                        : "Create Service Area"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {deletingArea && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !deletingId) {
                setDeletingArea(null);
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF0ED] text-[#B45C4C]">
                <Trash2 size={22} />
              </div>
              <h3 className="text-lg font-bold text-[#1B1C19]">
                Delete this service area?
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#777C6D]">
                You are about to delete{" "}
                <strong className="text-[#344329]">{deletingArea.name}</strong>.
                This action cannot be undone. Areas referenced by existing
                requests cannot be deleted.
              </p>

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={() => setDeletingArea(null)}
                  className="rounded-xl border border-[#E8E6DC] px-5 py-3 text-sm font-semibold text-[#68735B] transition hover:bg-[#F1F2EB] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={Boolean(deletingId)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B45C4C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#984A3D] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deletingId ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  {deletingId ? "Deleting..." : "Delete Area"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  description,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-[#E8E6DC] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#85897B]">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[#1B1C19]">
            {value}
          </p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF0E6] text-[#486132]">
          {icon}
        </div>
      </div>
      <p className="mt-3 text-xs text-[#929486]">{description}</p>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ${
        active ? "bg-[#E9F2E4] text-[#426A30]" : "bg-[#F1F0EC] text-[#85897B]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-[#5D8B42]" : "bg-[#A4A397]"
        }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}