"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ApprovalsRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/dashboard/approvals"); }, [router]);
  return <p className="p-6 text-sm text-fg-muted">Redirecting to Approvals…</p>;
}
