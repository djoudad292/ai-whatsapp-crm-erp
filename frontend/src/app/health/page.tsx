"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function HealthRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/dashboard/health"); }, [router]);
  return <p className="p-6 text-sm text-fg-muted">Redirecting to Health…</p>;
}
