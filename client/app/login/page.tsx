
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { toast } from "react-hot-toast";

function EyeIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg
      xmlns="http://www.w3.org/2000/svg"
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
      <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.5 0 9 7 9 7a14.5 14.5 0 0 1-3.1 3.9" />
      <path d="M6.2 6.2C3.9 7.8 3 12 3 12s3.5 7 9 7a10.5 10.5 0 0 0 4-.8" />
    </svg>
  ) : (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (result.error) {
        const message =
          result.error.message || "Invalid email or password.";

        setError(message);
        toast.error(message);
        return;
      }

      const sessionResult = await authClient.getSession();

      if (sessionResult.error || !sessionResult.data?.user) {
        throw new Error(
          "Login succeeded, but your session could not be verified. Please try again."
        );
      }

      const role = (
        sessionResult.data.user as
          | { role?: string }
          | undefined
      )?.role?.toLowerCase();

      toast.success("Welcome back! You have signed in successfully.");

      if (role === "admin") {
        router.replace("/admin/dashboard");
      } else if (role === "operator") {
        router.replace("/operator/dashboard");
      } else {
        router.replace("/customer/dashboard");
      }

      router.refresh();
    } catch (error) {
      console.error("Email login error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);

    // Automatically use the frontend currently being accessed.
    const currentFrontendUrl = window.location.origin;

    try {
      const { error: socialError } =
        await authClient.signIn.social({
          provider: "google",
          callbackURL: `${currentFrontendUrl}/auth/redirect`,
          newUserCallbackURL: `${currentFrontendUrl}/auth/redirect`,
          errorCallbackURL: `${currentFrontendUrl}/login`,
        });

      if (socialError) {
        throw new Error(
          socialError.message || "Google sign-in failed."
        );
      }
    } catch (error) {
      console.error("Google sign-in error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Google sign-in failed. Please try again.";

      setError(message);
      toast.error(message);

      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF9F4] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="font-heading text-3xl font-bold text-[#1B1C19]">
            Welcome Back
          </h1>

          <p className="mt-2 text-sm text-[#43483E]">
            Sign in to continue your EcoCycle journey.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E3E3DE] bg-white p-7 shadow-sm sm:p-9">
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-[#1B1C19]"
              >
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
                className="w-full rounded-lg border border-[#C3C8BA] bg-white px-4 py-3 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#8A8F82] focus:border-[#284615] focus:ring-2 focus:ring-[#284615]/10"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-[#1B1C19]"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-lg border border-[#C3C8BA] bg-white px-4 py-3 pr-12 text-sm text-[#1B1C19] outline-none transition placeholder:text-[#8A8F82] focus:border-[#284615] focus:ring-2 focus:ring-[#284615]/10"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex items-center justify-center px-4 text-[#6B7065] transition hover:text-[#284615] focus:outline-none"
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#284615] px-4 py-3 font-semibold text-white transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="my-6 flex items-center gap-4">
            <div className="h-px flex-1 bg-[#E3E3DE]" />
            <span className="text-xs text-[#8A8F82]">OR</span>
            <div className="h-px flex-1 bg-[#E3E3DE]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#C3C8BA] bg-white px-4 py-3 text-sm font-semibold text-[#1B1C19] transition hover:bg-[#F5F4EF] disabled:cursor-not-allowed disabled:opacity-60"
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

          <p className="mt-7 text-center text-sm text-[#43483E]">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#284615] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-[#6B7065]">
          By continuing, you agree to EcoCycle&apos;s Terms of Service and
          Privacy Policy.
        </p>
      </div>
    </main>
  );
}
