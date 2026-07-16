"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";
import { Classroom, User } from "@/lib/types";
import { getClassroomsForStudent, joinClassroomByCode } from "@/lib/store";

export default function StudentDashboard() {
  const router = useRouter();
  const { profile, loading } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (loading) return;
    if (!profile || profile.role !== "student") {
      router.push("/");
      return;
    }
    const current = profile;
    setUser(current);

    async function loadClassrooms() {
      const list = await getClassroomsForStudent(current.id);
      setClassrooms(list);
    }
    loadClassrooms();
  }, [loading, profile, router]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !code.trim()) return;

    const { classroom, error } = await joinClassroomByCode(code.trim(), user.id);
    setMessage(error ?? `Joined "${classroom?.name}"`);
    setCode("");
    const list = await getClassroomsForStudent(user.id);
    setClassrooms(list);
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#0B0F17]">
      <Navbar user={user} />
      <main className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="font-[var(--font-display)] text-2xl font-semibold text-[#ECEEF3]">
          Your classrooms
        </h1>

        <form onSubmit={handleJoin} className="mt-6 flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter classroom code"
            className="flex-1 rounded-md border border-[#2A3548] bg-[#141B2A] px-3 py-2 font-[var(--font-mono)] text-sm uppercase tracking-widest text-[#ECEEF3] focus:border-[#E8A33D]"
          />
          <button
            type="submit"
            className="rounded-md bg-[#E8A33D] px-4 py-2 text-sm font-semibold text-[#0B0F17] hover:opacity-90"
          >
            Join
          </button>
        </form>
        {message && <p className="mt-2 text-sm text-[#8B95A7]">{message}</p>}

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {classrooms.length === 0 && (
            <p className="text-sm text-[#8B95A7]">
              You haven&apos;t joined any classroom yet. Ask your teacher for a code.
            </p>
          )}
          {classrooms.map((c) => (
            <button
              key={c.id}
              onClick={() => router.push(`/student/classroom/${c.id}`)}
              className="rounded-xl border border-[#2A3548] bg-[#141B2A] p-5 text-left transition hover:border-[#E8A33D]/60"
            >
              <p className="font-[var(--font-display)] text-lg font-semibold text-[#ECEEF3]">
                {c.name}
              </p>
              <p className="mt-1 text-sm text-[#8B95A7]">{c.subject}</p>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}