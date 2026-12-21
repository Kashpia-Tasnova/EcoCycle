
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  ImagePlus,
  LayoutDashboard,
  Leaf,
  Loader2,
  LogOut,
  Menu,
  Package,
  PackageCheck,
  Scale,
  Trash2,
  Truck,
  Upload,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

interface CustomerProfile {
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
  data: CustomerProfile;
}

interface WasteCategory {
  _id: string;
  name: string;
  description: string;
  image: string;
  acceptedWaste: string[];
  pricePerKg?: number;
  isActive: boolean;
}

interface ServiceArea {
  _id: string;
  name: string;
  city: string;
  district: string;
  description?: string;
  isActive: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface WasteItemForm {
  categoryId: string;
  estimatedWeightKg: string;
  description: string;
  imageUrl: string;
  imageName: string;
  uploading: boolean;
}

interface PickupFormData {
  street: string;
  area: string;
  city: string;
  postalCode: string;
  additionalDetails: string;
  preferredDate: string;
  preferredTimeSlot: string;
  instructions: string;
}

interface SubmittedRequest {
  requestNumber?: string;
}

const navigationItems = [
  {
    label: "Overview",
    href: "/customer/dashboard",
    icon: LayoutDashboard,
  },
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

const timeSlots = [
  "09:00 AM - 12:00 PM",
  "12:00 PM - 03:00 PM",
  "03:00 PM - 06:00 PM",
];

const initialPickupData: PickupFormData = {
  street: "",
  area: "",
  city: "",
  postalCode: "",
  additionalDetails: "",
  preferredDate: "",
  preferredTimeSlot: "",
  instructions: "",
};

const inputClass =
  "mt-2 w-full rounded-xl border border-[#D8DACE] bg-white px-4 py-3 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A0A397] hover:border-[#9AA58D] focus:border-[#556349] focus:ring-2 focus:ring-[#556349]/10 disabled:cursor-not-allowed disabled:bg-[#F5F5F0]";

const labelClass = "text-sm font-semibold text-[#283323]";

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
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

function formatMoney(amount: number) {
  return `৳${amount.toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function DashboardSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-[#FAF9F4] p-5 md:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="h-10 w-64 rounded-xl bg-[#E9E8DF]" />
        <div className="h-40 rounded-3xl bg-[#E9E8DF]" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-36 rounded-2xl bg-[#E9E8DF]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function RequestPickupPage() {
  const router = useRouter();

  // Customer dashboard layout state
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Pickup form state
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [areasLoading, setAreasLoading] = useState(true);
  const [step, setStep] = useState(1);
  const [items, setItems] = useState<WasteItemForm[]>([]);
  const [pickupData, setPickupData] =
    useState<PickupFormData>(initialPickupData);
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] =
    useState<SubmittedRequest | null>(null);

  const submissionLock = useRef(false);

  const minimumDate = useMemo(() => getLocalDate(), []);

  // Load customer profile for the shared dashboard header/sidebar.
  const loadProfile = useCallback(async () => {
    try {
      setProfileLoading(true);
      setProfileError("");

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

      if (result.data.role === "admin") {
        router.replace("/admin/dashboard");
        return;
      }

      if (result.data.role === "operator") {
        router.replace("/operator/dashboard");
        return;
      }

      setProfile(result.data);
    } catch (error) {
      console.error("Customer dashboard profile error:", error);

      setProfileError(
        error instanceof Error
          ? error.message
          : "Unable to load your account information."
      );
    } finally {
      setProfileLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  // Load active categories and service areas.
  const loadFormData = useCallback(async () => {
    const apiUrl = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
    ).replace(/\/$/, "");

    try {
      setCategoriesLoading(true);

      const response = await fetch(`${apiUrl}/api/categories`, {
        cache: "no-store",
      });

      const result: ApiResponse<WasteCategory[]> = await response.json();

      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(
          result.message || "Unable to load waste categories."
        );
      }

      setCategories(result.data.filter((category) => category.isActive));
    } catch (error) {
      console.error("Category loading error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load waste categories."
      );
    } finally {
      setCategoriesLoading(false);
    }

    try {
      setAreasLoading(true);

      const response = await fetch(
        `${apiUrl}/api/service-areas/active`,
        { cache: "no-store" }
      );

      const result: ApiResponse<ServiceArea[]> = await response.json();

      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(
          result.message || "Unable to load available service areas."
        );
      }

      setServiceAreas(result.data.filter((area) => area.isActive));
    } catch (error) {
      console.error("Service area loading error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load service areas."
      );
    } finally {
      setAreasLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFormData();
  }, [loadFormData]);

  const selectedCategories = useMemo(
    () =>
      items
        .map((item) => ({
          item,
          category: categories.find(
            (category) => category._id === item.categoryId
          ),
        }))
        .filter(
          (
            entry
          ): entry is {
            item: WasteItemForm;
            category: WasteCategory;
          } => Boolean(entry.category)
        ),
    [items, categories]
  );

  const totalWeight = useMemo(
    () =>
      items.reduce((total, item) => {
        const weight = Number(item.estimatedWeightKg);
        return total + (Number.isFinite(weight) ? weight : 0);
      }, 0),
    [items]
  );

  const estimatedFee = useMemo(
    () =>
      selectedCategories.reduce((total, { item, category }) => {
        const weight = Number(item.estimatedWeightKg);
        const rate = category.pricePerKg;

        if (
          !Number.isFinite(weight) ||
          weight <= 0 ||
          typeof rate !== "number" ||
          !Number.isFinite(rate)
        ) {
          return total;
        }

        return total + weight * rate;
      }, 0),
    [selectedCategories]
  );

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/customer/dashboard");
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

  const toggleCategory = (category: WasteCategory) => {
    setItems((previous) => {
      const alreadySelected = previous.some(
        (item) => item.categoryId === category._id
      );

      if (alreadySelected) {
        return previous.filter(
          (item) => item.categoryId !== category._id
        );
      }

      return [
        ...previous,
        {
          categoryId: category._id,
          estimatedWeightKg: "",
          description: "",
          imageUrl: "",
          imageName: "",
          uploading: false,
        },
      ];
    });
  };

  const updateItem = (
    categoryId: string,
    field: keyof WasteItemForm,
    value: string | boolean
  ) => {
    setItems((previous) =>
      previous.map((item) =>
        item.categoryId === categoryId
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const updatePickupField = (
    field: keyof PickupFormData,
    value: string
  ) => {
    setPickupData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleAreaChange = (areaId: string) => {
    const selectedArea = serviceAreas.find(
      (area) => area._id === areaId
    );

    setPickupData((previous) => ({
      ...previous,
      area: selectedArea?.name || "",
      city: selectedArea?.city || "",
    }));
  };

  const handleImageUpload = async (
    categoryId: string,
    event: ChangeEvent<HTMLInputElement>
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

    updateItem(categoryId, "uploading", true);

    try {
      const formData = new FormData();
      formData.append("wasteImage", file);

      const response = await authenticatedFetch(
        "/api/uploads/waste-image",
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok || !result.success || !result.data?.imageUrl) {
        throw new Error(
          result.message || "Unable to upload waste image."
        );
      }

      updateItem(categoryId, "imageUrl", result.data.imageUrl);
      updateItem(categoryId, "imageName", file.name);

      toast.success("Waste image uploaded successfully.");
    } catch (error) {
      console.error("Waste image upload error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to upload waste image."
      );
    } finally {
      updateItem(categoryId, "uploading", false);
      event.target.value = "";
    }
  };

  const removeImage = (categoryId: string) => {
    updateItem(categoryId, "imageUrl", "");
    updateItem(categoryId, "imageName", "");
    toast.success("Waste image removed.");
  };

  const validateStep = (currentStep: number): boolean => {
    if (currentStep === 1) {
      if (items.length === 0) {
        toast.error("Please select at least one waste category.");
        return false;
      }

      return true;
    }

    if (currentStep === 2) {
      if (items.length === 0) {
        toast.error("Please select at least one waste category.");
        setStep(1);
        return false;
      }

      const invalidItem = items.find((item) => {
        const weight = Number(item.estimatedWeightKg);
        const category = categories.find(
          (entry) => entry._id === item.categoryId
        );

        return (
          !Number.isFinite(weight) ||
          weight <= 0 ||
          typeof category?.pricePerKg !== "number" ||
          !Number.isFinite(category.pricePerKg) ||
          category.pricePerKg < 0
        );
      });

      if (invalidItem) {
        toast.error(
          "Enter a valid weight and make sure every selected category has a collection rate."
        );
        return false;
      }

      if (items.some((item) => item.uploading)) {
        toast.error("Please wait until all image uploads finish.");
        return false;
      }

      return true;
    }

    if (currentStep === 3) {
      if (
        !pickupData.street.trim() ||
        !pickupData.area ||
        !pickupData.city
      ) {
        toast.error("Please complete your pickup address.");
        return false;
      }

      return true;
    }

    if (currentStep === 4) {
      if (!pickupData.preferredDate) {
        toast.error("Please select a preferred pickup date.");
        return false;
      }

      if (pickupData.preferredDate < minimumDate) {
        toast.error("Please select today or a future date.");
        return false;
      }

      if (!pickupData.preferredTimeSlot) {
        toast.error("Please select a preferred pickup time.");
        return false;
      }

      return true;
    }

    return true;
  };

  const goNext = () => {
    if (step >= 5 || !validateStep(step)) return;

    setCategoryDropdownOpen(false);
    setStep((previous) => Math.min(previous + 1, 5));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    if (submitting) return;

    setCategoryDropdownOpen(false);
    setStep((previous) => Math.max(previous - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Submission is allowed only on the final review step.
    if (step !== 5) return;

    if (submissionLock.current || submitting) return;

    for (let currentStep = 1; currentStep <= 4; currentStep += 1) {
      if (!validateStep(currentStep)) {
        setStep(currentStep);
        return;
      }
    }

    try {
      submissionLock.current = true;
      setSubmitting(true);

      const payload = {
        items: items.map((item) => ({
          categoryId: item.categoryId,
          estimatedWeightKg: Number(item.estimatedWeightKg),
          description: item.description.trim() || undefined,
          imageUrl: item.imageUrl || undefined,
        })),
        address: {
          street: pickupData.street.trim(),
          area: pickupData.area,
          city: pickupData.city,
          postalCode: pickupData.postalCode.trim() || undefined,
          additionalDetails:
            pickupData.additionalDetails.trim() || undefined,
        },
        preferredDate: pickupData.preferredDate,
        preferredTimeSlot: pickupData.preferredTimeSlot,
        description: pickupData.instructions.trim() || undefined,
      };

      const response = await authenticatedFetch(
        "/api/waste-requests",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (response.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to submit your pickup request."
        );
      }

      const requestNumber =
        result.data?.requestNumber ||
        result.data?.request?.requestNumber;

      setSubmittedRequest({ requestNumber });
      toast.success("Your waste pickup request was submitted!");

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Waste pickup submission error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );

      submissionLock.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  if (profileLoading) {
    return <DashboardSkeleton />;
  }

  if (profileError || !profile) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#FAF9F4] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8E6DC] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5F4EF] text-[#284615]">
            <Activity size={28} />
          </div>

          <h1 className="mt-6 text-2xl font-bold text-[#1B1C19]">
            Dashboard unavailable
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#74796D]">
            {profileError ||
              "We couldn't retrieve your account information. Please try again."}
          </p>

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

  const stepTitles = [
    "Select Categories",
    "Waste Details",
    "Pickup Address",
    "Schedule",
    "Review & Submit",
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#1B1C19]">
      <div className="flex min-h-screen">
        {/* Desktop sidebar - same as customer dashboard */}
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

          <div className="mb-3 mt-12">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#929589]">
              Workspace
            </p>

            <nav className="space-y-1.5">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/customer/dashboard/request-pickup";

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

        {/* Mobile sidebar - same as customer dashboard */}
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
                    const active =
                      item.href === "/customer/dashboard/request-pickup";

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
          {/* Header - same as customer dashboard */}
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
                  Request Pickup
                </p>

                <p className="hidden text-xs text-[#74796D] sm:block">
                  Schedule your waste collection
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
                        <Bell
                          size={25}
                          className="mx-auto text-[#A3A797]"
                        />

                        <p className="mt-3 text-sm font-semibold text-[#556349]">
                          You're all caught up
                        </p>

                        <p className="mt-1 text-xs text-[#929589]">
                          New updates will appear here.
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
                          {profile.name}
                        </p>

                        <p className="truncate text-xs text-[#74796D]">
                          {profile.email}
                        </p>
                      </div>

                      <Link
                        href="/customer/dashboard/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#556349] hover:bg-[#F5F4EF]"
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

          {/* Pickup form content */}
          <div className="mx-auto max-w-[1100px] space-y-7 px-5 py-8 md:px-8 md:py-10">
            {/* Page introduction */}
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#7D856F]">
                <Leaf size={14} />
                YOUR SUSTAINABLE JOURNEY
              </div>

              <h1 className="mt-2 font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-extrabold tracking-tight text-[#1B1C19] sm:text-3xl">
                Schedule your collection
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#74796D]">
                Select multiple waste categories, provide their estimated
                weights, and choose your preferred collection schedule.
              </p>
            </div>

            {/* Step progress */}
            <div className="rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#283323]">
                  Step {step} of 5
                </p>

                <p className="text-xs font-semibold text-[#7A896D]">
                  {stepTitles[step - 1]}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2">
                {stepTitles.map((title, index) => {
                  const stepNumber = index + 1;
                  const completed = stepNumber < step;
                  const active = stepNumber === step;

                  return (
                    <div key={title}>
                      <div
                        className={`h-2 rounded-full transition ${
                          completed || active
                            ? "bg-[#556D3B]"
                            : "bg-[#E8E9E1]"
                        }`}
                      />

                      <p
                        className={`mt-2 hidden text-[10px] font-semibold sm:block ${
                          active
                            ? "text-[#284615]"
                            : completed
                              ? "text-[#68745D]"
                              : "text-[#A0A397]"
                        }`}
                      >
                        {title}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              {/* STEP 1: Categories */}
              {step === 1 && (
                <section className="rounded-2xl border border-[#E8E6DC] bg-white p-5 shadow-sm sm:p-7">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9EDE2] text-[#284615]">
                      <Package size={19} />
                    </div>

                    <div>
                      <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                        Select Waste Categories
                      </h2>

                      <p className="mt-1 text-xs text-[#85897D]">
                        Choose one or more categories from the dropdown.
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between rounded-xl bg-[#F3F5EF] px-4 py-3">
                    <span className="text-xs font-medium text-[#68745D]">
                      Selected categories
                    </span>

                    <span className="text-sm font-bold text-[#284615]">
                      {items.length} selected
                    </span>
                  </div>

                  {categoriesLoading ? (
                    <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-[#68745D]">
                      <Loader2 size={20} className="animate-spin" />
                      Loading available categories...
                    </div>
                  ) : categories.length === 0 ? (
                    <div className="mt-6 rounded-xl border border-dashed border-[#D8DACE] p-8 text-center">
                      <Package
                        size={30}
                        className="mx-auto text-[#9AA58D]"
                      />

                      <p className="mt-3 text-sm font-semibold text-[#283323]">
                        No active categories available
                      </p>

                      <p className="mt-2 text-xs text-[#85897D]">
                        Please check again later or contact EcoCycle support.
                      </p>
                    </div>
                  ) : (
                    <div className="relative mt-6">
                      <label className={labelClass}>
                        Waste Categories *
                      </label>

                      <button
                        type="button"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          setCategoryDropdownOpen((previous) => !previous);
                        }}
                        aria-expanded={categoryDropdownOpen}
                        aria-haspopup="listbox"
                        className="mt-2 flex w-full items-center justify-between gap-3 rounded-xl border border-[#D8DACE] bg-white px-4 py-3 text-left text-sm transition hover:border-[#9AA58D] focus:border-[#556349] focus:outline-none focus:ring-2 focus:ring-[#556349]/10"
                      >
                        <span
                          className={
                            items.length > 0
                              ? "font-medium text-[#283323]"
                              : "text-[#A0A397]"
                          }
                        >
                          {items.length > 0
                            ? `${items.length} categor${items.length === 1 ? "y" : "ies"} selected`
                            : "Select waste categories"}
                        </span>

                        <ChevronDown
                          size={18}
                          className={`shrink-0 text-[#68745D] transition-transform ${
                            categoryDropdownOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {/* Compact category dropdown */}
                      {categoryDropdownOpen && (
                        <div
                          role="listbox"
                          aria-multiselectable="true"
                          className="absolute left-0 right-0 top-full z-30 mt-2 max-h-48 overflow-y-auto overscroll-contain rounded-xl border border-[#D8DACE] bg-white p-1 shadow-[0_12px_35px_rgba(40,70,21,0.12)]"
                        >
                          {categories.map((category) => {
                            const selected = items.some(
                              (item) => item.categoryId === category._id
                            );

                            return (
                              <button
                                key={category._id}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  toggleCategory(category);
                                }}
                                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${
                                  selected
                                    ? "bg-[#EFF2E9]"
                                    : "hover:bg-[#F8F9F5]"
                                }`}
                              >
                                <span
                                  className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border transition ${
                                    selected
                                      ? "border-[#556D3B] bg-[#556D3B] text-white"
                                      : "border-[#C8D0BE] bg-white text-transparent"
                                  }`}
                                >
                                  <Check size={12} />
                                </span>

                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[13px] font-semibold leading-5 text-[#283323]">
                                    {category.name}
                                  </span>

                                  {category.description && (
                                    <span className="mt-0.5 block truncate text-[11px] leading-4 text-[#85897D]">
                                      {category.description}
                                    </span>
                                  )}
                                </span>

                                <span className="shrink-0 text-[11px] font-semibold text-[#556D3B]">
                                  {typeof category.pricePerKg === "number"
                                    ? `${formatMoney(category.pricePerKg)}/kg`
                                    : "Rate unavailable"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {items.length > 0 && (
                        <div className="mt-4">
                          <p className="mb-2 text-xs font-semibold text-[#68745D]">
                            Your selected categories
                          </p>

                          <div className="flex flex-wrap gap-2">
                            {selectedCategories.map(({ category }) => (
                              <span
                                key={category._id}
                                className="inline-flex items-center gap-2 rounded-lg border border-[#DCE2D5] bg-[#EFF2E9] px-3 py-2 text-xs font-semibold text-[#284615]"
                              >
                                {category.name}

                                <button
                                  type="button"
                                  aria-label={`Remove ${category.name}`}
                                  onClick={() => toggleCategory(category)}
                                  className="rounded-full p-0.5 transition hover:bg-[#DCE2D5]"
                                >
                                  <X size={13} />
                                </button>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <p className="mt-5 text-xs leading-6 text-[#85897D]">
                    You can select multiple categories. You will provide
                    the estimated weight and optional image separately
                    for each category in the next step.
                  </p>
                </section>
              )}

              {/* STEP 2: Waste details */}
              {step === 2 && (
                <section className="rounded-2xl border border-[#E8E6DC] bg-white p-5 shadow-sm sm:p-7">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9EDE2] text-[#284615]">
                      <Scale size={19} />
                    </div>

                    <div>
                      <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                        Waste Details
                      </h2>

                      <p className="mt-1 text-xs text-[#85897D]">
                        Provide separate information for each category.
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 space-y-5">
                    {selectedCategories.map(({ item, category }) => {
                      const weight = Number(item.estimatedWeightKg);
                      const rate = category.pricePerKg;
                      const fee =
                        Number.isFinite(weight) &&
                        weight > 0 &&
                        typeof rate === "number"
                          ? weight * rate
                          : null;

                      return (
                        <div
                          key={category._id}
                          className="rounded-2xl border border-[#E4E3DA] bg-[#FCFCFA] p-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="text-sm font-bold text-[#283323]">
                                {category.name}
                              </h3>

                              <p className="mt-1 text-xs text-[#85897D]">
                                Rate:{" "}
                                {typeof rate === "number"
                                  ? `${formatMoney(rate)} per kg`
                                  : "Unavailable"}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleCategory(category)}
                              className="rounded-lg p-2 text-[#89917F] transition hover:bg-[#F1E9E4] hover:text-[#B45309]"
                              title="Remove category"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>

                          <div className="mt-5 grid gap-5 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor={`weight-${category._id}`}
                                className={labelClass}
                              >
                                Estimated Weight (kg) *
                              </label>

                              <input
                                id={`weight-${category._id}`}
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="e.g. 5"
                                value={item.estimatedWeightKg}
                                onChange={(event) =>
                                  updateItem(
                                    category._id,
                                    "estimatedWeightKg",
                                    event.target.value
                                  )
                                }
                                className={inputClass}
                              />
                            </div>

                            <div>
                              <label className={labelClass}>
                                Estimated Fee
                              </label>

                              <div className="mt-2 flex min-h-[48px] items-center justify-between rounded-xl border border-[#DCE2D5] bg-[#F3F5EF] px-4">
                                <span className="text-xs text-[#74796D]">
                                  Category total
                                </span>

                                <span className="font-mono text-base font-bold text-[#284615]">
                                  {fee !== null ? formatMoney(fee) : "—"}
                                </span>
                              </div>
                            </div>

                            <div className="sm:col-span-2">
                              <label
                                htmlFor={`description-${category._id}`}
                                className={labelClass}
                              >
                                Waste Description (Optional)
                              </label>

                              <textarea
                                id={`description-${category._id}`}
                                rows={2}
                                maxLength={1000}
                                placeholder="Describe the materials or condition of this waste..."
                                value={item.description}
                                onChange={(event) =>
                                  updateItem(
                                    category._id,
                                    "description",
                                    event.target.value
                                  )
                                }
                                className={inputClass}
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className={labelClass}>
                                Waste Image (Optional)
                              </label>

                              {item.imageUrl ? (
                                <div className="mt-2 flex flex-col gap-3 rounded-xl border border-[#DCE2D5] bg-[#F3F5EF] p-4 sm:flex-row sm:items-center sm:justify-between">
                                  <div className="flex min-w-0 items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#284615]">
                                      <CheckCircle2 size={20} />
                                    </div>

                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-semibold text-[#283323]">
                                        {item.imageName ||
                                          "Waste image uploaded"}
                                      </p>

                                      <p className="mt-1 text-xs text-[#68745D]">
                                        Image uploaded successfully
                                      </p>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => removeImage(category._id)}
                                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D8DACE] bg-white px-3 py-2 text-xs font-semibold text-[#68745D] hover:text-[#B45309]"
                                  >
                                    <X size={14} />
                                    Remove image
                                  </button>
                                </div>
                              ) : (
                                <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#C8D0BE] bg-[#F8F9F5] px-4 py-6 text-center transition hover:border-[#829174] hover:bg-[#F1F4EC]">
                                  {item.uploading ? (
                                    <>
                                      <Loader2
                                        size={24}
                                        className="animate-spin text-[#556D3B]"
                                      />

                                      <span className="mt-2 text-xs font-semibold text-[#556349]">
                                        Uploading image...
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <ImagePlus
                                        size={25}
                                        className="text-[#68745D]"
                                      />

                                      <span className="mt-2 text-xs font-semibold text-[#556349]">
                                        Choose image from your device
                                      </span>

                                      <span className="mt-1 text-[11px] text-[#85897D]">
                                        JPG, PNG, WebP or AVIF · Maximum 5 MB
                                      </span>
                                    </>
                                  )}

                                  <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/avif"
                                    disabled={item.uploading}
                                    onChange={(event) =>
                                      void handleImageUpload(
                                        category._id,
                                        event
                                      )
                                    }
                                    className="hidden"
                                  />
                                </label>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6 rounded-xl bg-[#EFF2E9] p-4">
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-[#68745D]">
                        Total estimated weight
                      </span>

                      <span className="font-bold text-[#284615]">
                        {totalWeight.toFixed(2)} kg
                      </span>
                    </div>

                    <div className="mt-3 flex justify-between gap-3 text-sm">
                      <span className="text-[#68745D]">
                        Total estimated fee
                      </span>

                      <span className="font-bold text-[#284615]">
                        {formatMoney(estimatedFee)}
                      </span>
                    </div>
                  </div>
                </section>
              )}

              {/* STEP 3: Pickup address */}
              {step === 3 && (
                <section className="rounded-2xl border border-[#E8E6DC] bg-white p-5 shadow-sm sm:p-7">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9EDE2] text-[#284615]">
                      <MapPinIcon />
                    </div>

                    <div>
                      <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                        Pickup Address
                      </h2>

                      <p className="mt-1 text-xs text-[#85897D]">
                        Where should our collection team visit?
                      </p>
                    </div>
                  </div>

                  <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="street" className={labelClass}>
                        Street Address *
                      </label>

                      <input
                        id="street"
                        type="text"
                        maxLength={200}
                        placeholder="House number, road, or street name"
                        value={pickupData.street}
                        onChange={(event) =>
                          updatePickupField("street", event.target.value)
                        }
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="area" className={labelClass}>
                        Service Area / Locality *
                      </label>

                      <select
                        id="area"
                        value={
                          serviceAreas.find(
                            (area) => area.name === pickupData.area
                          )?._id || ""
                        }
                        onChange={(event) =>
                          handleAreaChange(event.target.value)
                        }
                        disabled={areasLoading}
                        className={inputClass}
                      >
                        <option value="">
                          {areasLoading
                            ? "Loading service areas..."
                            : "Select an available service area"}
                        </option>

                        {serviceAreas.map((area) => (
                          <option key={area._id} value={area._id}>
                            {area.name} — {area.city}, {area.district}
                          </option>
                        ))}
                      </select>

                      {!areasLoading && serviceAreas.length === 0 && (
                        <p className="mt-2 text-xs text-[#B45309]">
                          No active service areas are available. Please
                          contact EcoCycle support.
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="city" className={labelClass}>
                        City *
                      </label>

                      <input
                        id="city"
                        type="text"
                        value={pickupData.city}
                        readOnly
                        placeholder="Select a service area first"
                        className={`${inputClass} bg-[#F5F5F0]`}
                      />
                    </div>

                    <div>
                      <label htmlFor="postalCode" className={labelClass}>
                        Postal Code (Optional)
                      </label>

                      <input
                        id="postalCode"
                        type="text"
                        maxLength={20}
                        placeholder="Enter postal code"
                        value={pickupData.postalCode}
                        onChange={(event) =>
                          updatePickupField("postalCode", event.target.value)
                        }
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="additionalDetails"
                        className={labelClass}
                      >
                        Additional Address Details (Optional)
                      </label>

                      <textarea
                        id="additionalDetails"
                        rows={3}
                        maxLength={500}
                        placeholder="Landmark, floor number, gate instructions, etc."
                        value={pickupData.additionalDetails}
                        onChange={(event) =>
                          updatePickupField(
                            "additionalDetails",
                            event.target.value
                          )
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                </section>
              )}

              {/* STEP 4: Schedule */}
              {step === 4 && (
                <section className="rounded-2xl border border-[#E8E6DC] bg-white p-5 shadow-sm sm:p-7">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9EDE2] text-[#284615]">
                      <CalendarDays size={19} />
                    </div>

                    <div>
                      <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                        Pickup Schedule
                      </h2>

                      <p className="mt-1 text-xs text-[#85897D]">
                        Choose your preferred collection date and time.
                      </p>
                    </div>
                  </div>

                  <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                      <label htmlFor="preferredDate" className={labelClass}>
                        Preferred Date *
                      </label>

                      <input
                        id="preferredDate"
                        type="date"
                        min={minimumDate}
                        value={pickupData.preferredDate}
                        onChange={(event) =>
                          updatePickupField(
                            "preferredDate",
                            event.target.value
                          )
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="preferredTimeSlot"
                        className={labelClass}
                      >
                        Preferred Time *
                      </label>

                      <select
                        id="preferredTimeSlot"
                        value={pickupData.preferredTimeSlot}
                        onChange={(event) =>
                          updatePickupField(
                            "preferredTimeSlot",
                            event.target.value
                          )
                        }
                        className={inputClass}
                      >
                        <option value="">Select a time slot</option>

                        {timeSlots.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="instructions" className={labelClass}>
                        Collection Instructions (Optional)
                      </label>

                      <textarea
                        id="instructions"
                        rows={4}
                        maxLength={1000}
                        placeholder="Any additional instructions for the collection team..."
                        value={pickupData.instructions}
                        onChange={(event) =>
                          updatePickupField(
                            "instructions",
                            event.target.value
                          )
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex items-start gap-3 rounded-xl bg-[#F7F7F2] p-4">
                    <Clock3
                      size={17}
                      className="mt-0.5 shrink-0 text-[#68745D]"
                    />

                    <p className="text-xs leading-6 text-[#74796D]">
                      Your selected date and time are preferences. The
                      collection team will review your request and confirm
                      the final pickup arrangements.
                    </p>
                  </div>
                </section>
              )}

              {/* STEP 5: Review and submit */}
              {step === 5 && (
                <section className="space-y-6">
                  <div className="rounded-2xl border border-[#E8E6DC] bg-white p-5 shadow-sm sm:p-7">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9EDE2] text-[#284615]">
                        <CheckCircle2 size={19} />
                      </div>

                      <div>
                        <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                          Review Your Request
                        </h2>

                        <p className="mt-1 text-xs text-[#85897D]">
                          Check everything before submitting.
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 space-y-4">
                      {selectedCategories.map(({ item, category }) => {
                        const weight = Number(item.estimatedWeightKg);
                        const rate = category.pricePerKg ?? 0;

                        return (
                          <div
                            key={category._id}
                            className="rounded-xl border border-[#E4E3DA] p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <h3 className="text-sm font-bold text-[#283323]">
                                {category.name}
                              </h3>

                              <span className="text-sm font-bold text-[#284615]">
                                {formatMoney(weight * rate)}
                              </span>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                              <div>
                                <p className="text-[#85897D]">
                                  Estimated weight
                                </p>

                                <p className="mt-1 font-semibold text-[#283323]">
                                  {weight.toFixed(2)} kg
                                </p>
                              </div>

                              <div>
                                <p className="text-[#85897D]">
                                  Price per kg
                                </p>

                                <p className="mt-1 font-semibold text-[#283323]">
                                  {formatMoney(rate)}
                                </p>
                              </div>
                            </div>

                            {item.description && (
                              <p className="mt-3 text-xs leading-5 text-[#74796D]">
                                {item.description}
                              </p>
                            )}

                            {item.imageUrl && (
                              <p className="mt-2 flex items-center gap-2 text-xs font-medium text-[#556D3B]">
                                <CheckCircle2 size={14} />
                                Waste image attached
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-5 rounded-xl bg-[#EFF2E9] p-5">
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-[#68745D]">
                          Total categories
                        </span>

                        <span className="font-bold text-[#283323]">
                          {items.length}
                        </span>
                      </div>

                      <div className="mt-3 flex justify-between gap-3 text-sm">
                        <span className="text-[#68745D]">
                          Total estimated weight
                        </span>

                        <span className="font-bold text-[#283323]">
                          {totalWeight.toFixed(2)} kg
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#D8E0D0] pt-4">
                        <span className="text-sm font-bold text-[#284615]">
                          Estimated Total Fee
                        </span>

                        <span className="font-mono text-xl font-bold text-[#284615]">
                          {formatMoney(estimatedFee)}
                        </span>
                      </div>

                      <p className="mt-2 text-[11px] leading-5 text-[#74796D]">
                        The final fee will be calculated using the actual
                        collected weight and saved category prices.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-7">
                    <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                      Pickup Address
                    </h2>

                    <div className="mt-4 space-y-2 text-sm text-[#68745D]">
                      <p className="font-semibold text-[#283323]">
                        {pickupData.street}
                      </p>

                      <p>
                        {pickupData.area}, {pickupData.city}
                      </p>

                      {pickupData.postalCode && (
                        <p>Postal Code: {pickupData.postalCode}</p>
                      )}

                      {pickupData.additionalDetails && (
                        <p>{pickupData.additionalDetails}</p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E8E6DC] bg-white p-5 sm:p-7">
                    <h2 className="font-[family-name:var(--font-plus-jakarta-sans)] text-lg font-bold text-[#1B1C19]">
                      Preferred Schedule
                    </h2>

                    <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-[#85897D]">
                          Preferred date
                        </p>

                        <p className="mt-1 font-semibold text-[#283323]">
                          {pickupData.preferredDate}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-[#85897D]">
                          Preferred time
                        </p>

                        <p className="mt-1 font-semibold text-[#283323]">
                          {pickupData.preferredTimeSlot}
                        </p>
                      </div>
                    </div>

                    {pickupData.instructions && (
                      <p className="mt-4 text-xs leading-6 text-[#74796D]">
                        Instructions: {pickupData.instructions}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-[#DCE2D5] bg-[#EFF2E9] p-4">
                    <p className="text-xs leading-6 text-[#556349]">
                      By submitting, you confirm that the information
                      provided is accurate. Your request will be submitted
                      with REQUESTED status and UNPAID payment status.
                      Collection approval and operator assignment will be
                      handled by the EcoCycle team.
                    </p>
                  </div>
                </section>
              )}

              {/* Form navigation */}
              <div className="mt-7 flex flex-col-reverse gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  {step > 1 && (
                    <button
                      type="button"
                      onClick={goBack}
                      disabled={submitting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#D8DACE] bg-white px-6 py-3 text-sm font-semibold text-[#556349] transition hover:bg-[#F5F4EF] disabled:opacity-50 sm:w-auto"
                    >
                      <ArrowLeft size={16} />
                      Previous
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/customer/dashboard"
                    className="inline-flex items-center justify-center rounded-xl border border-[#D8DACE] bg-white px-6 py-3 text-sm font-semibold text-[#556349] transition hover:bg-[#F5F4EF]"
                  >
                    Cancel
                  </Link>

                  {step < 5 ? (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        goNext();
                      }}
                      disabled={
                        (step === 1 &&
                          (categoriesLoading || categories.length === 0)) ||
                        (step === 3 &&
                          (areasLoading || serviceAreas.length === 0))
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Continue
                      <ArrowRight size={17} />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={17} className="animate-spin" />
                          Submitting Request...
                        </>
                      ) : (
                        <>
                          <Upload size={17} />
                          Submit Pickup Request
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </form>

            {/* Exact same customer dashboard footer */}
            <footer className="pb-3 pt-1 text-center text-xs text-[#929589]">
              © {new Date().getFullYear()} EcoCycle. Building a cleaner
              tomorrow, together.
            </footer>
          </div>
        </main>
      </div>

      {/* Successful submission confirmation */}
      {submittedRequest && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/40 px-4 py-8">
          <div className="w-full max-w-lg rounded-3xl border border-[#DCE2D5] bg-white p-7 text-center shadow-2xl sm:p-10">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#E9EDE2] text-[#284615]">
              <CheckCircle2 size={42} />
            </div>

            <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-[#7A896D]">
              EcoCycle Collection Service
            </p>

            <h2 className="mt-3 font-[family-name:var(--font-plus-jakarta-sans)] text-2xl font-extrabold text-[#1B1C19]">
              Request Submitted!
            </h2>

            <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#74796D]">
              Your pickup request has been successfully submitted.
              Our team will review the details and update you when
              your collection is approved.
            </p>

            {submittedRequest.requestNumber && (
              <div className="mt-8 rounded-2xl border border-[#DCE2D5] bg-[#EFF2E9] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#68745D]">
                  Your Request Number
                </p>

                <p className="mt-2 break-all font-mono text-xl font-bold text-[#284615]">
                  {submittedRequest.requestNumber}
                </p>
              </div>
            )}

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/customer/dashboard"
                className="inline-flex items-center justify-center rounded-xl bg-[#284615] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#3F5E2A]"
              >
                Back to Dashboard
              </Link>

              <Link
                href="/customer/dashboard/requests"
                className="inline-flex items-center justify-center rounded-xl border border-[#D8DACE] px-6 py-3 text-sm font-semibold text-[#556349] transition hover:bg-[#F5F4EF]"
              >
                View My Requests
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MapPinIcon() {
  return <Truck size={19} />;
}
