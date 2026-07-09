'use client';
import React, { Suspense } from 'react';
import AuthCallbackPage from "@/components/AuthCallbackPage";
import LoadingSpinner from "@/components/LoadingPage";

export default function CallbackRoute() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <AuthCallbackPage />
    </Suspense>
  );
}
