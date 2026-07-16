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
  submitAssignment,
} from "@/lib/store";

export default function StudentAssignmentPage() {
  const router = useRouter();
  const params = useParams<{ id: string; assignmentId: string }>();
  const { profile, loading } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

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
      const assignmentsList = await getAssignmentsForClassroom(c.id);
      const a = assignmentsList.find((x) => x.id === params.assignmentId);
      if (!a) {
        router.push(`/student/classroom/${c.id}`);
        return;
      }
      setUser(current);
      setClassroom(c);
      setAssignment(a);
      const sub = await getSubmissionForStudent(a.id, current.id);
      setSubmission(sub);
    }

    loadData();
  }, [loading, profile, params.id, params.assignmentId, router]);

  async function handleConfirmSubmit() {
    if (!user || !assignment || !selectedFile) return;
    const { submission: sub, error } = await submitAssignment(assignment.id, user.id, selectedFile);
    if (error) {
      alert(error);
      return;
    }
    setSubmission(sub);
    setSelectedFile(null);
    setConfirmOpen(false);
  }

  if (!user || !classroom || !assignment) return null;

  return (
    <div className="min-h-screen bg-[#0B0F17]">
      <Navbar user={user} />
      <main className="mx-auto max-w-2xl px-6 py-10">
        <BackButton label="Back to classroom" href={`/student/classroom/${classroom.id}`} />

        <div className="mt-4 rounded-xl border border-[#2A3548] bg-[#141B2A] p-6">
          <h1 className="font-[var(--font-display)] text-2xl font-semibold text-[#ECEEF3]">
            {assignment.title}
          </h1>
          <p className="mt-2 text-sm text-[#8B95A7]">{assignment.description}</p>
          <p className="mt-3 text-xs text-[#8B95A7]">
            Due {new Date(assignment.dueDate).toLocaleDateString()} ·{" "}
            {assignment.totalMarks != null ? `${assignment.totalMarks} marks` : "No total marks set"}
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-[#2A3548] bg-[#141B2A] p-6">
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[#ECEEF3]">
            Your submission
          </h2>

          {submission && (
            <div className="mt-3 flex items-center justify-between rounded-md bg-[#1B2436] p-3">
              <div>
                <p className="text-sm text-[#ECEEF3]">{submission.fileName}</p>
                <p className="text-xs text-[#8B95A7]">
                  Submitted {new Date(submission.submittedAt).toLocaleString()}
                </p>
              </div>
              {submission.marks != null && (
                <span className="rounded-full bg-[#4ADE80]/10 px-3 py-1 text-sm font-semibold text-[#4ADE80]">
                  {formatScore(submission.marks, assignment.totalMarks)}
                </span>
              )}
            </div>
          )}

          {submission?.remarks && (
            <p className="mt-3 rounded-md bg-[#1B2436] p-3 text-sm text-[#ECEEF3]">
              <span className="text-[#8B95A7]">Teacher remarks: </span>
              {submission.remarks}
            </p>
          )}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="cursor-pointer rounded-md border border-[#2A3548] px-3 py-1.5 text-sm text-[#ECEEF3] hover:border-[#E8A33D]/60">
              Choose file
              <input
                type="file"
                className="hidden"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {selectedFile && <span className="text-xs text-[#8B95A7]">{selectedFile.name}</span>}
            <button
              disabled={!selectedFile}
              onClick={() => setConfirmOpen(true)}
              className="rounded-md bg-[#E8A33D] px-4 py-2 text-sm font-semibold text-[#0B0F17] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submission ? "Resubmit" : "Submit assignment"}
            </button>
          </div>
        </div>
      </main>

      <ConfirmDialog
        open={confirmOpen}
        title={submission ? "Resubmit assignment?" : "Submit assignment?"}
        message={`This will ${
          submission ? "replace your previous submission with" : "submit"
        } "${selectedFile?.name}" for "${assignment.title}".`}
        confirmLabel="Submit"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}