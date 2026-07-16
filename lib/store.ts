import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  query,
  where,
  updateDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";

import { getUserProfile } from "./authService";
import { Assignment, Classroom, Submission } from "./types";
import { db } from "./firebase";
function generateClassCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// ---------- Classrooms ----------

export async function createClassroom(
  name: string,
  subject: string,
  teacherId: string
): Promise<Classroom> {
  let code = generateClassCode();
  let taken = true;
  while (taken) {
    const q = query(collection(db, "classrooms"), where("code", "==", code));
    const snap = await getDocs(q);
    taken = !snap.empty;
    if (taken) code = generateClassCode();
  }

  const createdAt = new Date().toISOString();
  const docRef = await addDoc(collection(db, "classrooms"), {
    name,
    subject,
    code,
    teacherId,
    studentIds: [],
    createdAt,
  });

  return { id: docRef.id, name, subject, code, teacherId, studentIds: [], createdAt };
}

export async function joinClassroomByCode(
  code: string,
  studentId: string
): Promise<{ classroom: Classroom | null; error: string | null }> {
  const q = query(collection(db, "classrooms"), where("code", "==", code.toUpperCase()));
  const snap = await getDocs(q);

  if (snap.empty) {
    return { classroom: null, error: "No classroom found with that code." };
  }

  const docSnap = snap.docs[0];
  const data = docSnap.data() as Omit<Classroom, "id">;
  const classroom: Classroom = { id: docSnap.id, ...data };

  if (classroom.studentIds.includes(studentId)) {
    return { classroom, error: "You already joined this classroom." };
  }

  await updateDoc(docSnap.ref, { studentIds: arrayUnion(studentId) });
  classroom.studentIds = [...classroom.studentIds, studentId];
  return { classroom, error: null };
}

export async function getClassroomById(id: string): Promise<Classroom | null> {
  const snap = await getDoc(doc(db, "classrooms", id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Classroom, "id">) };
}

export async function getClassroomsForTeacher(teacherId: string): Promise<Classroom[]> {
  const q = query(collection(db, "classrooms"), where("teacherId", "==", teacherId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Classroom, "id">) }));
}

export async function getClassroomsForStudent(studentId: string): Promise<Classroom[]> {
  const q = query(collection(db, "classrooms"), where("studentIds", "array-contains", studentId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Classroom, "id">) }));
}

export async function leaveClassroom(classroomId: string, studentId: string) {
  await updateDoc(doc(db, "classrooms", classroomId), { studentIds: arrayRemove(studentId) });
}

export async function deleteClassroom(classroomId: string) {
  const aq = query(collection(db, "assignments"), where("classroomId", "==", classroomId));
  const aSnap = await getDocs(aq);
  for (const a of aSnap.docs) {
    await deleteAssignment(a.id);
  }
  await deleteDoc(doc(db, "classrooms", classroomId));
}

// ---------- Assignments ----------

export async function createAssignment(
  classroomId: string,
  title: string,
  description: string,
  dueDate: string,
  totalMarks: number
): Promise<Assignment> {
  const createdAt = new Date().toISOString();
  const docRef = await addDoc(collection(db, "assignments"), {
    classroomId,
    title,
    description,
    dueDate,
    totalMarks,
    createdAt,
  });
  return { id: docRef.id, classroomId, title, description, dueDate, totalMarks, createdAt };
}

export async function updateAssignment(
  id: string,
  updates: Partial<Pick<Assignment, "title" | "description" | "dueDate" | "totalMarks">>
) {
  await updateDoc(doc(db, "assignments", id), updates);
}

export async function deleteAssignment(id: string) {
  const sq = query(collection(db, "submissions"), where("assignmentId", "==", id));
  const sSnap = await getDocs(sq);
  for (const s of sSnap.docs) {
    await deleteDoc(s.ref);
  }
  await deleteDoc(doc(db, "assignments", id));
}

export async function getAssignmentsForClassroom(classroomId: string): Promise<Assignment[]> {
  const q = query(collection(db, "assignments"), where("classroomId", "==", classroomId));
  const snap = await getDocs(q);
  const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Assignment, "id">) }));
  return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
// ---------- Submissions ----------

const MAX_FILE_BYTES = 700 * 1024; // ~700KB, safely under Firestore's 1MB document limit

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function submitAssignment(
  assignmentId: string,
  studentId: string,
  file: File
): Promise<{ submission: Submission | null; error: string | null }> {
  if (file.size > MAX_FILE_BYTES) {
    return {
      submission: null,
      error: `File too large (${Math.round(file.size / 1024)}KB). Please upload a file under ${Math.round(
        MAX_FILE_BYTES / 1024
      )}KB.`,
    };
  }

  const fileDataUrl = await readFileAsDataUrl(file);

  const q = query(
    collection(db, "submissions"),
    where("assignmentId", "==", assignmentId),
    where("studentId", "==", studentId)
  );
  const snap = await getDocs(q);

  const submittedAt = new Date().toISOString();
  const payload = { assignmentId, studentId, fileName: file.name, fileDataUrl, submittedAt };

  if (!snap.empty) {
    const existing = snap.docs[0];
    const existingData = existing.data() as Omit<Submission, "id">;
    await updateDoc(existing.ref, payload);
    return { submission: { id: existing.id, ...existingData, ...payload }, error: null };
  }

  const docRef = await addDoc(collection(db, "submissions"), {
    ...payload,
    marks: null,
    remarks: null,
    gradedAt: null,
  });
  return {
    submission: { id: docRef.id, ...payload, marks: null, remarks: null, gradedAt: null },
    error: null,
  };
}

export async function getSubmissionForStudent(
  assignmentId: string,
  studentId: string
): Promise<Submission | null> {
  const q = query(
    collection(db, "submissions"),
    where("assignmentId", "==", assignmentId),
    where("studentId", "==", studentId)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...(d.data() as Omit<Submission, "id">) };
}

export async function getSubmissionsForAssignment(assignmentId: string): Promise<Submission[]> {
  const q = query(collection(db, "submissions"), where("assignmentId", "==", assignmentId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Submission, "id">) }));
}

export async function gradeSubmission(submissionId: string, marks: number, remarks: string) {
  await updateDoc(doc(db, "submissions", submissionId), {
    marks,
    remarks,
    gradedAt: new Date().toISOString(),
  });
}

export async function getUserById(id: string) {
  return getUserProfile(id);
}