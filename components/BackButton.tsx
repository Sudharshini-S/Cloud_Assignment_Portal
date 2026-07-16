"use client";

import { useRouter } from "next/navigation";

export default function BackButton({ label, href }: { label: string; href: string }) {
  const router = useRouter();
  return (
    <button
      onClick={() => router.push(href)}
      className="inline-flex items-center gap-1.5 rounded-md border border-[#2A3548] px-3 py-1.5 text-sm text-[#ECEEF3] transition hover:border-[#E8A33D]/60 hover:text-[#E8A33D]"
    >
      <span aria-hidden>←</span> {label}
    </button>
  );
}