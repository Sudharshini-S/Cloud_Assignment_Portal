"use client";

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-sm rounded-xl border border-[#2A3548] bg-[#141B2A] p-6">
        <h2 className="font-[var(--font-display)] text-lg font-semibold text-[#ECEEF3]">
          {title}
        </h2>
        <p className="mt-2 text-sm text-[#8B95A7]">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="rounded-md border border-[#2A3548] px-4 py-2 text-sm text-[#ECEEF3] hover:border-[#F87171]/60"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className="rounded-md bg-[#E8A33D] px-4 py-2 text-sm font-semibold text-[#0B0F17] hover:opacity-90"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}