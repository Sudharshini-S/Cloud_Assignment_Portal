"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import BackButton from "@/components/BackButton";
import CodeBadge from "@/components/CodeBadge";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useAuth } from "@/components/AuthProvider";
import { Assignment, Classroom } from "@/lib/types";
import {
  createAssignment,
  deleteAssignment,
  getAssignmentsForClassroom,
  getClassroomById,
  updateAssignment,
} from "@/lib/store";

export default function TeacherClassroomPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { profile, loading } = useAuth();
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [pageReady, setPageReady] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [totalMarks, setTotalMarks] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);
  const [busy, setBusy] = useState(false);

  async function refresh(classroomId: string) {
    const list = await getAssignmentsForClassroom(classroomId);
    setAssignments(list);
  }

  useEffect(() => {
    if (loading) return;
    if (!profile || profile.role !== "teacher") {
      router.push("/");
      return;
    }

    let cancelled = false;

    (async () => {
      const c = await getClassroomById(params.id);
      if (cancelled) return;

      if (!c || c.teacherId !== profile.id) {
        router.push("/teacher/dashboard");
        return;
      }

      setClassroom(c);
      await refresh(c.id);
      setPageReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, profile, params.id, router]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setDueDate("");
    setTotalMarks("");
    setEditingAssignment(null);
    setShowForm(false);
  }

  function handleAddNewClick() {
    resetForm();
    setShowForm(true);
  }

  function handleEditClick(a: Assignment) {
    setEditingAssignment(a);
    setTitle(a.title);
    setDescription(a.description);
    setDueDate(a.dueDate);
    setTotalMarks(a.totalMarks != null ? String(a.totalMarks) : "");
    setShowForm(true);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !dueDate || !totalMarks) return;
    setConfirmOpen(true);
  }

  async function handleConfirmSave() {
    if (!classroom || !title.trim() || !dueDate || !totalMarks) return;

    setBusy(true);
    if (editingAssignment) {
      await updateAssignment(editingAssignment.id, {
        title: title.trim(),
        description: description.trim(),
        dueDate,
        totalMarks: Number(totalMarks),
      });
    } else {
      await createAssignment(classroom.id, title.trim(), description.trim(), dueDate, Number(totalMarks));
    }

    await refresh(classroom.id);
    setBusy(false);
    resetForm();
    setConfirmOpen(false);
  }

  async function handleConfirmDelete() {
    if (!classroom || !deleteTarget) return;
    setBusy(true);
    await deleteAssignment(deleteTarget.id);
    await refresh(classroom.id);
    setBusy(false);
    setDeleteTarget(null);
  }

  if (!pageReady || !classroom) return null;

  return (
    <div className="min-h-screen bg-[#0B0F17]">
      <Navbar user={profile!} />
      <main className="mx-auto max-w-3xl px-6 py-10">
        <BackButton label="Back to classrooms" href="/teacher/dashboard" />

        <div className="mt-4 flex items-center justify-between">
          <div>
            <h1 className="font-[var(--font-display)] text-2xl font-semibold text-[#ECEEF3]">
              {classroom.name}
            </h1>
            <p className="text-sm text-[#8B95A7]">
              {classroom.subject} · {classroom.studentIds.length} students
            </p>
          </div>
          <CodeBadge code={classroom.code} />
        </div>

        <div className="mt-6 flex justify-end">
          {showForm ? (
            <button
              onClick={resetForm}
              className="rounded-md border border-[#2A3548] px-4 py-2 text-sm text-[#ECEEF3] hover:border-[#F87171]/60"
            >
              Cancel
            </button>
          ) : (
            <button
              onClick={handleAddNewClick}
              className="rounded-md bg-[#E8A33D] px-4 py-2 text-sm font-semibold text-[#0B0F17] hover:opacity-90"
            >
              + New assignment
            </button>
          )}
        </div>

        {showForm && (
          <form
            onSubmit={handleFormSubmit}
            className="mt-4 flex flex-col gap-3 rounded-xl border border-[#2A3548] bg-[#141B2A] p-5"
          >
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Assignment title"
              className="rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-2 text-sm text-[#ECEEF3] focus:border-[#E8A33D]"
            />
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description / instructions"
              rows={3}
              className="rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-2 text-sm text-[#ECEEF3] focus:border-[#E8A33D]"
            />
            <div className="flex gap-3">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="flex-1 rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-2 text-sm text-[#ECEEF3] focus:border-[#E8A33D]"
              />
              <input
                type="number"
                value={totalMarks}
                onChange={(e) => setTotalMarks(e.target.value)}
                placeholder="Total marks"
                className="w-32 rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-2 text-sm text-[#ECEEF3] focus:border-[#E8A33D]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="self-start rounded-md bg-[#4FB0AE] px-4 py-2 text-sm font-semibold text-[#0B0F17] hover:opacity-90 disabled:opacity-50"
            >
              {editingAssignment ? "Save changes" : "Post assignment"}
            </button>
          </form>
        )}

        <div className="mt-8 flex flex-col gap-4">
          {assignments.length === 0 && (
            <p className="text-sm text-[#8B95A7]">No assignments posted yet.</p>
          )}
          {assignments.map((a) => (
            <div
              key={a.id}
              className="rounded-xl border border-[#2A3548] bg-[#141B2A] p-5 transition hover:border-[#E8A33D]/60"
            >
              <div className="flex items-start justify-between gap-4">
                <button
                  onClick={() =>
                    router.push(`/teacher/classroom/${classroom.id}/assignment/${a.id}`)
                  }
                  className="flex-1 text-left"
                >
                  <p className="font-[var(--font-display)] text-lg font-semibold text-[#ECEEF3]">
                    {a.title}
                  </p>
                  <p className="mt-1 text-sm text-[#8B95A7]">{a.description}</p>
                  <p className="mt-2 text-xs text-[#8B95A7]">
                    Due {new Date(a.dueDate).toLocaleDateString()} ·{" "}
                    {a.totalMarks != null ? `${a.totalMarks} marks` : "No total marks set"}
                  </p>
                </button>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditClick(a);
                    }}
                    className="rounded-md border border-[#2A3548] px-3 py-1.5 text-xs text-[#ECEEF3] hover:border-[#4FB0AE]/60 hover:text-[#4FB0AE]"
                  >
                    Edit
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(a);
                    }}
                    className="rounded-md border border-[#2A3548] px-3 py-1.5 text-xs text-[#ECEEF3] hover:border-[#F87171]/60 hover:text-[#F87171]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      <ConfirmDialog
        open={confirmOpen}
        title={editingAssignment ? "Save changes to this assignment?" : "Post this assignment?"}
        message={
          editingAssignment
            ? `"${editingAssignment.title}" will be updated for every student in ${classroom.name}.`
            : `"${title}" will be visible to every student in ${classroom.name}.`
        }
        confirmLabel={editingAssignment ? "Save" : "Post"}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmOpen(false)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this assignment?"
        message={`"${deleteTarget?.title}" and all student submissions for it will be permanently deleted.`}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}