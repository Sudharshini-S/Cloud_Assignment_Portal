"use client";

import { useState } from "react";

export default function CodeBadge({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      onClick={handleCopy}
      className="group flex items-center gap-2 rounded-md border border-[#E8A33D]/40 bg-[#E8A33D]/10 px-3 py-1.5 font-[var(--font-mono)] text-sm tracking-[0.2em] text-[#E8A33D] transition hover:bg-[#E8A33D]/20"
      title="Click to copy"
    >
      {code}
      <span className="text-xs text-[#E8A33D]/70 group-hover:text-[#E8A33D]">
        {copied ? "copied" : "copy"}
      </span>
    </button>
  );
}