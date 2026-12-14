"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OrdersRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/dashboard/orders"); }, [router]);
  return <p className="p-6 text-sm text-fg-muted">Redirecting to Orders…</p>;
}
