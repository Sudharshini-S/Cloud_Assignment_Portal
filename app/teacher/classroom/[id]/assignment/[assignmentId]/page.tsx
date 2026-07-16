"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import BackButton from "@/components/BackButton";
import { useAuth } from "@/components/AuthProvider";
import { formatScore } from "@/lib/utils";
import { Assignment, Classroom, Submission, User } from "@/lib/types";
import {
  getAssignmentsForClassroom,
  getClassroomById,
  getSubmissionsForAssignment,
  getUserById,
  gradeSubmission,
} from "@/lib/store";

export default function TeacherAssignmentPage() {
  const router = useRouter();
  const params = useParams<{ id: string; assignmentId: string }>();
  const { profile, loading } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [students, setStudents] = useState<User[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  async function refresh(assignmentId: string) {
    const list = await getSubmissionsForAssignment(assignmentId);
    setSubmissions(list);
  }

  useEffect(() => {
    if (loading) return;
    if (!profile || profile.role !== "teacher") {
      router.push("/");
      return;
    }
    const current = profile;

    async function loadData() {
      const c = await getClassroomById(params.id);
      if (!c || c.teacherId !== current.id) {
        router.push("/teacher/dashboard");
        return;
      }
      const assignmentsList = await getAssignmentsForClassroom(c.id);
      const a = assignmentsList.find((x) => x.id === params.assignmentId);
      if (!a) {
        router.push(`/teacher/classroom/${c.id}`);
        return;
      }
      setUser(current);
      setClassroom(c);
      setAssignment(a);
      const fetchedStudents = await Promise.all(
        c.studentIds.map((id) => getUserById(id))
      );
      setStudents(fetchedStudents.filter((u): u is User => u !== null));
      await refresh(a.id);
    }

    loadData();
  }, [loading, profile, params.id, params.assignmentId, router]);

  if (!user || !classroom || !assignment) return null;

  return (
    <div className="min-h-screen bg-[#0B0F17]">
      <Navbar user={user} />
      <main className="mx-auto max-w-2xl px-6 py-10">
        <BackButton label="Back to classroom" href={`/teacher/classroom/${classroom.id}`} />

        <div className="mt-4 rounded-xl border border-[#2A3548] bg-[#141B2A] p-6">
          <h1 className="font-[var(--font-display)] text-2xl font-semibold text-[#ECEEF3]">
            {assignment.title}
          </h1>
          <p className="mt-2 text-sm text-[#8B95A7]">{assignment.description}</p>
          <p className="mt-3 text-xs text-[#8B95A7]">
            Due {new Date(assignment.dueDate).toLocaleDateString()} ·{" "}
            {assignment.totalMarks != null ? `Out of ${assignment.totalMarks} marks` : "No total marks set"}
          </p>
        </div>

        <h2 className="mt-6 font-[var(--font-display)] text-lg font-semibold text-[#ECEEF3]">
          Submissions ({submissions.length}/{students.length})
        </h2>

        <div className="mt-3 flex flex-col gap-3">
          {students.map((student) => {
            const submission = submissions.find((s) => s.studentId === student.id) ?? null;
            return (
              <StudentSubmissionCard
                key={student.id}
                student={student}
                submission={submission}
                totalMarks={assignment.totalMarks}
                onGraded={() => refresh(assignment.id)}
              />
            );
          })}
        </div>
      </main>
    </div>
  );
}

function StudentSubmissionCard({
  student,
  submission,
  totalMarks,
  onGraded,
}: {
  student: User;
  submission: Submission | null;
  totalMarks: number;
  onGraded: () => void;
}) {
  const [marks, setMarks] = useState(submission?.marks?.toString() ?? "");
  const [remarks, setRemarks] = useState(submission?.remarks ?? "");

  async function handleGrade(e: React.FormEvent) {
    e.preventDefault();
    if (!submission) return;
    const marksNum = Number(marks);
    if (Number.isNaN(marksNum)) return;
    await gradeSubmission(submission.id, marksNum, remarks.trim());
    onGraded();
  }

  return (
    <div className="rounded-xl border border-[#2A3548] bg-[#141B2A] p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-[#ECEEF3]">{student.name}</p>
          <p className="text-xs text-[#8B95A7]">{student.email}</p>
        </div>
        {submission ? (
          submission.marks != null ? (
            <span className="rounded-full bg-[#4ADE80]/10 px-3 py-1 text-xs font-semibold text-[#4ADE80]">
              {formatScore(submission.marks, totalMarks)}
            </span>
          ) : (
            <span className="rounded-full bg-[#4FB0AE]/10 px-3 py-1 text-xs text-[#4FB0AE]">
              Submitted
            </span>
          )
        ) : (
          <span className="rounded-full bg-[#F87171]/10 px-3 py-1 text-xs text-[#F87171]">
            Not submitted
          </span>
        )}
      </div>

      {submission && (
        <>
          <a
            href={submission.fileDataUrl}
            download={submission.fileName}
            className="mt-2 inline-block text-xs text-[#4FB0AE] hover:underline"
          >
            {submission.fileName}
          </a>

          <form onSubmit={handleGrade} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
                placeholder="Marks"
                max={totalMarks}
                className="w-20 rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-1.5 text-sm text-[#ECEEF3]"
              />
              <span className="text-sm text-[#8B95A7]">/ {totalMarks}</span>
            </div>
            <input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Remarks"
              className="flex-1 rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-1.5 text-sm text-[#ECEEF3]"
            />
            <button
              type="submit"
              className="rounded-md bg-[#E8A33D] px-4 py-1.5 text-sm font-semibold text-[#0B0F17] hover:opacity-90"
            >
              Save
            </button>
          </form>
        </>
      )}
    </div>
  );
}