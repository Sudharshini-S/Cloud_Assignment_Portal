"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import BackButton from "@/components/BackButton";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useAuth } from "@/components/AuthProvider";
import { formatScore } from "@/lib/utils";
import { Assignment, Classroom, Submission, User } from "@/lib/types";
import {
  getAssignmentsForClassroom,
  getClassroomById,
  getSubmissionForStudent,
  leaveClassroom,
} from "@/lib/store";

export default function StudentClassroomPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { profile, loading } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Record<string, Submission | null>>({});
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!profile || profile.role !== "student") {
      router.push("/");
      return;
    }
    const current = profile;

    async function loadData() {
      const c = await getClassroomById(params.id);
      if (!c || !c.studentIds.includes(current.id)) {
        router.push("/student/dashboard");
        return;
      }
      setUser(current);
      setClassroom(c);

      const list = await getAssignmentsForClassroom(c.id);
      setAssignments(list);

      const subMap: Record<string, Submission | null> = {};
      await Promise.all(
        list.map(async (a) => {
          subMap[a.id] = await getSubmissionForStudent(a.id, current.id);
        })
      );
      setSubmissions(subMap);
    }

    loadData();
  }, [loading, profile, params.id, router]);

  async function handleConfirmLeave() {
    if (!user || !classroom) return;
    await leaveClassroom(classroom.id, user.id);
    router.push("/student/dashboard");
  }

  if (!user || !classroom) return null;

  return (
    <div className="min-h-screen bg-[#0B0F17]">
      <Navbar user={user} />
      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="flex items-center justify-between">
          <BackButton label="Back to classrooms" href="/student/dashboard" />
          <button
            onClick={() => setLeaveConfirmOpen(true)}
            className="rounded-md border border-[#2A3548] px-3 py-1.5 text-sm text-[#ECEEF3] transition hover:border-[#F87171]/60 hover:text-[#F87171]"
          >
            Leave classroom
          </button>
        </div>

        <h1 className="mt-4 font-[var(--font-display)] text-2xl font-semibold text-[#ECEEF3]">
          {classroom.name}
        </h1>
        <p className="text-sm text-[#8B95A7]">{classroom.subject}</p>

        <div className="mt-8 flex flex-col gap-4">
          {assignments.length === 0 && (
            <p className="text-sm text-[#8B95A7]">No assignments posted yet.</p>
          )}
          {assignments.map((a) => {
            const sub = submissions[a.id];
            return (
              <button
                key={a.id}
                onClick={() =>
                  router.push(`/student/classroom/${classroom.id}/assignment/${a.id}`)
                }
                className="flex items-start justify-between rounded-xl border border-[#2A3548] bg-[#141B2A] p-5 text-left transition hover:border-[#E8A33D]/60"
              >
                <div>
                  <p className="font-[var(--font-display)] text-lg font-semibold text-[#ECEEF3]">
                    {a.title}
                  </p>
                  <p className="mt-1 text-sm text-[#8B95A7]">{a.description}</p>
                  <p className="mt-2 text-xs text-[#8B95A7]">
                    Due {new Date(a.dueDate).toLocaleDateString()} ·{" "}
                    {a.totalMarks != null ? `${a.totalMarks} marks` : "No total marks set"}
                  </p>
                </div>
                {sub?.marks != null ? (
                  <span className="rounded-full bg-[#4ADE80]/10 px-3 py-1 text-sm font-semibold text-[#4ADE80]">
                    {formatScore(sub.marks, a.totalMarks)}
                  </span>
                ) : sub ? (
                  <span className="rounded-full bg-[#4FB0AE]/10 px-3 py-1 text-sm text-[#4FB0AE]">
                    Submitted
                  </span>
                ) : (
                  <span className="rounded-full bg-[#F87171]/10 px-3 py-1 text-sm text-[#F87171]">
                    Pending
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </main>

      <ConfirmDialog
        open={leaveConfirmOpen}
        title="Leave this classroom?"
        message={`You'll be removed from "${classroom.name}". You can rejoin later with the same class code, but your existing grades and remarks will stay tied to your past submissions.`}
        confirmLabel="Leave"
        onConfirm={handleConfirmLeave}
        onCancel={() => setLeaveConfirmOpen(false)}
      />
    </div>
  );
}