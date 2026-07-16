export type Role = "student" | "teacher";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
}

export interface Classroom {
  id: string;
  name: string;
  subject: string;
  code: string;
  teacherId: string;
  studentIds: string[];
  createdAt: string;
}

export interface Assignment {
  id: string;
  classroomId: string;
  title: string;
  description: string;
  dueDate: string;
  totalMarks: number;
  createdAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  fileName: string;
  fileDataUrl: string;
  submittedAt: string;
  marks: number | null;
  remarks: string | null;
  gradedAt: string | null;
}