import React from 'react';
import { AlertCircle, CheckCircle2, CircleX, X } from 'lucide-react';

export interface AdminToastState {
  type: 'success' | 'error';
  message: string;
  variant?: 'slot' | 'member';
}

interface AdminToastProps {
  toast: AdminToastState | null;
  onClose: () => void;
}

export const AdminToast: React.FC<AdminToastProps> = ({ toast, onClose }) => {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const isDesignedToast = toast.variant === 'slot' || toast.variant === 'member';

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`fixed right-[16px] top-[24px] z-50 w-[calc(100%-32px)] max-w-[456px] min-h-[66px] rounded-[12px] border bg-white px-[16px] py-[14px] shadow-[0px_8px_24px_rgba(18,48,36,0.12)] flex items-center gap-[12px] md:right-[32px] ${
        isSuccess
          ? isDesignedToast
            ? 'border-[#d9eee0]'
            : 'border-[var(--color-admin-border)]'
          : isDesignedToast
            ? 'border-[#e39a8e]'
            : 'border-[var(--color-red)]/30'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 size={20} className="text-[var(--color-green)] shrink-0" />
      ) : isDesignedToast ? (
        <CircleX size={20} className="text-[var(--color-red)] shrink-0" />
      ) : (
        <AlertCircle size={20} className="text-[var(--color-red)] shrink-0" />
      )}
      <p className={`m-0 flex-1 text-[14px] leading-[20px] ${
        isDesignedToast
          ? isSuccess ? 'text-[#276b3c]' : 'text-[var(--color-red)]'
          : 'text-[var(--color-ink)]'
      }`}>
        {toast.message}
      </p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup notifikasi"
        className="size-[28px] rounded-[6px] flex items-center justify-center text-[var(--color-muted)] hover:bg-[var(--color-admin-page)] cursor-pointer shrink-0"
      >
        <X size={16} />
      </button>
    </div>
  );
};
