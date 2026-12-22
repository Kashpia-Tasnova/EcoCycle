
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDownRight,
  ArrowLeft,
  Bell,
  Camera,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  LayoutDashboard,
  Leaf,
  Loader2,
  LockKeyhole,
  LogOut,
  Menu,
  PackageCheck,
  Save,
  ShieldCheck,
  Truck,
  Upload,
  UserRound,
  Wallet,
  X,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

interface CustomerProfile {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  image?: string | null;
  imagePublicId?: string;
  role?: string;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const navigationItems = [
  { label: "Overview", href: "/customer/dashboard", icon: LayoutDashboard },
  {
    label: "Request Pickup",
    href: "/customer/dashboard/request-pickup",
    icon: Truck,
  },
  {
    label: "My Requests",
    href: "/customer/dashboard/requests",
    icon: PackageCheck,
  },
  {
    label: "Payment History",
    href: "/customer/dashboard/payments",
    icon: Wallet,
  },
  {
    label: "My Profile",
    href: "/customer/dashboard/profile",
    icon: UserRound,
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

function getInitials(name?: string) {
  if (!name) return "C";

  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "C"
  );
}

export default function CustomerProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [imagePreview, setImagePreview] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Password states
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Clean up temporary image preview URLs.
  useEffect(() => {
    if (!imagePreview.startsWith("blob:")) return;

    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const loadProfile = useCallback(async () => {
    setLoading(true);

    try {
      const response = await authenticatedFetch("/api/users/me");

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load your profile.");
      }

      const result = await response.json();

      if (!result.success || !result.data) {
        throw new Error(result.message || "Could not load your profile.");
      }

      const user: CustomerProfile = result.data;

      if (user.role === "admin") {
        router.replace("/admin/dashboard");
        return;
      }

      if (user.role === "operator") {
        router.replace("/operator/dashboard");
        return;
      }

      setProfile(user);
      setName(user.name || "");
      setPhone(user.phone || "");
      setImagePreview(user.image || "");
      setSelectedImage(null);
      setRemoveImage(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading your profile.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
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
      toast.error("Image size must be 5 MB or less.");
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
  };

  const handleRemovePhoto = () => {
    if (!imagePreview && !selectedImage) return;

    setImagePreview("");
    setSelectedImage(null);
    setRemoveImage(true);

    toast.success("Photo will be removed when you save your profile.");
  };

  const handleCancel = () => {
    setName(profile?.name || "");
    setPhone(profile?.phone || "");
    setImagePreview(profile?.image || "");
    setSelectedImage(null);
    setRemoveImage(false);
  };

  const handleSaveProfile = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter your name.");
      return;
    }

    setSaving(true);

    try {
      let image = profile?.image || null;
      let imagePublicId = profile?.imagePublicId || "";

      if (selectedImage) {
        const formData = new FormData();
        formData.append("profileImage", selectedImage);

        const uploadResponse = await fetch(
          `${API_URL}/api/uploads/profile-image`,
          {
            method: "POST",
            body: formData,
            credentials: "include",
          },
        );

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok || !uploadResult.success) {
          throw new Error(
            uploadResult.message || "Unable to upload your profile photo.",
          );
        }

        image = uploadResult.data.imageUrl;
        imagePublicId = uploadResult.data.publicId;
      } else if (removeImage) {
        image = null;
        imagePublicId = "";
      }

      const updateResult = await authClient.updateUser({
        name: name.trim(),
        phone: phone.trim(),
        ...(selectedImage || removeImage
          ? { image, imagePublicId }
          : {}),
      });

      if (updateResult.error) {
        throw new Error(
          updateResult.error.message || "Unable to update your profile.",
        );
      }

      const updatedProfile: CustomerProfile = {
        ...profile,
        name: name.trim(),
        phone: phone.trim(),
        image,
        imagePublicId,
      };

      setProfile(updatedProfile);
      setName(updatedProfile.name || "");
      setPhone(updatedProfile.phone || "");
      setImagePreview(updatedProfile.image || "");
      setSelectedImage(null);
      setRemoveImage(false);

      toast.success("Your profile has been updated successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong while updating your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Password update without a current-password input.
  // Backend endpoint required: PATCH /api/users/me/password
  const handleChangePassword = async () => {
    if (!newPassword || !confirmPassword) {
      toast.error("Please fill in both password fields.");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("Your new password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }

    setChangingPassword(true);

    try {
      const response = await authenticatedFetch(
        "/api/users/me/password",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ newPassword }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update your password.",
        );
      }

      setNewPassword("");
      setConfirmPassword("");
      setShowNewPassword(false);
      setShowConfirmPassword(false);

      toast.success("Your password has been updated successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong while updating your password.",
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      toast.success("You have been logged out.");
      router.replace("/login");
    } catch {
      toast.error("Unable to log out. Please try again.");
    }
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/customer/dashboard");
    }
  };

  const hasChanges =
    name.trim() !== (profile?.name || "") ||
    phone.trim() !== (profile?.phone || "") ||
    selectedImage !== null ||
    removeImage;

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#1B1C19]">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col border-r border-[#E8E6DC] bg-white px-5 py-7 lg:flex">
          <Link href="/" className="flex items-center gap-3 px-2">
            <Image
              src="/images/ecocycle-logo.png"
              alt="EcoCycle logo"
              width={44}
              height={44}
              priority
              className="h-11 w-11 object-contain"
            />
            <span className="font-[family-name:var(--font-plus-jakarta-sans)] text-xl font-extrabold tracking-tight text-[#284615]">
              EcoCycle
            </span>
          </Link>

          <div className="mt-12 mb-3">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#929589]">
              Workspace
            </p>

            <nav className="space-y-1.5">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const active = item.href === "/customer/dashboard/profile";

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      active
                        ? "bg-[#284615] text-white shadow-sm"
                        : "text-[#62685A] hover:bg-[#F5F4EF] hover:text-[#284615]"
                    }`}
                  >
                    <Icon size={18} />
                    {item.label}
                    {active && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto">
            <div className="rounded-2xl bg-[#F5F4EF] p-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6EBDD] text-[#284615]">
                <Leaf size={19} />
              </div>
              <p className="mt-3 text-sm font-bold text-[#284615]">
                Small actions, greener communities.
              </p>
              <p className="mt-1 text-xs leading-5 text-[#74796D]">
                Manage your waste responsibly with EcoCycle.
              </p>
            </div>

            <button
              type="button"
              onClick={handleBack}
              className="mb-2 mt-5 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#556349] transition hover:bg-[#F0F2EB] hover:text-[#284615]"
            >
              <ArrowLeft size={18} />
              Back
            </button>

            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#62685A] transition hover:bg-[#F5F4EF] hover:text-[#284615]"
            >
              <ArrowDownRight size={18} />
              Public Website
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#9A4B35] transition hover:bg-[#FBF0EC]"
            >
              <LogOut size={18} />
              Log out
            </button>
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
                className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-white px-5 py-7 shadow-2xl lg:hidden"
              >
                <div className="flex items-center justify-between">
                  <Link href="/" className="flex items-center gap-3">
                    <Image
                      src="/images/ecocycle-logo.png"
                      alt="EcoCycle logo"
                      width={44}
                      height={44}
                      priority
                      className="h-11 w-11 object-contain"
                    />
                    <span className="text-xl font-extrabold text-[#284615]">
                      EcoCycle
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="rounded-lg p-2 text-[#62685A] hover:bg-[#F5F4EF]"
                  >
                    <X size={21} />
                  </button>
                </div>

                <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#929589]">
                  Workspace
                </p>

                <nav className="space-y-1.5">
                  {navigationItems.map((item) => {
                    const Icon = item.icon;
                    const active = item.href === "/customer/dashboard/profile";

                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                          active
                            ? "bg-[#284615] text-white"
                            : "text-[#62685A] hover:bg-[#F5F4EF]"
                        }`}
                      >
                        <Icon size={18} />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>

                <div className="mt-auto space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleBack();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#556349] transition hover:bg-[#F0F2EB] hover:text-[#284615]"
                  >
                    <ArrowLeft size={18} />
                    Back
                  </button>

                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#62685A] hover:bg-[#F5F4EF]"
                  >
                    <ArrowDownRight size={18} />
                    Public Website
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#9A4B35] hover:bg-[#FBF0EC]"
                  >
                    <LogOut size={18} />
                    Log out
                  </button>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          {/* Header */}
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E8E6DC] bg-[#FAF9F4]/95 px-5 backdrop-blur-md md:px-8">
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
                  My Profile
                </p>
                <p className="hidden text-xs text-[#74796D] sm:block">
                  Manage your personal information and account details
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
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E6DC] bg-white text-[#556349] transition hover:border-[#C8D0BE] hover:text-[#284615]"
                >
                  <Bell size={19} />
                </button>

                <AnimatePresence>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-14 z-50 w-[min(320px,calc(100vw-40px))] rounded-2xl border border-[#E8E6DC] bg-white p-4 shadow-xl"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-[#1B1C19]">
                          Notifications
                        </h3>
                        <span className="rounded-full bg-[#F5F4EF] px-2.5 py-1 text-[10px] font-semibold text-[#74796D]">
                          0 new
                        </span>
                      </div>

                      <div className="py-8 text-center">
                        <Bell size={25} className="mx-auto text-[#A3A797]" />
                        <p className="mt-3 text-sm font-semibold text-[#556349]">
                          You&apos;re all caught up
                        </p>
                        <p className="mt-1 text-xs text-[#929589]">
                          Updates about your collection requests will appear
                          here.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Profile dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(!profileMenuOpen);
                    setNotificationsOpen(false);
                  }}
                  aria-expanded={profileMenuOpen}
                  aria-label="Open profile menu"
                  className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-[#F0EFE8] sm:gap-3"
                >
                  <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#E6EBDD] text-xs font-bold text-[#284615]">
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt={profile?.name || "Profile"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(profile?.name)
                    )}
                  </div>

                  <div className="hidden text-left sm:block">
                    <p className="max-w-[130px] truncate text-xs font-bold text-[#1B1C19]">
                      {profile?.name || "Customer"}
                    </p>
                    <p className="text-[10px] capitalize text-[#74796D]">
                      Customer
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
                          {profile?.name || "Customer"}
                        </p>
                        <p className="truncate text-xs text-[#74796D]">
                          {profile?.email}
                        </p>
                      </div>

                      <Link
                        href="/customer/dashboard/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="mt-1 flex items-center gap-3 rounded-xl bg-[#F5F4EF] px-3 py-2.5 text-sm font-semibold text-[#284615]"
                      >
                        <UserRound size={16} />
                        My Profile
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#9A4B35] hover:bg-[#FBF0EC]"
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

          <div className="mx-auto max-w-[1500px] space-y-8 px-5 py-8 md:px-8 md:py-10">
            {/* Hero */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ duration: 0.45 }}
              className="relative isolate overflow-hidden rounded-[24px] bg-[#284615] px-6 py-6 text-white shadow-sm sm:px-8 sm:py-7 lg:px-10"
            >
              <div className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full border-[38px] border-white/[0.06]" />
              <div className="pointer-events-none absolute -bottom-32 right-44 -z-10 h-64 w-64 rounded-full bg-white/[0.04]" />

              <div className="relative max-w-2xl">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#E4EBD9]">
                  <UserRound size={13} />
                  YOUR ACCOUNT
                </div>

                <h1 className="font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[36px]">
                  Your profile, your information.
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-white/75">
                  Keep your personal information up to date so we can provide
                  a smoother waste collection experience.
                </p>
              </div>
            </motion.section>

            {loading ? (
              <div className="grid gap-5 lg:grid-cols-[1.5fr_0.85fr]">
                <div className="h-[430px] animate-pulse rounded-[20px] border border-[#E8E6DC] bg-white" />
                <div className="h-[300px] animate-pulse rounded-[20px] border border-[#E8E6DC] bg-white" />
              </div>
            ) : (
              <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_0.85fr]">
                {/* Left column */}
                <div className="min-w-0">
                  {/* Personal Information and Password */}
                  <motion.section
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    transition={{ duration: 0.45, delay: 0.08 }}
                    className="overflow-hidden rounded-[20px] border border-[#E8E6DC] bg-white"
                  >
                    <div className="border-b border-[#E8E6DC] px-5 py-5 sm:px-7">
                      <h2 className="text-[16px] font-extrabold text-[#284615]">
                        Personal Information
                      </h2>
                      <p className="mt-1 text-[11px] text-[#929589]">
                        Update your profile details, profile photo, and
                        password.
                      </p>
                    </div>

                    <form onSubmit={handleSaveProfile} className="p-5 sm:p-7">
                      {/* Profile photo */}
                      <div className="mb-8 flex flex-col gap-5 border-b border-[#EEEDE6] pb-7 sm:flex-row sm:items-center">
                        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-[#EFF2E9] bg-[#E6EBDD] text-2xl font-extrabold text-[#284615]">
                          {imagePreview ? (
                            <img
                              src={imagePreview}
                              alt="Customer profile"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            getInitials(name || profile?.name)
                          )}

                          <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#284615] text-white">
                            <Camera size={13} />
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-extrabold text-[#284615]">
                            Profile Photo
                          </h3>
                          <p className="mt-1 text-xs leading-5 text-[#929589]">
                            Choose a photo that represents you. JPG, PNG,
                            WebP, or AVIF. Maximum size 5 MB.
                          </p>

                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#284615] px-4 py-2.5 text-[11px] font-bold text-white transition hover:bg-[#3F5E2A]">
                              <Upload size={14} />
                              Upload Photo
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/avif"
                                onChange={handleImageChange}
                                className="hidden"
                              />
                            </label>

                            {imagePreview && (
                              <button
                                type="button"
                                onClick={handleRemovePhoto}
                                className="inline-flex items-center gap-2 rounded-xl border border-[#E8D5D0] px-4 py-2.5 text-[11px] font-bold text-[#A65B50] transition hover:bg-[#FBF0EC]"
                              >
                                <Trash2 size={14} />
                                Remove Photo
                              </button>
                            )}
                          </div>

                          {selectedImage && (
                            <p className="mt-2 truncate text-[10px] font-medium text-[#556D3B]">
                              Selected: {selectedImage.name}
                            </p>
                          )}

                          {removeImage && (
                            <p className="mt-2 text-[10px] font-medium text-[#A65B50]">
                              Your photo will be removed after saving.
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Personal information fields */}
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="customer-name"
                            className="mb-2 block text-[11px] font-bold text-[#556349]"
                          >
                            Full Name <span className="text-[#B45309]">*</span>
                          </label>
                          <input
                            id="customer-name"
                            type="text"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            placeholder="Enter your full name"
                            required
                            maxLength={100}
                            className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A1A397] focus:border-[#82966D] focus:bg-white"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="customer-email"
                            className="mb-2 block text-[11px] font-bold text-[#556349]"
                          >
                            Email Address
                          </label>
                          <input
                            id="customer-email"
                            type="email"
                            value={profile?.email || ""}
                            readOnly
                            className="h-12 w-full cursor-not-allowed rounded-xl border border-[#E8E6DC] bg-[#F2F1EB] px-4 text-sm text-[#74796D] outline-none"
                          />
                          <p className="mt-2 text-[10px] text-[#929589]">
                            Your registered email address cannot be changed
                            here.
                          </p>
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="customer-phone"
                            className="mb-2 block text-[11px] font-bold text-[#556349]"
                          >
                            Phone Number
                          </label>
                          <input
                            id="customer-phone"
                            type="tel"
                            value={phone}
                            onChange={(event) => setPhone(event.target.value)}
                            placeholder="Enter your phone number"
                            maxLength={20}
                            className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A1A397] focus:border-[#82966D] focus:bg-white"
                          />
                        </div>
                      </div>

                      {/* Change password - directly after Phone Number */}
                      <div className="mt-8 border-t border-[#EEEDE6] pt-7">
                        <div className="mb-5 flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6EBDD] text-[#284615]">
                            <LockKeyhole size={19} />
                          </div>
                          <div>
                            <h3 className="text-sm font-extrabold text-[#284615]">
                              Change Password
                            </h3>
                            <p className="mt-1 text-[11px] text-[#929589]">
                              Choose a new password for your account.
                            </p>
                          </div>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                          {/* New Password */}
                          <div>
                            <label
                              htmlFor="new-password"
                              className="mb-2 block text-[11px] font-bold text-[#556349]"
                            >
                              New Password
                            </label>

                            <div className="relative">
                              <input
                                id="new-password"
                                type={showNewPassword ? "text" : "password"}
                                value={newPassword}
                                onChange={(event) =>
                                  setNewPassword(event.target.value)
                                }
                                placeholder="Enter new password"
                                autoComplete="new-password"
                                minLength={8}
                                className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 pr-12 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A1A397] focus:border-[#82966D] focus:bg-white [&::-ms-reveal]:hidden [&::-ms-clear]:hidden"
                              />

                              <button
                                type="button"
                                onClick={() =>
                                  setShowNewPassword(!showNewPassword)
                                }
                                aria-label={
                                  showNewPassword
                                    ? "Hide new password"
                                    : "Show new password"
                                }
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#929589] transition hover:text-[#284615]"
                              >
                                {showNewPassword ? (
                                  <EyeOff size={17} />
                                ) : (
                                  <Eye size={17} />
                                )}
                              </button>
                            </div>

                            <p className="mt-2 text-[10px] text-[#929589]">
                              Use at least 8 characters.
                            </p>
                          </div>

                          {/* Confirm Password */}
                          <div>
                            <label
                              htmlFor="confirm-password"
                              className="mb-2 block text-[11px] font-bold text-[#556349]"
                            >
                              Confirm New Password
                            </label>

                            <div className="relative">
                              <input
                                id="confirm-password"
                                type={
                                  showConfirmPassword ? "text" : "password"
                                }
                                value={confirmPassword}
                                onChange={(event) =>
                                  setConfirmPassword(event.target.value)
                                }
                                placeholder="Confirm new password"
                                autoComplete="new-password"
                                minLength={8}
                                className="h-12 w-full rounded-xl border border-[#E8E6DC] bg-[#FAF9F4] px-4 pr-12 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A1A397] focus:border-[#82966D] focus:bg-white [&::-ms-reveal]:hidden [&::-ms-clear]:hidden"
                              />

                              <button
                                type="button"
                                onClick={() =>
                                  setShowConfirmPassword(!showConfirmPassword)
                                }
                                aria-label={
                                  showConfirmPassword
                                    ? "Hide confirm password"
                                    : "Show confirm password"
                                }
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#929589] transition hover:text-[#284615]"
                              >
                                {showConfirmPassword ? (
                                  <EyeOff size={17} />
                                ) : (
                                  <Eye size={17} />
                                )}
                              </button>
                            </div>

                            {confirmPassword.length > 0 && (
                              <p
                                className={`mt-2 text-[10px] font-medium ${
                                  newPassword === confirmPassword
                                    ? "text-[#557c3e]"
                                    : "text-[#A65B50]"
                                }`}
                              >
                                {newPassword === confirmPassword
                                  ? "Passwords match."
                                  : "Passwords do not match."}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-5 rounded-xl border border-[#DDE5D5] bg-[#EFF2E9] p-4">
                          <div className="flex items-start gap-2">
                            <ShieldCheck
                              size={17}
                              className="mt-0.5 shrink-0 text-[#45652e]"
                            />
                            <p className="text-[11px] leading-5 text-[#64715b]">
                              Your new password must contain at least 8
                              characters. Keep it private and do not share it
                              with anyone.
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 flex justify-end">
                          <button
                            type="button"
                            onClick={handleChangePassword}
                            disabled={
                              changingPassword ||
                              !newPassword ||
                              !confirmPassword
                            }
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                          >
                            {changingPassword ? (
                              <>
                                <Loader2
                                  size={15}
                                  className="animate-spin"
                                />
                                Updating Password...
                              </>
                            ) : (
                              <>
                                <LockKeyhole size={15} />
                                Update Password
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Profile form actions */}
                      <div className="mt-8 flex flex-col-reverse justify-end gap-3 border-t border-[#EEEDE6] pt-6 sm:flex-row">
                        <button
                          type="button"
                          onClick={handleCancel}
                          disabled={saving || !hasChanges}
                          className="inline-flex items-center justify-center rounded-xl border border-[#D8DACE] px-5 py-3 text-xs font-bold text-[#556D3B] transition hover:bg-[#FAF9F4] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Discard Changes
                        </button>

                        <button
                          type="submit"
                          disabled={saving || !hasChanges}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {saving ? (
                            <>
                              <Loader2 size={15} className="animate-spin" />
                              Saving Changes...
                            </>
                          ) : (
                            <>
                              <Save size={15} />
                              Save Changes
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </motion.section>
                </div>

                {/* Right side profile information */}
                <motion.div
                  variants={fadeUp}
                  initial="hidden"
                  animate="visible"
                  transition={{ duration: 0.45, delay: 0.14 }}
                  className="space-y-5"
                >
                  <section className="overflow-hidden rounded-[20px] border border-[#E8E6DC] bg-white">
                    <div className="border-b border-[#E8E6DC] px-5 py-5">
                      <h2 className="text-[15px] font-extrabold text-[#284615]">
                        Account Overview
                      </h2>
                      <p className="mt-1 text-[11px] text-[#929589]">
                        Your EcoCycle account information
                      </p>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E6EBDD] text-lg font-extrabold text-[#284615]">
                          {imagePreview ? (
                            <img
                              src={imagePreview}
                              alt={profile?.name || "Customer"}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            getInitials(name || profile?.name)
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-[#284615]">
                            {profile?.name || "Customer"}
                          </p>
                          <p className="mt-1 truncate text-[11px] text-[#929589]">
                            {profile?.email}
                          </p>
                          <span className="mt-2 inline-flex rounded-full bg-[#EFF2E9] px-2.5 py-1 text-[9px] font-bold capitalize text-[#556D3B]">
                            {profile?.role || "Customer"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 space-y-3 border-t border-[#EEEDE6] pt-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[10px] text-[#929589]">
                            Account Type
                          </span>
                          <span className="text-[10px] font-bold capitalize text-[#556D3B]">
                            Customer
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[10px] text-[#929589]">
                            Phone Number
                          </span>
                          <span className="max-w-[160px] truncate text-[10px] font-semibold text-[#556D3B]">
                            {profile?.phone || "Not added"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[10px] text-[#929589]">
                            Profile Photo
                          </span>
                          <span className="text-[10px] font-semibold text-[#556D3B]">
                            {imagePreview ? "Added" : "Not added"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-[20px] border border-[#DDE5D5] bg-[#EFF2E9] p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#284615]">
                      <ShieldCheck size={20} />
                    </div>

                    <h3 className="mt-4 text-sm font-extrabold text-[#284615]">
                      Your Account Security
                    </h3>
                    <p className="mt-2 text-xs leading-5 text-[#74796D]">
                      Keep your contact information accurate. Your account
                      access and registered email are managed securely by
                      EcoCycle.
                    </p>

                    <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold text-[#556D3B]">
                      <CheckCircle2 size={14} />
                      Protected account information
                    </div>
                  </section>

                  <section className="rounded-[20px] border border-[#E8E6DC] bg-white p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF2E9] text-[#284615]">
                        <Leaf size={19} />
                      </div>

                      <div>
                        <h3 className="text-xs font-extrabold text-[#284615]">
                          Keep making a difference
                        </h3>
                        <p className="mt-1 text-[10px] text-[#929589]">
                          Every responsible action matters.
                        </p>
                      </div>
                    </div>

                    <Link
                      href="/customer/dashboard/request-pickup"
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#284615] px-4 py-3 text-[11px] font-bold text-white transition hover:bg-[#3F5E2A]"
                    >
                      <Truck size={14} />
                      Request a Pickup
                    </Link>
                  </section>
                </motion.div>
              </div>
            )}

            {/* Footer */}
            <footer className="pb-3 pt-1 text-center text-xs text-[#929589]">
              © {new Date().getFullYear()} EcoCycle. Building a cleaner
              tomorrow, together.
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
