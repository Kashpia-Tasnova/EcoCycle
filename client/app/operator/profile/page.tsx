
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  Bell,
  Camera,
  Check,
  ChevronDown,
  ClipboardList,
  Clock3,
  ImagePlus,
  LayoutDashboard,
  Leaf,
  Loader2,
  LogOut,
  Menu,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

type OperatorProfile = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  image?: string | null;
  imagePublicId?: string;
};

type ServiceArea = {
  id: string;
  name: string;
  city?: string;
  district?: string;
};

type ProfileResponse = {
  success: boolean;
  message?: string;
  data: OperatorProfile;
};

type ServiceAreasResponse = {
  success: boolean;
  message?: string;
  data: ServiceArea[];
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const navigation = [
  {
    label: "Overview",
    href: "/operator/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "My Assigned Requests",
    href: "/operator/requests",
    icon: ClipboardList,
  },
  {
    label: "Recycling Management",
    href: "/operator/recycling",
    icon: Activity,
  },
  {
    label: "My Profile",
    href: "/operator/profile",
    icon: UserRound,
  },
];

const inputClass =
  "w-full rounded-xl border border-[#E3E3DE] bg-white px-4 py-3 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#9A9D94] focus:border-[#556349] focus:ring-2 focus:ring-[#556349]/10";

export default function OperatorProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<OperatorProfile | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [serviceAreasOpen, setServiceAreasOpen] = useState(false);
  const [serviceAreasLoading, setServiceAreasLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  const loadServiceAreas = useCallback(async () => {
    try {
      setServiceAreasLoading(true);

      const response = await authenticatedFetch(
        "/api/operators/my-service-areas"
      );

      const result =
        (await response.json()) as ServiceAreasResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load your assigned service areas."
        );
      }

      setServiceAreas(
        Array.isArray(result.data) ? result.data : []
      );
    } catch (error) {
      console.error("Service areas loading error:", error);

      setServiceAreas([]);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load your assigned service areas."
      );
    } finally {
      setServiceAreasLoading(false);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);

      const response = await authenticatedFetch("/api/users/me");
      const result = (await response.json()) as ProfileResponse;

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message || "Unable to load your profile."
        );
      }

      const user = result.data;

      if (user.role === "admin") {
        router.replace("/admin/dashboard");
        return;
      }

      if (user.role === "customer") {
        router.replace("/customer/dashboard");
        return;
      }

      if (user.role !== "operator") {
        router.replace("/login");
        return;
      }

      setProfile(user);
      setName(user.name || "");
      setPhone(user.phone || "");
      setImagePreview(user.image || null);
      setSelectedImage(null);
      setRemoveImage(false);

      await loadServiceAreas();
    } catch (error) {
      console.error("Profile loading error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  }, [router, loadServiceAreas]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleImageSelect = (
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
      toast.error("Only JPG, PNG, WebP, and AVIF images are allowed.");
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

    event.target.value = "";
  };

  const handleRemovePhoto = () => {
    if (!imagePreview && !selectedImage) return;

    if (imagePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    setSelectedImage(null);
    setImagePreview(null);
    setRemoveImage(true);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    toast.success("Profile photo removed. Save changes to confirm.");
  };

  const uploadProfileImage = async (): Promise<{
    imageUrl: string;
    publicId: string;
  } | null> => {
    if (!selectedImage) return null;

    const formData = new FormData();
    formData.append("profileImage", selectedImage);

    const response = await fetch(
      `${API_URL}/api/uploads/profile-image`,
      {
        method: "POST",
        body: formData,
        credentials: "include",
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Unable to upload your profile image."
      );
    }

    return {
      imageUrl: result.data.imageUrl,
      publicId: result.data.publicId,
    };
  };

  const handleSave = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!profile) return;

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      toast.error("Please enter your name.");
      return;
    }

    if (trimmedName.length < 2) {
      toast.error("Name must contain at least 2 characters.");
      return;
    }

    setSaving(true);

    try {
      let uploadedImage: {
        imageUrl: string;
        publicId: string;
      } | null = null;

      if (selectedImage) {
        setUploading(true);
        uploadedImage = await uploadProfileImage();
        setUploading(false);
      }

      const updateData: {
        name: string;
        phone: string;
        image?: string | null;
        imagePublicId?: string;
      } = {
        name: trimmedName,
        phone: trimmedPhone,
      };

      if (uploadedImage) {
        updateData.image = uploadedImage.imageUrl;
        updateData.imagePublicId = uploadedImage.publicId;
      } else if (removeImage) {
        updateData.image = null;
        updateData.imagePublicId = "";
      }

      const result = await authClient.updateUser(updateData);

      if (result.error) {
        throw new Error(
          result.error.message || "Unable to update your profile."
        );
      }

      const updatedProfile: OperatorProfile = {
        ...profile,
        name: trimmedName,
        phone: trimmedPhone,
        image: uploadedImage
          ? uploadedImage.imageUrl
          : removeImage
            ? null
            : profile.image || null,
        imagePublicId: uploadedImage
          ? uploadedImage.publicId
          : removeImage
            ? undefined
            : profile.imagePublicId,
      };

      setProfile(updatedProfile);
      setName(trimmedName);
      setPhone(trimmedPhone);
      setSelectedImage(null);
      setImagePreview(updatedProfile.image || null);
      setRemoveImage(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      toast.success("Profile updated successfully.");
    } catch (error) {
      console.error("Profile update error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  const handleCancel = () => {
    if (!profile) return;

    if (imagePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    setName(profile.name || "");
    setPhone(profile.phone || "");
    setSelectedImage(null);
    setImagePreview(profile.image || null);
    setRemoveImage(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleLogout = async () => {
    try {
      setSigningOut(true);
      await authClient.signOut();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("Unable to log out. Please try again.");
      setSigningOut(false);
    }
  };

  const hasChanges =
    !!profile &&
    (name.trim() !== (profile.name || "") ||
      phone.trim() !== (profile.phone || "") ||
      !!selectedImage ||
      removeImage);

  const initials = (profile?.name || "Operator")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#1B1C19]">
      {/* Mobile drawer backdrop */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation"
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
              transition={{ duration: 0.25 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-white shadow-2xl lg:hidden"
            >
              <SidebarContent
                activeHref="/operator/profile"
                onNavigate={() => setMobileMenuOpen(false)}
                onLogout={handleLogout}
                signingOut={signingOut}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-[#EAEAE4] bg-white lg:flex lg:flex-col">
        <SidebarContent
          activeHref="/operator/profile"
          onNavigate={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
          signingOut={signingOut}
        />
      </aside>

      {/* Main section */}
      <div className="min-h-screen lg:pl-[260px]">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#EAEAE4] bg-white/95 px-4 backdrop-blur-md sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EAEAE4] text-[#284615] transition hover:bg-[#F5F4EF] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <div>
              <p className="text-xs font-medium text-[#85897E]">
                Operator Workspace
              </p>
              <h1 className="text-lg font-semibold text-[#284615]">
                My Profile
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationOpen((value) => !value);
                  setProfileMenuOpen(false);
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#EAEAE4] text-[#556349] transition hover:bg-[#F5F4EF]"
                aria-label="Notifications"
              >
                <Bell size={19} />
              </button>

              <AnimatePresence>
                {notificationOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 top-12 z-50 w-[280px] rounded-2xl border border-[#EAEAE4] bg-white p-4 shadow-xl sm:w-[320px]"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#284615]">
                        Notifications
                      </h3>

                      <button
                        type="button"
                        onClick={() => setNotificationOpen(false)}
                        className="text-[#85897E] hover:text-[#284615]"
                        aria-label="Close notifications"
                      >
                        <X size={17} />
                      </button>
                    </div>

                    <div className="rounded-xl bg-[#FAF9F4] p-4 text-center">
                      <Bell
                        size={22}
                        className="mx-auto mb-2 text-[#8A967E]"
                      />
                      <p className="text-sm font-medium text-[#284615]">
                        You&apos;re all caught up
                      </p>
                      <p className="mt-1 text-xs text-[#85897E]">
                        New notifications will appear here.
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
                  setProfileMenuOpen((value) => !value);
                  setNotificationOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-[#EAEAE4] p-1.5 pr-2 transition hover:bg-[#F5F4EF] sm:gap-3 sm:pr-3"
              >
                <ProfileAvatar
                  image={imagePreview}
                  initials={initials}
                  size="small"
                />

                <div className="hidden text-left sm:block">
                  <p className="max-w-[130px] truncate text-xs font-semibold text-[#284615]">
                    {profile?.name || "Operator"}
                  </p>
                  <p className="text-[10px] text-[#85897E]">
                    Operator
                  </p>
                </div>

                <ChevronDown
                  size={15}
                  className="hidden text-[#85897E] sm:block"
                />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 top-14 z-50 w-[230px] overflow-hidden rounded-2xl border border-[#EAEAE4] bg-white shadow-xl"
                  >
                    <div className="border-b border-[#EAEAE4] p-4">
                      <p className="truncate text-sm font-semibold text-[#284615]">
                        {profile?.name || "Operator"}
                      </p>
                      <p className="mt-1 truncate text-xs text-[#85897E]">
                        {profile?.email || ""}
                      </p>
                    </div>

                    <div className="p-2">
                      <Link
                        href="/operator/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-3 rounded-xl bg-[#F5F4EF] px-3 py-2.5 text-sm font-medium text-[#284615]"
                      >
                        <UserRound size={17} />
                        My Profile
                      </Link>

                      <button
                        type="button"
                        disabled={signingOut}
                        onClick={handleLogout}
                        className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#A34332] transition hover:bg-[#FFF3F0] disabled:opacity-60"
                      >
                        {signingOut ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <LogOut size={17} />
                        )}
                        Logout
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 py-7 sm:px-7 sm:py-9">
          {/* Page heading */}
          <div className="mb-7">
            <div className="flex items-center gap-2 text-xs font-medium text-[#85897E]">
              <Link
                href="/operator/dashboard"
                className="transition hover:text-[#284615]"
              >
                Dashboard
              </Link>
              <span>/</span>
              <span className="text-[#556349]">My Profile</span>
            </div>

            <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#284615] sm:text-3xl">
                  Profile Settings
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#777C70]">
                  Manage your personal information and profile photo.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void loadProfile()}
                disabled={loading}
                className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#E3E3DE] bg-white px-4 py-2.5 text-sm font-medium text-[#556349] transition hover:bg-[#F5F4EF] disabled:opacity-60"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          </div>

          {loading ? (
            <ProfileLoading />
          ) : profile ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              {/* Main profile form */}
              <form onSubmit={handleSave} className="space-y-6">
                {/* Profile photo card */}
                <section className="overflow-hidden rounded-2xl border border-[#EAEAE4] bg-white shadow-[0_3px_15px_rgba(40,70,21,0.035)]">
                  <div className="border-b border-[#F0F0EB] px-5 py-5 sm:px-7">
                    <h3 className="text-base font-semibold text-[#284615]">
                      Profile Photo
                    </h3>
                    <p className="mt-1 text-xs text-[#85897E]">
                      Your photo helps identify your operator account.
                    </p>
                  </div>

                  <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:px-7 sm:py-6">
                    <div className="relative w-fit">
                      <ProfileAvatar
                        image={imagePreview}
                        initials={initials}
                        size="large"
                      />

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#284615] text-white shadow-md transition hover:bg-[#3F5E2A]"
                        aria-label="Change profile photo"
                      >
                        <Camera size={16} />
                      </button>
                    </div>

                    <div className="flex-1">
                      <p className="text-sm font-semibold text-[#284615]">
                        {profile.name}
                      </p>
                      <p className="mt-1 text-xs text-[#85897E]">
                        {profile.email}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#284615] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3F5E2A]"
                        >
                          <ImagePlus size={15} />
                          Upload photo
                        </button>

                        {imagePreview && (
                          <button
                            type="button"
                            onClick={handleRemovePhoto}
                            disabled={saving}
                            className="inline-flex items-center gap-2 rounded-xl border border-[#F0D8D3] bg-white px-4 py-2.5 text-xs font-semibold text-[#A34332] transition hover:bg-[#FFF3F0] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 size={15} />
                            Remove photo
                          </button>
                        )}
                      </div>

                      <p className="mt-3 text-[11px] leading-5 text-[#96998F]">
                        JPG, PNG, WebP, or AVIF. Maximum file size: 5 MB.
                      </p>

                      {selectedImage && (
                        <p className="mt-1 break-all text-xs font-medium text-[#556349]">
                          Selected: {selectedImage.name}
                        </p>
                      )}

                      {removeImage && (
                        <p className="mt-1 text-xs font-medium text-[#A34332]">
                          Photo will be removed when you save changes.
                        </p>
                      )}
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                  </div>
                </section>

                {/* Personal information */}
                <section className="overflow-hidden rounded-2xl border border-[#EAEAE4] bg-white shadow-[0_3px_15px_rgba(40,70,21,0.035)]">
                  <div className="border-b border-[#F0F0EB] px-5 py-5 sm:px-7">
                    <h3 className="text-base font-semibold text-[#284615]">
                      Personal Information
                    </h3>
                    <p className="mt-1 text-xs text-[#85897E]">
                      Update the contact information associated with your account.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:px-7 sm:py-6">
                    <div>
                      <label
                        htmlFor="operator-name"
                        className="mb-2 block text-xs font-semibold text-[#555B4E]"
                      >
                        Full Name <span className="text-[#B45309]">*</span>
                      </label>

                      <div className="relative">
                        <UserRound
                          size={17}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#92978A]"
                        />
                        <input
                          id="operator-name"
                          type="text"
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                          placeholder="Enter your full name"
                          maxLength={100}
                          required
                          className={`${inputClass} pl-11`}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="operator-phone"
                        className="mb-2 block text-xs font-semibold text-[#555B4E]"
                      >
                        Phone Number
                      </label>

                      <input
                        id="operator-phone"
                        type="tel"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        placeholder="Enter your phone number"
                        maxLength={25}
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="operator-email"
                        className="mb-2 block text-xs font-semibold text-[#555B4E]"
                      >
                        Email Address
                      </label>

                      <input
                        id="operator-email"
                        type="email"
                        value={profile.email}
                        readOnly
                        className={`${inputClass} cursor-not-allowed bg-[#F8F8F5] text-[#85897E]`}
                      />

                      <p className="mt-2 text-[11px] text-[#96998F]">
                        Your email address cannot be changed from this page.
                      </p>
                    </div>

                    {/* Assigned service areas: read-only dropdown */}
                    <div className="sm:col-span-2">
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <label className="block text-xs font-semibold text-[#555B4E]">
                          Assigned Service Areas
                        </label>

                        <span className="rounded-full bg-[#EEF2E9] px-2.5 py-1 text-[10px] font-semibold text-[#556349]">
                          Admin managed
                        </span>
                      </div>

                      <div className="overflow-hidden rounded-xl border border-[#E3E3DE] bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            setServiceAreasOpen((value) => !value)
                          }
                          disabled={
                            serviceAreasLoading ||
                            serviceAreas.length === 0
                          }
                          aria-expanded={serviceAreasOpen}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#F8F9F6] disabled:cursor-not-allowed disabled:hover:bg-white"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2E9] text-[#556349]">
                              <Leaf size={17} />
                            </div>

                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#284615]">
                                {serviceAreasLoading
                                  ? "Loading assigned areas..."
                                  : serviceAreas.length > 0
                                    ? `${serviceAreas.length} active ${
                                        serviceAreas.length === 1
                                          ? "service area"
                                          : "service areas"
                                      } assigned`
                                    : "No active service areas assigned"}
                              </p>

                              <p className="mt-0.5 text-[11px] text-[#85897E]">
                                {serviceAreas.length > 0
                                  ? "View your assigned collection coverage"
                                  : "Contact your administrator for assignment details"}
                              </p>
                            </div>
                          </div>

                          {serviceAreasLoading ? (
                            <Loader2
                              size={17}
                              className="shrink-0 animate-spin text-[#556349]"
                            />
                          ) : (
                            <ChevronDown
                              size={18}
                              className={`shrink-0 text-[#85897E] transition-transform ${
                                serviceAreasOpen ? "rotate-180" : ""
                              }`}
                            />
                          )}
                        </button>

                        <AnimatePresence initial={false}>
                          {serviceAreasOpen &&
                            serviceAreas.length > 0 && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <div className="space-y-2 border-t border-[#EAEAE4] bg-[#FAFAF7] p-3">
                                  {serviceAreas.map((area) => (
                                    <div
                                      key={area.id}
                                      className="flex items-start gap-3 rounded-xl border border-[#EAEAE4] bg-white p-3"
                                    >
                                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2E9] text-[#556349]">
                                        <Leaf size={15} />
                                      </div>

                                      <div className="min-w-0 flex-1">
                                        <p className="text-sm font-semibold text-[#284615]">
                                          {area.name}
                                        </p>

                                        <p className="mt-1 text-xs text-[#85897E]">
                                          {[area.city, area.district]
                                            .filter(Boolean)
                                            .join(", ") ||
                                            "Location details unavailable"}
                                        </p>
                                      </div>

                                      <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EEF2E9] px-2 py-1 text-[10px] font-semibold text-[#556349]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#556349]" />
                                        Active
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                        </AnimatePresence>
                      </div>

                      <p className="mt-2 text-[11px] leading-5 text-[#96998F]">
                        Your assigned areas are managed by the EcoCycle
                        administrator. You can view them here but cannot
                        change your assignments.
                      </p>
                    </div>
                  </div>
                </section>

                {/* Account details */}
                <section className="overflow-hidden rounded-2xl border border-[#EAEAE4] bg-white shadow-[0_3px_15px_rgba(40,70,21,0.035)]">
                  <div className="border-b border-[#F0F0EB] px-5 py-5 sm:px-7">
                    <h3 className="text-base font-semibold text-[#284615]">
                      Account Information
                    </h3>
                    <p className="mt-1 text-xs text-[#85897E]">
                      Your account role and identification details.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:px-7 sm:py-6">
                    <div>
                      <p className="mb-2 text-xs font-semibold text-[#85897E]">
                        Account Role
                      </p>
                      <div className="flex items-center gap-2 rounded-xl bg-[#F5F4EF] px-4 py-3">
                        <ShieldCheck
                          size={17}
                          className="text-[#556349]"
                        />
                        <span className="text-sm font-semibold capitalize text-[#284615]">
                          {profile.role || "Operator"}
                        </span>
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold text-[#85897E]">
                        Account ID
                      </p>
                      <div className="rounded-xl bg-[#F5F4EF] px-4 py-3">
                        <span className="break-all font-mono text-xs text-[#556349]">
                          {profile.id}
                        </span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Form actions */}
                <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={saving || !hasChanges}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E3E3DE] bg-white px-5 py-3 text-sm font-semibold text-[#62685B] transition hover:bg-[#F5F4EF] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <X size={16} />
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || !hasChanges}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        {uploading
                          ? "Uploading photo..."
                          : "Saving changes..."}
                      </>
                    ) : (
                      <>
                        <Save size={17} />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Right information column */}
              <div className="space-y-6">
                {/* Operator information card */}
                <section className="overflow-hidden rounded-2xl border border-[#EAEAE4] bg-white shadow-[0_3px_15px_rgba(40,70,21,0.035)]">
                  <div className="bg-[#284615] px-5 py-6 text-white">
                    <div className="flex items-center gap-2">
                      <Leaf size={18} />
                      <span className="text-xs font-semibold tracking-wide text-white/80">
                        ECOCYCLE OPERATOR
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-3">
                      <ProfileAvatar
                        image={imagePreview}
                        initials={initials}
                        size="medium"
                        bordered
                      />

                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold">
                          {profile.name}
                        </h3>
                        <p className="mt-1 text-xs text-white/70">
                          Operator Account
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0F3EC] text-[#556349]">
                        <ShieldCheck size={17} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#284615]">
                          Role-based access
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#85897E]">
                          Your operator account has access to assigned
                          collection and recycling tasks.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0F3EC] text-[#556349]">
                        <Clock3 size={17} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#284615]">
                          Keep information updated
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#85897E]">
                          Make sure your contact number is current so your
                          team can reach you.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Account security */}
                <div className="rounded-2xl border border-[#E6E9E1] bg-[#F0F3EC] p-5">
                  <div className="flex items-center gap-2 text-[#284615]">
                    <Check size={17} />
                    <p className="text-sm font-semibold">
                      Account security
                    </p>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#68745F]">
                    Your account role is managed by the EcoCycle
                    administrator. Profile editing does not change your
                    access permissions.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#EAEAE4] bg-white px-5 py-14 text-center">
              <UserRound
                size={30}
                className="mx-auto text-[#9AA28F]"
              />
              <h3 className="mt-4 text-base font-semibold text-[#284615]">
                Profile unavailable
              </h3>
              <p className="mt-2 text-sm text-[#85897E]">
                We couldn&apos;t retrieve your profile information.
              </p>
              <button
                type="button"
                onClick={() => void loadProfile()}
                className="mt-5 rounded-xl bg-[#284615] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3F5E2A]"
              >
                Try Again
              </button>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-[#EAEAE4] bg-white px-4 py-5 sm:px-7">
          <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
            <p className="text-xs text-[#85897E]">
              © {currentYear} EcoCycle. Building a cleaner tomorrow, together.
            </p>
            <p className="text-xs text-[#9A9D94]">
              Operator Workspace
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}

function SidebarContent({
  activeHref,
  onNavigate,
  onLogout,
  signingOut,
}: {
  activeHref: string;
  onNavigate: () => void;
  onLogout: () => void;
  signingOut: boolean;
}) {
  return (
    <>
      <div className="flex h-[76px] items-center border-b border-[#EAEAE4] px-6">
        <Link
          href="/operator/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3"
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
            <p className="text-lg font-bold tracking-tight text-[#284615]">
              EcoCycle
            </p>
            <p className="text-[10px] font-medium tracking-wide text-[#85897E]">
              OPERATOR WORKSPACE
            </p>
          </div>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.13em] text-[#A0A398]">
          Workspace
        </p>

        <nav className="space-y-1.5">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = activeHref === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition ${
                  active
                    ? "bg-[#EEF2E9] text-[#284615]"
                    : "text-[#74796D] hover:bg-[#F5F4EF] hover:text-[#284615]"
                }`}
              >
                <Icon
                  size={18}
                  className={
                    active ? "text-[#284615]" : "text-[#8B9084]"
                  }
                />
                <span>{item.label}</span>

                {active && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#556349]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="my-6 border-t border-[#F0F0EB]" />

        <div className="rounded-2xl bg-[#F5F4EF] p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#556349]">
            <Leaf size={18} />
          </div>
          <p className="mt-3 text-xs font-semibold text-[#284615]">
            Making a difference
          </p>
          <p className="mt-1 text-[11px] leading-5 text-[#85897E]">
            Every collection contributes to a cleaner and greener community.
          </p>
        </div>
      </div>

      <div className="border-t border-[#EAEAE4] p-4">
        <button
          type="button"
          onClick={onLogout}
          disabled={signingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#A34332] transition hover:bg-[#FFF3F0] disabled:opacity-60"
        >
          {signingOut ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <LogOut size={18} />
          )}
          {signingOut ? "Signing out..." : "Logout"}
        </button>
      </div>
    </>
  );
}

function ProfileAvatar({
  image,
  initials,
  size,
  bordered = false,
}: {
  image?: string | null;
  initials: string;
  size: "small" | "medium" | "large";
  bordered?: boolean;
}) {
  const sizeClass = {
    small: "h-9 w-9 text-xs",
    medium: "h-14 w-14 text-base",
    large: "h-24 w-24 text-2xl",
  }[size];

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E9EEE4] font-bold text-[#284615] ${sizeClass} ${
        bordered ? "border-2 border-white/70" : ""
      }`}
    >
      {image ? (
        // The profile image is hosted by Cloudinary.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt="Profile"
          className="h-full w-full object-cover"
        />
      ) : (
        initials || "OP"
      )}
    </div>
  );
}

function ProfileLoading() {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="animate-pulse rounded-2xl border border-[#EAEAE4] bg-white p-6"
          >
            <div className="h-4 w-36 rounded bg-[#EAEAE4]" />
            <div className="mt-3 h-3 w-56 rounded bg-[#F0F0EB]" />
            <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="h-12 rounded-xl bg-[#F0F0EB]" />
              <div className="h-12 rounded-xl bg-[#F0F0EB]" />
            </div>
          </div>
        ))}
      </div>

      <div className="h-[280px] animate-pulse rounded-2xl border border-[#EAEAE4] bg-white" />
    </div>
  );
}
