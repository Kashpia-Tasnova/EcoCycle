
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { authClient } from "@/lib/auth-client";

export default function AuthRedirectPage() {
  const router = useRouter();

  const [message, setMessage] = useState(
    "Completing your sign-in..."
  );
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const redirectUser = async () => {
      try {
        const { data, error } = await authClient.getSession();

        if (cancelled) return;

        if (error || !data?.user) {
          toast.error("Google sign-in failed. Please try again.");
          router.replace("/login");
          return;
        }

        const role = (
          data.user as typeof data.user & { role?: string }
        ).role;

        let destination = "/customer/dashboard";

        if (role === "admin") {
          destination = "/admin/dashboard";
        } else if (role === "operator") {
          destination = "/operator/dashboard";
        }

        toast.success("Google login successful! Welcome to EcoCycle.");

        router.replace(destination);
        router.refresh();
      } catch (error) {
        console.error("Authentication redirect error:", error);

        if (!cancelled) {
          setMessage(
            "Unable to complete sign-in. Please try again."
          );
          setHasError(true);

          toast.error("Unable to complete sign-in. Please try again.");
        }
      }
    };

    void redirectUser();

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl bg-surface p-8 text-center shadow-lg">
        {!hasError ? (
          <>
            <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-4 border-[#E85D04] border-t-transparent" />

            <h1 className="mb-2 text-2xl font-semibold text-primary">
              Please wait
            </h1>

            <p className="text-muted">{message}</p>
          </>
        ) : (
          <>
            <h1 className="mb-3 text-2xl font-semibold text-primary">
              Sign-in unsuccessful
            </h1>

            <p className="mb-6 text-muted">{message}</p>

            <Link
              href="/login"
              className="inline-flex rounded-lg bg-[#E85D04] px-6 py-3 font-medium text-white transition hover:opacity-90"
            >
              Back to Login
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
