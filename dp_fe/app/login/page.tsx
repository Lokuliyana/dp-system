"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LoginForm } from "@/components/auth/login-form";

function LoginScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const redirectTo = searchParams.get("redirect") || "/dashboard";

  React.useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("accessToken")) {
      router.replace(redirectTo);
    }
  }, [router, redirectTo]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-50 relative overflow-hidden">
      <LoginForm 
        onSuccess={() => {
          queryClient.invalidateQueries();
          router.replace(redirectTo);
        }}
      />
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={
       <div className="min-h-screen w-full flex items-center justify-center bg-slate-50">
         <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
       </div>
    }>
      <LoginScreen />
    </React.Suspense>
  );
}
