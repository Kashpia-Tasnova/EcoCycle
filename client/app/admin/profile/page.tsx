
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  Bell,
  Building2,
  Camera,
  Check,
  ChevronDown,
  ClipboardList,
  Globe,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Recycle,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  Wallet,
  X,
  Mail,
  Phone,
  LockKeyhole,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface AdminProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  image?: string | null;
  imagePublicId?: string;
}

interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const navigationItems: NavigationItem[] = [
  {
    label: "Overview",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Collection Requests",
    href: "/admin/requests",
    icon: ClipboardList,
  },
  {
    label: "Waste Categories",
    href: "/admin/categories",
    icon: Recycle,
  },
  {
    label: "Pricing",
    href: "/admin/pricing",
    icon: Wallet,
  },
  {
    label: "Operators",
    href: "/admin/operators",
    icon: Users,
  },
  {
    label: "Service Areas",
    href: "/admin/areas",
    icon: Globe,
  },
  {
    label: "Recycling Centers",
    href: "/admin/recycling-centers",
    icon: Building2,
  },
  {
    label: "My Profile",
    href: "/admin/profile",
    icon: UserRound,
  },
];

function getInitials(name?: string) {
  if (!name?.trim()) return "AD";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function SidebarPromotion() {
  return (
    <div className="mx-4 mb-5 rounded-2xl border border-[#dce5d5] bg-gradient-to-br from-[#f1f6eb] to-[#faf9f4] p-4">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#284615] text-white">
        <Leaf size={18} />
      </div>

      <h3 className="text-sm font-bold text-[#284615]">
        Building a Greener Future
      </h3>

      <p className="mt-1 text-xs leading-5 text-[#69735f]">
        Together, every collection makes a difference.
      </p>
    </div>
  );
}

function SidebarNavigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-1 px-4 py-5">
      {navigationItems.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all ${
              active
                ? "bg-[#284615] text-white shadow-sm"
                : "text-[#65705d] hover:bg-[#f0f4eb] hover:text-[#284615]"
            }`}
          >
            <Icon
              size={18}
              className={
                active
                  ? "text-white"
                  : "text-[#829078] group-hover:text-[#284615]"
              }
            />

            <span>{item.label}</span>

            {active && (
              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function Sidebar({
  pathname,
  onClose,
}: {
  pathname: string;
  onClose?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#edf0e9] px-6">
        <Link
          href="/admin/dashboard"
          className="flex items-center gap-3"
          onClick={onClose}
        >
          <Image
            src="/images/ecocycle-logo.png"
            alt="EcoCycle"
            width={42}
            height={42}
            className="h-10 w-10 object-contain"
            priority
          />

          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#284615]">
              EcoCycle
            </h1>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#89947e]">
              Smart Waste Platform
            </p>
          </div>
        </Link>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#65705d] hover:bg-[#f0f4eb] lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <div className="shrink-0 px-6 pb-2 pt-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#a0a99a]">
          Administration
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <SidebarNavigation
          pathname={pathname}
          onNavigate={onClose}
        />
      </div>

      <div className="shrink-0">
        <SidebarPromotion />
      </div>
    </div>
  );
}

function Avatar({
  name,
  image,
  size = "normal",
}: {
  name?: string;
  image?: string | null;
  size?: "normal" | "large";
}) {
  const dimensions =
    size === "large" ? "h-24 w-24 text-2xl" : "h-10 w-10 text-sm";

  if (image) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-full border-2 border-white bg-[#edf2e8] shadow-sm ${dimensions}`}
      >
        <Image
          src={image}
          alt={name || "Admin profile"}
          fill
          sizes={size === "large" ? "96px" : "40px"}
          className="object-cover"
          unoptimized
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#284615] font-bold text-white ${dimensions}`}
    >
      {getInitials(name)}
    </div>
  );
}

export default function AdminProfilePage() {
  const router = useRouter();
  const pathname = usePathname();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<AdminProfile | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);

      const response = await authenticatedFetch("/api/users/me");

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load your profile."
        );
      }

      const user: AdminProfile = result.data?.user || result.data;

      if (!user || user.role?.toLowerCase() !== "admin") {
        const role = user?.role?.toLowerCase();

        if (role === "operator") {
          router.replace("/operator/dashboard");
        } else if (role === "customer") {
          router.replace("/customer/dashboard");
        } else {
          router.replace("/login");
        }

        return;
      }

      setProfile(user);
      setName(user.name || "");
      setPhone(user.phone || "");
      setImagePreview(user.image || null);
      setRemoveImage(false);
      setSelectedImage(null);
    } catch (error) {
      console.error("Admin profile loading error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      router.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("Unable to log out. Please try again.");
    }
  };

  const handleImageSelection = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Please select a JPG, PNG, WebP, or AVIF image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    if (imagePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
  };

  const handleRemoveImage = () => {
    if (imagePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    setSelectedImage(null);
    setImagePreview(null);
    setRemoveImage(true);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCancel = () => {
    if (imagePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    if (!profile) return;

    setName(profile.name || "");
    setPhone(profile.phone || "");
    setImagePreview(profile.image || null);
    setSelectedImage(null);
    setRemoveImage(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!profile) return;

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      toast.error("Please enter your full name.");
      return;
    }

    if (trimmedName.length < 2) {
      toast.error("Name must contain at least 2 characters.");
      return;
    }

    setSaving(true);

    try {
      let image: string | null = profile.image || null;
      let imagePublicId = profile.imagePublicId || "";

      if (selectedImage) {
        const formData = new FormData();
        formData.append("profileImage", selectedImage);

        const uploadResponse = await fetch(
          `${API_URL}/api/uploads/profile-image`,
          {
            method: "POST",
            body: formData,
            credentials: "include",
          }
        );

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok || !uploadResult.success) {
          throw new Error(
            uploadResult.message || "Failed to upload profile image."
          );
        }

        // Backend response:
        // data: { imageUrl, publicId }
        const uploadedImage = uploadResult.data?.imageUrl;
        const uploadedPublicId = uploadResult.data?.publicId;

        if (!uploadedImage) {
          throw new Error(
            "The uploaded image URL was not returned."
          );
        }

        image = uploadedImage;
        imagePublicId = uploadedPublicId || "";
      } else if (removeImage) {
        image = null;
        imagePublicId = "";
      }

      const updateResult = await authClient.updateUser({
        name: trimmedName,
        phone: trimmedPhone,
        image,
        imagePublicId,
      });

      if (updateResult.error) {
        throw new Error(
          updateResult.error.message || "Failed to update your profile."
        );
      }

      const updatedProfile: AdminProfile = {
        ...profile,
        name: trimmedName,
        phone: trimmedPhone,
        image,
        imagePublicId,
      };

      setProfile(updatedProfile);
      setName(trimmedName);
      setPhone(trimmedPhone);
      setImagePreview(image);
      setSelectedImage(null);
      setRemoveImage(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      toast.success("Profile updated successfully.");
    } catch (error) {
      console.error("Admin profile update error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8f4] text-[#263321]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[270px] border-r border-[#e9ede4] bg-white lg:block">
        <Sidebar pathname={pathname} />
      </aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            />

            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-y-0 left-0 z-50 w-[285px] bg-white shadow-2xl lg:hidden"
            >
              <Sidebar
                pathname={pathname}
                onClose={() => setMobileMenuOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Area */}
      <div className="min-h-screen lg:ml-[270px]">
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-[#e9ede4] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl p-2 text-[#53624a] hover:bg-[#f0f4eb] lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-[#284615] sm:text-lg">
                My Profile
              </h2>
              <p className="hidden text-xs text-[#89947e] sm:block">
                Manage your administrator account
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationOpen(!notificationOpen);
                  setProfileMenuOpen(false);
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[#64715b] transition hover:bg-[#f0f4eb]"
                aria-label="Notifications"
              >
                <Bell size={19} />
                <span className="absolute right-[9px] top-[8px] h-2 w-2 rounded-full border-2 border-white bg-[#b45309]" />
              </button>

              <AnimatePresence>
                {notificationOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 top-12 z-50 w-[280px] rounded-2xl border border-[#e9ede4] bg-white p-4 shadow-xl sm:w-[320px]"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[#284615]">
                        Notifications
                      </h3>
                      <span className="rounded-full bg-[#f0f4eb] px-2 py-1 text-[10px] font-semibold text-[#536b42]">
                        Updates
                      </span>
                    </div>

                    <div className="mt-4 rounded-xl bg-[#f7f8f4] p-3">
                      <div className="flex gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f0e1] text-[#45652e]">
                          <Activity size={17} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#34452c]">
                            Stay updated
                          </p>
                          <p className="mt-1 text-xs leading-5 text-[#84907c]">
                            Your EcoCycle administration updates will appear here.
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(!profileMenuOpen);
                  setNotificationOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-[#f5f7f1] sm:gap-3"
              >
                <Avatar
                  name={profile?.name}
                  image={profile?.image}
                />

                <div className="hidden text-left sm:block">
                  <p className="max-w-[130px] truncate text-sm font-bold text-[#34452c]">
                    {profile?.name || "Administrator"}
                  </p>
                  <p className="text-[11px] text-[#89947e]">
                    Administrator
                  </p>
                </div>

                <ChevronDown
                  size={15}
                  className="hidden text-[#89947e] sm:block"
                />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 top-14 z-50 w-[245px] overflow-hidden rounded-2xl border border-[#e9ede4] bg-white shadow-xl"
                  >
                    <div className="border-b border-[#edf0e9] p-4">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={profile?.name}
                          image={profile?.image}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#34452c]">
                            {profile?.name || "Administrator"}
                          </p>
                          <p className="truncate text-xs text-[#89947e]">
                            {profile?.email}
                          </p>
                        </div>
                      </div>

                      <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#edf3e7] px-2.5 py-1 text-[10px] font-bold text-[#45652e]">
                        <ShieldCheck size={12} />
                        Administrator
                      </span>
                    </div>

                    <div className="p-2">
                      <Link
                        href="/admin/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#53624a] hover:bg-[#f0f4eb]"
                      >
                        <UserRound size={17} />
                        My Profile
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#b45309] hover:bg-[#fff6ed]"
                      >
                        <LogOut size={17} />
                        Log out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#87947b]">
              Account Settings
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#284615] sm:text-3xl">
              My Profile
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#7c8874]">
              View and update your personal information and administrator account details.
            </p>
          </div>

          {loading ? (
            <div className="grid gap-6 xl:grid-cols-[1.5fr_0.85fr]">
              <div className="h-[520px] animate-pulse rounded-2xl border border-[#e9ede4] bg-white" />
              <div className="h-[340px] animate-pulse rounded-2xl border border-[#e9ede4] bg-white" />
            </div>
          ) : !profile ? (
            <div className="rounded-2xl border border-[#e9ede4] bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0f4eb] text-[#536b42]">
                <UserRound size={25} />
              </div>

              <h3 className="mt-4 text-lg font-bold text-[#284615]">
                Unable to load profile
              </h3>

              <p className="mt-2 text-sm text-[#89947e]">
                Please try loading your account information again.
              </p>

              <button
                type="button"
                onClick={loadProfile}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3f5e2a]"
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          ) : (
            <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_0.85fr]">
              {/* Edit Profile */}
              <section className="overflow-hidden rounded-2xl border border-[#e9ede4] bg-white shadow-[0_3px_15px_rgba(40,70,21,0.035)]">
                <div className="border-b border-[#edf0e9] px-5 py-5 sm:px-7">
                  <h2 className="text-base font-bold text-[#284615]">
                    Personal Information
                  </h2>
                  <p className="mt-1 text-xs text-[#89947e]">
                    Update your account details below.
                  </p>
                </div>

                <form onSubmit={handleSave}>
                  <div className="space-y-7 p-5 sm:p-7">
                    {/* Profile Image */}
                    <div>
                      <label className="mb-3 block text-sm font-semibold text-[#46543e]">
                        Profile Photo
                      </label>

                      <div className="flex flex-wrap items-center gap-5">
                        <div className="relative">
                          <Avatar
                            name={name}
                            image={imagePreview}
                            size="large"
                          />

                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#284615] text-white shadow-md transition hover:bg-[#3f5e2a]"
                            aria-label="Change profile photo"
                          >
                            <Camera size={15} />
                          </button>
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#46543e]">
                            Choose a profile photo
                          </p>
                          <p className="mt-1 text-xs leading-5 text-[#89947e]">
                            JPG, PNG, WebP, or AVIF. Maximum file size 5 MB.
                          </p>

                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="inline-flex items-center gap-2 rounded-lg border border-[#dce5d5] px-3 py-2 text-xs font-semibold text-[#45652e] transition hover:bg-[#f0f4eb]"
                            >
                              <Camera size={14} />
                              {imagePreview ? "Change Photo" : "Upload Photo"}
                            </button>

                            {imagePreview && (
                              <button
                                type="button"
                                onClick={handleRemoveImage}
                                className="inline-flex items-center gap-2 rounded-lg border border-[#f0dcd2] px-3 py-2 text-xs font-semibold text-[#b45309] transition hover:bg-[#fff6ed]"
                              >
                                <Trash2 size={14} />
                                Remove Photo
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={handleImageSelection}
                        className="hidden"
                      />
                    </div>

                    <div className="h-px bg-[#edf0e9]" />

                    {/* Full Name */}
                    <div>
                      <label
                        htmlFor="admin-name"
                        className="mb-2 block text-sm font-semibold text-[#46543e]"
                      >
                        Full Name
                      </label>

                      <div className="relative">
                        <UserRound
                          size={17}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a08a]"
                        />

                        <input
                          id="admin-name"
                          type="text"
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                          placeholder="Enter your full name"
                          maxLength={100}
                          className="h-12 w-full rounded-xl border border-[#e2e8dc] bg-[#fcfdfb] pl-11 pr-4 text-sm text-[#34452c] outline-none transition placeholder:text-[#aab2a3] focus:border-[#829b6e] focus:ring-3 focus:ring-[#284615]/10"
                        />
                      </div>
                    </div>

                    {/* Email */}
                    <div>
                      <label
                        htmlFor="admin-email"
                        className="mb-2 block text-sm font-semibold text-[#46543e]"
                      >
                        Email Address
                      </label>

                      <div className="relative">
                        <Mail
                          size={17}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a08a]"
                        />

                        <input
                          id="admin-email"
                          type="email"
                          value={profile.email}
                          readOnly
                          className="h-12 w-full cursor-not-allowed rounded-xl border border-[#e9ede4] bg-[#f5f7f2] pl-11 pr-4 text-sm text-[#89947e] outline-none"
                        />
                      </div>

                      <p className="mt-2 text-[11px] text-[#9aa493]">
                        Your registered email address cannot be changed here.
                      </p>
                    </div>

                    {/* Phone */}
                    <div>
                      <label
                        htmlFor="admin-phone"
                        className="mb-2 block text-sm font-semibold text-[#46543e]"
                      >
                        Phone Number
                      </label>

                      <div className="relative">
                        <Phone
                          size={17}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a08a]"
                        />

                        <input
                          id="admin-phone"
                          type="tel"
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                          placeholder="Enter your phone number"
                          maxLength={20}
                          className="h-12 w-full rounded-xl border border-[#e2e8dc] bg-[#fcfdfb] pl-11 pr-4 text-sm text-[#34452c] outline-none transition placeholder:text-[#aab2a3] focus:border-[#829b6e] focus:ring-3 focus:ring-[#284615]/10"
                        />
                      </div>
                    </div>

                    {/* Role */}
                    <div>
                      <label
                        htmlFor="admin-role"
                        className="mb-2 block text-sm font-semibold text-[#46543e]"
                      >
                        Account Role
                      </label>

                      <div className="relative">
                        <ShieldCheck
                          size={17}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a08a]"
                        />

                        <input
                          id="admin-role"
                          type="text"
                          value="Administrator"
                          readOnly
                          className="h-12 w-full cursor-not-allowed rounded-xl border border-[#e9ede4] bg-[#f5f7f2] pl-11 pr-4 text-sm text-[#89947e] outline-none"
                        />
                      </div>

                      <p className="mt-2 text-[11px] text-[#9aa493]">
                        Administrator permissions are managed by the system.
                      </p>
                    </div>
                  </div>

                  {/* Form Actions */}
                  <div className="flex flex-col-reverse gap-3 border-t border-[#edf0e9] bg-[#fcfdfb] px-5 py-5 sm:flex-row sm:justify-end sm:px-7">
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={saving}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#dce5d5] px-5 text-sm font-semibold text-[#64715b] transition hover:bg-[#f0f4eb] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <X size={16} />
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#284615] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3f5e2a] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saving ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save size={16} />
                          Save Changes
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </section>

              {/* Right Side Account Information */}
              <div className="space-y-6">
                <section className="overflow-hidden rounded-2xl border border-[#e9ede4] bg-white shadow-[0_3px_15px_rgba(40,70,21,0.035)]">
                  <div className="h-24 bg-gradient-to-r from-[#284615] to-[#617d48]" />

                  <div className="px-5 pb-6">
                    <div className="-mt-12">
                      <div className="inline-block rounded-full border-4 border-white">
                        <Avatar
                          name={profile.name}
                          image={imagePreview}
                          size="large"
                        />
                      </div>
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-[#284615]">
                      {name || profile.name}
                    </h3>

                    <p className="mt-1 break-all text-xs text-[#89947e]">
                      {profile.email}
                    </p>

                    <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#edf3e7] px-3 py-1.5 text-xs font-bold text-[#45652e]">
                      <ShieldCheck size={14} />
                      Administrator
                    </span>

                    <div className="mt-6 space-y-4 border-t border-[#edf0e9] pt-5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f0f4eb] text-[#536b42]">
                          <Mail size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-[#9aa493]">
                            Email Address
                          </p>
                          <p className="mt-1 break-all text-xs font-semibold text-[#46543e]">
                            {profile.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f0f4eb] text-[#536b42]">
                          <Phone size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-[#9aa493]">
                            Phone Number
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[#46543e]">
                            {phone || "Not added"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f0f4eb] text-[#536b42]">
                          <ShieldCheck size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-[#9aa493]">
                            Account Type
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[#46543e]">
                            Administrator
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Security Information */}
                <section className="rounded-2xl border border-[#e9ede4] bg-white p-5 shadow-[0_3px_15px_rgba(40,70,21,0.035)] sm:p-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0f4eb] text-[#536b42]">
                      <LockKeyhole size={19} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#284615]">
                        Account Security
                      </h3>
                      <p className="text-[11px] text-[#89947e]">
                        Keep your account protected
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 rounded-xl border border-[#e4eadf] bg-[#f8faf6] p-4">
                    <div className="flex items-center gap-2">
                      <Check
                        size={15}
                        className="text-[#557c3e]"
                      />
                      <p className="text-xs font-semibold text-[#536b42]">
                        Account authenticated
                      </p>
                    </div>

                    <p className="mt-2 text-xs leading-5 text-[#89947e]">
                      Your administrator account is protected by EcoCycle authentication.
                    </p>
                  </div>
                </section>
              </div>
            </div>
          )}
        </main>

{/* Footer */}
{/* Footer */}
<footer className="mx-4 mt-5 grid grid-cols-1 items-center gap-3 border-t border-[#E8E6DC] bg-[#FAF9F4] pb-3 pt-5 text-center text-[11px] font-normal text-[#929589] sm:mx-6 sm:grid-cols-3 lg:mx-8">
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
    </div>
  );
}
