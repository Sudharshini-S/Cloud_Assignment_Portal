"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import CodeBadge from "@/components/CodeBadge";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useAuth } from "@/components/AuthProvider";
import { Classroom, User } from "@/lib/types";
import { createClassroom, deleteClassroom, getClassroomsForTeacher } from "@/lib/store";

export default function TeacherDashboard() {
  const router = useRouter();
  const { profile, loading } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Classroom | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!profile || profile.role !== "teacher") {
      router.push("/");
      return;
    }
    const current = profile;
    setUser(current);
    getClassroomsForTeacher(current.id).then(setClassrooms);
  }, [loading, profile, router]);

  async function refresh(teacherId: string) {
    const list = await getClassroomsForTeacher(teacherId);
    setClassrooms(list);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !name.trim() || !subject.trim()) return;

    setBusy(true);
    await createClassroom(name.trim(), subject.trim(), user.id);
    await refresh(user.id);
    setBusy(false);
    setName("");
    setSubject("");
    setShowForm(false);
  }

  async function handleConfirmDelete() {
    if (!user || !deleteTarget) return;
    setBusy(true);
    await deleteClassroom(deleteTarget.id);
    await refresh(user.id);
    setBusy(false);
    setDeleteTarget(null);
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#0B0F17]">
      <Navbar user={user} />
      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="flex items-center justify-between">
          <h1 className="font-[var(--font-display)] text-2xl font-semibold text-[#ECEEF3]">
            Your classrooms
          </h1>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="rounded-md bg-[#E8A33D] px-4 py-2 text-sm font-semibold text-[#0B0F17] hover:opacity-90"
          >
            + New classroom
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="mt-6 flex flex-col gap-3 rounded-xl border border-[#2A3548] bg-[#141B2A] p-5 sm:flex-row"
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Classroom name (e.g. Cloud Computing - Sec A)"
              className="flex-1 rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-2 text-sm text-[#ECEEF3] focus:border-[#E8A33D]"
            />
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="flex-1 rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-2 text-sm text-[#ECEEF3] focus:border-[#E8A33D]"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-[#4FB0AE] px-4 py-2 text-sm font-semibold text-[#0B0F17] hover:opacity-90 disabled:opacity-50"
            >
              Create
            </button>
          </form>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {classrooms.length === 0 && (
            <p className="text-sm text-[#8B95A7]">
              You haven&apos;t created a classroom yet. Click "New classroom" to get a join code.
            </p>
          )}
          {classrooms.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-[#2A3548] bg-[#141B2A] p-5 transition hover:border-[#E8A33D]/60"
            >
              <div className="flex items-start justify-between gap-3">
                <button
                  onClick={() => router.push(`/teacher/classroom/${c.id}`)}
                  className="flex-1 text-left"
                >
                  <p className="font-[var(--font-display)] text-lg font-semibold text-[#ECEEF3]">
                    {c.name}
                  </p>
                  <p className="mt-1 text-sm text-[#8B95A7]">{c.subject}</p>
                  <p className="mt-1 text-xs text-[#8B95A7]">{c.studentIds.length} students</p>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(c);
                  }}
                  className="shrink-0 rounded-md border border-[#2A3548] px-3 py-1.5 text-xs text-[#ECEEF3] hover:border-[#F87171]/60 hover:text-[#F87171]"
                >
                  Delete
                </button>
              </div>
              <div className="mt-3">
                <CodeBadge code={c.code} />
              </div>
            </div>
          ))}
        </div>
      </main>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this classroom?"
        message={`"${deleteTarget?.name}" will be permanently deleted, along with all its assignments and student submissions. All ${deleteTarget?.studentIds.length ?? 0} enrolled students will lose access.`}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}