import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Accessible confirmation dialog matching ScholarKnap's dashed architectural design system.
 */
export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-desc"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md bg-[var(--ui-surface)] ui-dashed ui-brackets p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-dashed border-[var(--ui-border)] pb-4">
          <div className="flex items-start gap-3">
            <div
              className={`h-9 w-9 shrink-0 flex items-center justify-center border ${
                danger
                  ? 'border-amber-500/45 bg-amber-500/12 text-amber-500'
                  : 'border-[var(--ui-info-border)] bg-[var(--ui-info-bg)] text-[var(--ui-info-fg)]'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ui-faint)]">
                CONFIRM ACTION
              </div>
              <h2
                id="confirm-modal-title"
                className="font-mono text-base font-semibold text-[var(--ui-ink)] mt-0.5"
              >
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center ui-dashed bg-[var(--ui-bg)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p id="confirm-modal-desc" className="text-xs sm:text-sm leading-relaxed text-[var(--ui-muted)]">
          {description}
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-dashed border-[var(--ui-border)]">
          <button
            type="button"
            onClick={onCancel}
            className="ui-btn ui-dashed bg-[var(--ui-bg)] px-4 py-2 font-mono text-xs font-medium text-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`ui-btn px-4 py-2 font-mono text-xs font-semibold cursor-pointer ${
              danger
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
