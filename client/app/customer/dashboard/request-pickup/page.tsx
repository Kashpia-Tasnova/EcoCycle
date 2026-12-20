
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Leaf,
  Loader2,
  MapPin,
  Package,
  Scale,
  Truck,
} from "lucide-react";
import toast from "react-hot-toast";

import { authenticatedFetch } from "@/lib/api";

interface WasteCategory {
  _id: string;
  name: string;
  description: string;
  image: string;
  acceptedWaste: string[];
  pricePerKg?: number;
  isActive: boolean;
}

interface CategoriesResponse {
  success: boolean;
  message?: string;
  data: WasteCategory[];
}

interface FormData {
  categoryId: string;
  estimatedWeightKg: string;
  street: string;
  area: string;
  city: string;
  postalCode: string;
  additionalDetails: string;
  preferredDate: string;
  preferredTimeSlot: string;
  description: string;
  imageUrl: string;
}

const initialFormData: FormData = {
  categoryId: "",
  estimatedWeightKg: "",
  street: "",
  area: "",
  city: "",
  postalCode: "",
  additionalDetails: "",
  preferredDate: "",
  preferredTimeSlot: "",
  description: "",
  imageUrl: "",
};

const timeSlots = [
  "09:00 AM - 12:00 PM",
  "12:00 PM - 03:00 PM",
  "03:00 PM - 06:00 PM",
];

const inputClass =
  "mt-2 w-full rounded-xl border border-[#D8DACE] bg-white px-4 py-3 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#A0A397] hover:border-[#9AA58D] focus:border-[#556349] focus:ring-2 focus:ring-[#556349]/10";

const labelClass =
  "text-sm font-semibold text-[#283323]";

export default function RequestPickupPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<FormData>(initialFormData);

  const selectedCategory = useMemo(
    () => categories.find((category) => category._id === formData.categoryId),
    [categories, formData.categoryId]
  );

  const estimatedFee = useMemo(() => {
    const weight = Number(formData.estimatedWeightKg);
    const rate = selectedCategory?.pricePerKg;

    if (
      !Number.isFinite(weight) ||
      weight <= 0 ||
      typeof rate !== "number" ||
      !Number.isFinite(rate)
    ) {
      return null;
    }

    return Number((weight * rate).toFixed(2));
  }, [formData.estimatedWeightKg, selectedCategory]);

  const minimumDate = useMemo(() => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true);

      const apiUrl = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
      ).replace(/\/$/, "");

      const response = await fetch(`${apiUrl}/api/categories`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load waste categories.");
      }

      const result: CategoriesResponse = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error(
          result.message || "Unexpected category response from server."
        );
      }

      setCategories(
        result.data.filter((category) => category.isActive)
      );
    } catch (error) {
      console.error("Pickup category loading error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load waste categories."
      );
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const updateField = (
    field: keyof FormData,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (submitting) return;

    if (!selectedCategory) {
      toast.error("Please select a waste category.");
      return;
    }

    if (
      typeof selectedCategory.pricePerKg !== "number" ||
      !Number.isFinite(selectedCategory.pricePerKg) ||
      selectedCategory.pricePerKg < 0
    ) {
      toast.error(
        "A collection rate is not available for this category."
      );
      return;
    }

    const weight = Number(formData.estimatedWeightKg);

    if (!Number.isFinite(weight) || weight <= 0) {
      toast.error("Please enter a valid estimated waste weight.");
      return;
    }

    if (formData.preferredDate < minimumDate) {
      toast.error("Please select today or a future pickup date.");
      return;
    }

    if (!formData.preferredTimeSlot) {
      toast.error("Please select a preferred pickup time.");
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        categoryId: formData.categoryId,
        estimatedWeightKg: weight,
        address: {
          street: formData.street.trim(),
          area: formData.area.trim(),
          city: formData.city.trim(),
          postalCode: formData.postalCode.trim() || undefined,
          additionalDetails:
            formData.additionalDetails.trim() || undefined,
        },
        preferredDate: formData.preferredDate,
        preferredTimeSlot: formData.preferredTimeSlot,
        description: formData.description.trim() || undefined,
        imageUrl: formData.imageUrl.trim() || undefined,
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

      toast.success("Your waste pickup request was submitted!");

      setFormData(initialFormData);

      router.push("/customer/dashboard");
      router.refresh();
    } catch (error) {
      console.error("Waste pickup submission error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F4] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">

        {/* Back navigation */}
        <Link
          href="/customer/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#556349] transition hover:text-[#B45309]"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        {/* Page heading */}
        <div className="mt-7">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#7A896D]">
            <Leaf size={15} />
            EcoCycle Collection Service
          </div>

          <h1 className="mt-3 font-heading text-3xl font-bold tracking-tight text-[#1B1C19] sm:text-4xl">
            Request Waste Pickup
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#74796D] sm:text-base">
            Schedule a convenient collection for your recyclable
            waste. Provide the details below to create your pickup
            request.
          </p>
        </div>

        {/* Information banner */}
        <div className="mt-8 flex items-start gap-4 rounded-2xl border border-[#DCE2D5] bg-[#EFF2E9] p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#284615]">
            <Truck size={21} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-[#284615]">
              Schedule your collection
            </h2>

            <p className="mt-1 text-xs leading-6 text-[#68745D] sm:text-sm">
              Select your waste category, estimate its weight,
              and choose a convenient pickup date and time.
              Your request will be reviewed by our team.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-7">

          {/* Waste information */}
          <section className="rounded-2xl border border-[#E4E3DA] bg-white p-5 shadow-[0_4px_20px_rgba(40,70,21,0.035)] sm:p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9EDE2] text-[#284615]">
                <Package size={19} />
              </div>

              <div>
                <h2 className="font-heading text-lg font-bold text-[#1B1C19]">
                  Waste Information
                </h2>

                <p className="mt-1 text-xs text-[#85897D]">
                  Tell us what you want to recycle.
                </p>
              </div>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2">

              {/* Category */}
              <div className="sm:col-span-2">
                <label htmlFor="categoryId" className={labelClass}>
                  Waste Category <span className="text-[#B45309]">*</span>
                </label>

                <select
                  id="categoryId"
                  value={formData.categoryId}
                  onChange={(event) =>
                    updateField("categoryId", event.target.value)
                  }
                  required
                  disabled={categoriesLoading}
                  className={inputClass}
                >
                  <option value="">
                    {categoriesLoading
                      ? "Loading categories..."
                      : "Select a waste category"}
                  </option>

                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                      {typeof category.pricePerKg === "number"
                        ? ` — ৳${category.pricePerKg}/kg`
                        : " — Rate unavailable"}
                    </option>
                  ))}
                </select>

                {!categoriesLoading && categories.length === 0 && (
                  <p className="mt-2 text-xs text-[#B45309]">
                    No active waste categories are currently available.
                  </p>
                )}

                {selectedCategory?.description && (
                  <p className="mt-2 text-xs leading-6 text-[#74796D]">
                    {selectedCategory.description}
                  </p>
                )}

                {selectedCategory?.acceptedWaste?.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedCategory.acceptedWaste.map((item) => (
                      <span
                        key={item}
                        className="rounded-lg bg-[#EFF2E9] px-3 py-1.5 text-xs font-medium text-[#556349]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Estimated weight */}
              <div>
                <label htmlFor="weight" className={labelClass}>
                  Estimated Weight (kg){" "}
                  <span className="text-[#B45309]">*</span>
                </label>

                <div className="relative">
                  <Scale
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#89917F]"
                  />

                  <input
                    id="weight"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 5"
                    value={formData.estimatedWeightKg}
                    onChange={(event) =>
                      updateField("estimatedWeightKg", event.target.value)
                    }
                    required
                    className={`${inputClass} pl-11`}
                  />
                </div>
              </div>

              {/* Estimated fee */}
              <div>
                <label className={labelClass}>
                  Estimated Collection Fee
                </label>

                <div className="mt-2 flex min-h-[48px] items-center justify-between rounded-xl border border-[#DCE2D5] bg-[#F3F5EF] px-4">
                  <span className="text-xs text-[#74796D]">
                    Estimated total
                  </span>

                  <span className="font-mono text-lg font-bold text-[#284615]">
                    {estimatedFee !== null
                      ? `৳${estimatedFee.toLocaleString("en-BD", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : "—"}
                  </span>
                </div>

                <p className="mt-2 text-[11px] text-[#85897D]">
                  Final charges may change after actual weight verification.
                </p>
              </div>

              {/* Description */}
              <div className="sm:col-span-2">
                <label htmlFor="description" className={labelClass}>
                  Additional Waste Description
                </label>

                <textarea
                  id="description"
                  rows={3}
                  maxLength={1000}
                  placeholder="Describe the waste materials or any special collection instructions..."
                  value={formData.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  className={inputClass}
                />
              </div>

              {/* Optional image URL */}
              <div className="sm:col-span-2">
                <label htmlFor="imageUrl" className={labelClass}>
                  Waste Image URL (Optional)
                </label>

                <input
                  id="imageUrl"
                  type="url"
                  placeholder="https://example.com/waste-image.jpg"
                  value={formData.imageUrl}
                  onChange={(event) =>
                    updateField("imageUrl", event.target.value)
                  }
                  className={inputClass}
                />

                <p className="mt-2 text-xs text-[#85897D]">
                  You can provide an existing image URL to help the
                  collection team identify your waste.
                </p>
              </div>
            </div>
          </section>

          {/* Pickup address */}
          <section className="rounded-2xl border border-[#E4E3DA] bg-white p-5 shadow-[0_4px_20px_rgba(40,70,21,0.035)] sm:p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9EDE2] text-[#284615]">
                <MapPin size={19} />
              </div>

              <div>
                <h2 className="font-heading text-lg font-bold text-[#1B1C19]">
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
                  Street Address{" "}
                  <span className="text-[#B45309]">*</span>
                </label>

                <input
                  id="street"
                  type="text"
                  maxLength={200}
                  placeholder="House number, road, or street name"
                  value={formData.street}
                  onChange={(event) =>
                    updateField("street", event.target.value)
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="area" className={labelClass}>
                  Area / Locality{" "}
                  <span className="text-[#B45309]">*</span>
                </label>

                <input
                  id="area"
                  type="text"
                  maxLength={100}
                  placeholder="Enter your area"
                  value={formData.area}
                  onChange={(event) =>
                    updateField("area", event.target.value)
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="city" className={labelClass}>
                  City <span className="text-[#B45309]">*</span>
                </label>

                <input
                  id="city"
                  type="text"
                  maxLength={100}
                  placeholder="Enter your city"
                  value={formData.city}
                  onChange={(event) =>
                    updateField("city", event.target.value)
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="postalCode" className={labelClass}>
                  Postal Code (Optional)
                </label>

                <input
                  id="postalCode"
                  type="text"
                  maxLength={20}
                  placeholder="Enter postal code"
                  value={formData.postalCode}
                  onChange={(event) =>
                    updateField("postalCode", event.target.value)
                  }
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="additionalDetails" className={labelClass}>
                  Additional Address Details (Optional)
                </label>

                <textarea
                  id="additionalDetails"
                  rows={2}
                  maxLength={500}
                  placeholder="Landmark, floor number, gate instructions, etc."
                  value={formData.additionalDetails}
                  onChange={(event) =>
                    updateField("additionalDetails", event.target.value)
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Pickup schedule */}
          <section className="rounded-2xl border border-[#E4E3DA] bg-white p-5 shadow-[0_4px_20px_rgba(40,70,21,0.035)] sm:p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9EDE2] text-[#284615]">
                <CalendarDays size={19} />
              </div>

              <div>
                <h2 className="font-heading text-lg font-bold text-[#1B1C19]">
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
                  Preferred Date{" "}
                  <span className="text-[#B45309]">*</span>
                </label>

                <input
                  id="preferredDate"
                  type="date"
                  min={minimumDate}
                  value={formData.preferredDate}
                  onChange={(event) =>
                    updateField("preferredDate", event.target.value)
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="preferredTimeSlot" className={labelClass}>
                  Preferred Time{" "}
                  <span className="text-[#B45309]">*</span>
                </label>

                <select
                  id="preferredTimeSlot"
                  value={formData.preferredTimeSlot}
                  onChange={(event) =>
                    updateField("preferredTimeSlot", event.target.value)
                  }
                  required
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
            </div>

            <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#F7F7F2] p-4">
              <Clock3
                size={17}
                className="mt-0.5 shrink-0 text-[#68745D]"
              />

              <p className="text-xs leading-6 text-[#74796D]">
                Your selected schedule is a preferred time. The
                collection team will review your request and confirm
                the pickup arrangements.
              </p>
            </div>
          </section>

          {/* Submission summary */}
          <section className="rounded-2xl border border-[#DCE2D5] bg-[#EFF2E9] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 size={21} className="text-[#284615]" />

              <h2 className="font-heading text-lg font-bold text-[#284615]">
                Request Summary
              </h2>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#68745D]">Waste Category</span>

                <span className="text-right font-semibold text-[#283323]">
                  {selectedCategory?.name || "Not selected"}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#68745D]">Estimated Weight</span>

                <span className="font-semibold text-[#283323]">
                  {formData.estimatedWeightKg
                    ? `${formData.estimatedWeightKg} kg`
                    : "—"}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#68745D]">Estimated Fee</span>

                <span className="font-bold text-[#284615]">
                  {estimatedFee !== null
                    ? `৳${estimatedFee.toFixed(2)}`
                    : "—"}
                </span>
              </div>
            </div>
          </section>

          {/* Buttons */}
          <div className="flex flex-col-reverse gap-3 pb-8 sm:flex-row sm:justify-end">
            <Link
              href="/customer/dashboard"
              className="inline-flex items-center justify-center rounded-xl border border-[#D8DACE] bg-white px-6 py-3 text-sm font-semibold text-[#556349] transition hover:bg-[#F5F4EF]"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={
                submitting ||
                categoriesLoading ||
                categories.length === 0
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Submitting Request...
                </>
              ) : (
                <>
                  <Truck size={17} />
                  Submit Pickup Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
