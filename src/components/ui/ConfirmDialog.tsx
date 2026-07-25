import { useEffect, useCallback, type ReactNode } from 'react';
import { AlertTriangle, XCircle, CheckCircle, Info, X } from '@/components/icons';
import { Button } from '@/components/ui/button';

type Variant = 'info' | 'warning' | 'error' | 'success';

interface ConfirmDialogProps {
  isOpen: boolean;
  variant?: Variant;
  title?: string;
  children: ReactNode;
  confirmText?: string;
  cancelText?: string;
  showCloseButton?: boolean;
  preventCloseOnOverlayClick?: boolean;
  autoCloseDuration?: number;
  onClose: () => void;
  onConfirm?: () => void;
}

const variantConfig: Record<
  Variant,
  { icon: ReactNode; bgClass: string; btnVariant: 'default' | 'destructive' | 'outline' | 'secondary' }
> = {
  info: {
    icon: <Info className="h-10 w-10" />,
    bgClass: 'bg-primary',
    btnVariant: 'default',
  },
  warning: {
    icon: <AlertTriangle className="h-10 w-10" />,
    bgClass: 'bg-amber-500',
    btnVariant: 'secondary',
  },
  error: {
    icon: <XCircle className="h-10 w-10" />,
    bgClass: 'bg-destructive',
    btnVariant: 'destructive',
  },
  success: {
    icon: <CheckCircle className="h-10 w-10" />,
    bgClass: 'bg-emerald-500',
    btnVariant: 'default',
  },
};

export default function ConfirmDialog({
  isOpen,
  variant = 'warning',
  title,
  children,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  showCloseButton = false,
  preventCloseOnOverlayClick = false,
  autoCloseDuration,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleConfirm = useCallback(() => {
    onConfirm?.();
    handleClose();
  }, [onConfirm, handleClose]);

  useEffect(() => {
    if (isOpen && autoCloseDuration) {
      const timer = setTimeout(handleClose, autoCloseDuration);
      return () => clearTimeout(timer);
    }
  }, [isOpen, autoCloseDuration, handleClose]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) handleClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const config = variantConfig[variant];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in-0 duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !preventCloseOnOverlayClick) handleClose();
      }}
    >
      <div className="relative w-full max-w-xs rounded-lg bg-card px-8 pb-8 pt-12 shadow-2xl animate-in fade-in-0 zoom-in-95 duration-200">
        {/* Pop-out icon */}
        <div
          className={`absolute -top-10 left-1/2 flex h-20 w-20 -translate-x-1/2 items-center justify-center rounded-full text-white shadow-lg ${config.bgClass}`}
        >
          {config.icon}
        </div>

        {showCloseButton && (
          <button
            type="button"
            onClick={handleClose}
            className="absolute right-2 top-2 z-10 p-2 text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        <div className="mt-2 flex flex-col items-center text-center">
          <h2 className="mb-4 text-2xl font-semibold tracking-wide text-foreground">
            {title}
          </h2>

          <div className="mb-8 text-sm font-medium leading-relaxed text-muted-foreground">
            {children}
          </div>

          <div className="flex w-full gap-3">
            {variant === 'warning' || onConfirm ? (
              <>
                <Button variant="outline" className="flex-1" onClick={handleClose}>
                  {cancelText}
                </Button>
                <Button variant={config.btnVariant} className="flex-1" onClick={handleConfirm}>
                  {confirmText}
                </Button>
              </>
            ) : (
              <Button variant={config.btnVariant} className="w-full" onClick={handleClose}>
                {confirmText}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
