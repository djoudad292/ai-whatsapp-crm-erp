"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ConversationsRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/dashboard/conversations"); }, [router]);
  return <p className="p-6 text-sm text-fg-muted">Redirecting to Conversations…</p>;
}
