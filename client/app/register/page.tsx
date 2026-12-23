
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import toast from "react-hot-toast";

interface UploadedProfileImage {
  imageUrl: string;
  publicId: string;
}

interface UploadResponse {
  success: boolean;
  message: string;
  data?: UploadedProfileImage;
}

function EyeIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
      <path d="M9.9 5.2A11 11 0 0 1 12 5c5 0 9 4.5 10 7-0.5 1.2-1.4 2.4-2.6 3.4" />
      <path d="M6.2 6.2C3.9 7.7 2.5 9.7 2 12c1 2.5 5 7 10 7 1.2 0 2.4-.2 3.4-.7" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  const [message, setMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!profileImage) {
      setImagePreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(profileImage);
    setImagePreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [profileImage]);

  const handleImageChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setMessage("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    if (!allowedTypes.includes(file.type)) {
      const errorMessage =
        "Please select a JPG, PNG, WebP, or AVIF image.";

      setMessage(errorMessage);
      toast.error(errorMessage);
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      const errorMessage = "Image size must not exceed 5 MB.";

      setMessage(errorMessage);
      toast.error(errorMessage);
      e.target.value = "";
      return;
    }

    setProfileImage(file);
  };

  const handleRemoveImage = () => {
    setProfileImage(null);
    setMessage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const uploadProfileImage =
    async (): Promise<UploadedProfileImage | null> => {
      if (!profileImage) return null;

      setIsUploading(true);

      try {
        const formData = new FormData();
        formData.append("profileImage", profileImage);

        const response = await fetch(
          "/api/uploads/profile-image",
          {
            method: "POST",
            body: formData,
            credentials: "include",
          }
        );

        const result: UploadResponse = await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message || "Failed to upload profile image."
          );
        }

        return result.data;
      } finally {
        setIsUploading(false);
      }
    };

  const handleRegister = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setMessage("");

    if (fullName.trim().length < 2) {
      const errorMessage = "Please enter your full name.";
      setMessage(errorMessage);
      toast.error(errorMessage);
      return;
    }

    if (phone.trim().length < 7) {
      const errorMessage = "Please enter a valid phone number.";
      setMessage(errorMessage);
      toast.error(errorMessage);
      return;
    }

    if (password !== confirmPassword) {
      const errorMessage = "Passwords do not match.";
      setMessage(errorMessage);
      toast.error(errorMessage);
      return;
    }

    if (password.length < 8) {
      const errorMessage =
        "Password must contain at least 8 characters.";

      setMessage(errorMessage);
      toast.error(errorMessage);
      return;
    }

    if (password.length > 128) {
      const errorMessage =
        "Password must not exceed 128 characters.";

      setMessage(errorMessage);
      toast.error(errorMessage);
      return;
    }

    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      const uploadedImage = await uploadProfileImage();

      const currentFrontendUrl = window.location.origin;

      const { data, error } = await authClient.signUp.email({
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim(),

        ...(uploadedImage
          ? {
              image: uploadedImage.imageUrl,
              imagePublicId: uploadedImage.publicId,
            }
          : {}),

        callbackURL: `${currentFrontendUrl}/customer/dashboard`,
      });

      if (error) {
        throw new Error(
          error.message || "Registration failed. Please try again."
        );
      }

      if (!data) {
        throw new Error(
          "Account creation could not be confirmed. Please try signing in."
        );
      }

      setMessage("Account created successfully! Redirecting...");

      toast.success("Account created successfully!", {
        duration: 5000,
      });

      setTimeout(() => {
        router.replace("/customer/dashboard");
        router.refresh();
      }, 800);
    } catch (error) {
      console.error("Registration error:", error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Registration failed. Please try again.";

      setMessage(errorMessage);
      toast.error(errorMessage);
      setIsSubmitting(false);
    }
  };

  const handleGoogleRegister = async () => {
    if (isSubmitting) return;

    setMessage("");
    setIsSubmitting(true);

    const currentFrontendUrl = window.location.origin;

    try {
      const frontendRedirectURL =
        `${currentFrontendUrl}/auth/redirect`;

      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: frontendRedirectURL,
        newUserCallbackURL: frontendRedirectURL,
        errorCallbackURL: `${currentFrontendUrl}/register`,
      });

      if (error) {
        throw new Error(
          error.message || "Google registration failed."
        );
      }
    } catch (error) {
      console.error("Google registration error:", error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Google registration failed. Please try again.";

      setMessage(errorMessage);
      toast.error(errorMessage);
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-[#C3C8BA] bg-white px-4 py-2.5 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#8A8F82] focus:border-[#284615] focus:ring-2 focus:ring-[#284615]/10";

  const labelClass =
    "mb-1.5 block text-sm font-medium text-[#1B1C19]";

  const isBusy = isSubmitting || isUploading;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF9F4] px-4 py-7 sm:py-9">
      <div className="w-full max-w-md">
        <div className="mb-5 text-center">
          <h1 className="font-heading text-2xl font-bold text-[#1B1C19] sm:text-3xl">
            Create Account
          </h1>

          <p className="mt-1.5 text-sm text-[#43483E]">
            Join EcoCycle and make a difference for a greener future.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E3E3DE] bg-white p-5 shadow-sm sm:p-7">
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label htmlFor="fullName" className={labelClass}>
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                required
                minLength={2}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="email" className={labelClass}>
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                autoComplete="email"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="phone" className={labelClass}>
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone number"
                autoComplete="tel"
                required
                minLength={7}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#8A8F82] transition hover:text-[#284615]"
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>

              <p className="mt-1 text-xs text-[#8A8F82]">
                Minimum 8 characters.
              </p>
            </div>

            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm Password
              </label>

              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  required
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword((prev) => !prev)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  aria-pressed={showConfirmPassword}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#8A8F82] transition hover:text-[#284615]"
                >
                  <EyeIcon visible={showConfirmPassword} />
                </button>
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Profile Image{" "}
                <span className="font-normal text-[#8A8F82]">
                  (Optional)
                </span>
              </label>

              <div className="flex items-center gap-3 rounded-lg border border-dashed border-[#C3C8BA] bg-[#FAF9F4] p-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E3E3DE] bg-[#F5F4EF]">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Profile image preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#8A8F82"
                      strokeWidth="1.5"
                      className="h-7 w-7"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
                    </svg>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#1B1C19]">
                    {profileImage
                      ? profileImage.name
                      : "Upload your photo"}
                  </p>

                  <p className="mt-0.5 text-xs text-[#8A8F82]">
                    JPG, PNG, WebP or AVIF · Max 5 MB
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isBusy}
                      className="text-sm font-semibold text-[#284615] hover:underline disabled:opacity-50"
                    >
                      {profileImage ? "Change image" : "Choose image"}
                    </button>

                    {profileImage && (
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        disabled={isBusy}
                        className="text-sm font-medium text-[#8A8F82] hover:text-[#1B1C19] disabled:opacity-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    id="profileImage"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/avif"
                    onChange={handleImageChange}
                    disabled={isBusy}
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            {message && (
              <p
                role="alert"
                aria-live="polite"
                className="rounded-lg bg-[#F5F4EF] px-3 py-2.5 text-sm text-[#43483E]"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="w-full rounded-lg bg-[#284615] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUploading
                ? "Uploading image..."
                : isSubmitting
                  ? "Creating account..."
                  : "Create Account"}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E3E3DE]" />
            <span className="text-xs text-[#8A8F82]">OR</span>
            <div className="h-px flex-1 bg-[#E3E3DE]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleRegister}
            disabled={isBusy}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#C3C8BA] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B1C19] transition hover:bg-[#F5F4EF] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 48 48"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15Z"
              />
              <path
                fill="#34A853"
                d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"
              />
              <path
                fill="#FBBC05"
                d="M12.6 27.7a12 12 0 0 1 0-7.4V15H5.8a20 20 0 0 0 0 18Z"
              />
              <path
                fill="#EA4335"
                d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8A19.5 19.5 0 0 0 24 4 20 20 0 0 0 5.8 15l6.8 5.3c1.6-4.8 6.1-8.2 11.4-8.2Z"
              />
            </svg>

            Continue with Google
          </button>

          <p className="mt-5 text-center text-sm text-[#43483E]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#284615] hover:underline"
            >
              Sign In
            </Link>
          </p>
        </div>

        <p className="mt-4 text-center text-xs text-[#6B7065]">
          By creating an account, you agree to EcoCycle&apos;s Terms of
          Service and Privacy Policy.
        </p>
      </div>
    </main>
  );
}
