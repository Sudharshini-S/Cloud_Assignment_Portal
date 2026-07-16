export function formatScore(marks: number | null | undefined, total: number | undefined): string {
  if (marks == null) return "—";
  if (total == null) return `${marks} marks`;
  return `${marks}/${total}`;
}