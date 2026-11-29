import type { ReactNode } from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { PrimaryButton } from '../common/PrimaryButton';
import { SecondaryButton } from '../common/SecondaryButton';
import { Modal } from './Modal';

export type ConfirmationTone = 'default' | 'warning' | 'danger';

export interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmationTone;
  isConfirming?: boolean;
}

export function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  isConfirming = false,
}: ConfirmationDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      closeOnBackdropClick={!isConfirming}
      footer={
        <>
          <SecondaryButton onClick={onClose} disabled={isConfirming}>
            {cancelLabel}
          </SecondaryButton>
          {tone === 'danger' ? (
            <SecondaryButton variant="danger" onClick={onConfirm} isLoading={isConfirming}>
              {confirmLabel}
            </SecondaryButton>
          ) : (
            <PrimaryButton onClick={onConfirm} isLoading={isConfirming}>
              {confirmLabel}
            </PrimaryButton>
          )}
        </>
      }
    >
      <div className="flex items-start gap-3">
        {tone === 'danger' && (
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
        {tone === 'warning' && (
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
        <div className="text-sm leading-relaxed text-slate-600">{message}</div>
      </div>
    </Modal>
  );
}
