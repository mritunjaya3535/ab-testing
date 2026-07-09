"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import LoadingSpinner from "@/components/LoadingPage";

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { googleLogin } = useAuth();
  const [status, setStatus] = useState("Processing sign-in...");

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams?.get("code");
      if (!code) {
        toast.error("No code returned from Google. Redirecting to login...");
        router.replace("/login");
        return;
      }

      // Retrieve saved role from localStorage
      const savedRole = localStorage.getItem("oauth_role") || "Patient";

      try {
        const success = await googleLogin(code, savedRole);
        if (success) {
          toast.success("Logged in successfully!");
          router.replace("/dashboard");
        } else {
          toast.error("Authentication failed. Please try again.");
          router.replace("/login");
        }
      } catch (error) {
        console.error("Error during authentication callback:", error);
        toast.error("An error occurred during authentication.");
        router.replace("/login");
      }
    };

    handleCallback();
  }, [searchParams, googleLogin, router]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
      <div className="bg-white p-8 rounded-2xl shadow-md border border-gray-100 max-w-sm text-center space-y-4">
        <LoadingSpinner />
        <p className="text-sm font-bold text-gray-700">{status}</p>
        <p className="text-xs text-gray-400">Please wait while we complete the secure handshake with Google.</p>
      </div>
    </div>
  );
}
