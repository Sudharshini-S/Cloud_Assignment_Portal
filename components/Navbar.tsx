"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { User } from "@/lib/types";
import { logout } from "@/lib/authService";

export default function Navbar({ user }: { user: User }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleLogout() {
  await logout();
  router.push("/");
}

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="flex items-center justify-between border-b border-[#2A3548] bg-[#0B0F17] px-6 py-4">
      <span className="font-[var(--font-display)] text-lg font-semibold tracking-tight text-[#ECEEF3]">
        Class Room
      </span>

      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8A33D] text-sm font-semibold text-[#0B0F17]"
        >
          {initials}
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-64 rounded-lg border border-[#2A3548] bg-[#141B2A] p-4 shadow-lg">
            <p className="text-sm font-medium text-[#ECEEF3]">{user.name}</p>
            <p className="mt-0.5 text-xs text-[#8B95A7]">{user.email}</p>
            <span className="mt-2 inline-block rounded-full border border-[#2A3548] px-2 py-0.5 text-xs uppercase tracking-wide text-[#8B95A7]">
              {user.role}
            </span>
            <button
              onClick={handleLogout}
              className="mt-4 w-full rounded-md border border-[#2A3548] px-3 py-1.5 text-sm text-[#ECEEF3] transition hover:border-[#F87171] hover:text-[#F87171]"
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}