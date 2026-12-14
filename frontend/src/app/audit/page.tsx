"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AuditRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/dashboard/audit"); }, [router]);
  return <p className="p-6 text-sm text-fg-muted">Redirecting to Audit…</p>;
}
