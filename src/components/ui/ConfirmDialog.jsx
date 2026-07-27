import {jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment} from "react/jsx-runtime"; function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { useEffect, useCallback, } from 'react';
import { AlertTriangle, XCircle, CheckCircle, Info, X } from '@/components/icons';
import { Button } from '@/components/ui/button';

















const variantConfig


 = {
  info: {
    icon: _jsx(Info, { className: "h-10 w-10" ,} ),
    bgClass: 'bg-primary',
    btnVariant: 'default',
  },
  warning: {
    icon: _jsx(AlertTriangle, { className: "h-10 w-10" ,} ),
    bgClass: 'bg-amber-500',
    btnVariant: 'secondary',
  },
  error: {
    icon: _jsx(XCircle, { className: "h-10 w-10" ,} ),
    bgClass: 'bg-destructive',
    btnVariant: 'destructive',
  },
  success: {
    icon: _jsx(CheckCircle, { className: "h-10 w-10" ,} ),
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
}) {
  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleConfirm = useCallback(() => {
    _optionalChain([onConfirm, 'optionalCall', _ => _()]);
    handleClose();
  }, [onConfirm, handleClose]);

  useEffect(() => {
    if (isOpen && autoCloseDuration) {
      const timer = setTimeout(handleClose, autoCloseDuration);
      return () => clearTimeout(timer);
    }
  }, [isOpen, autoCloseDuration, handleClose]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) handleClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const config = variantConfig[variant];

  return (
    _jsx('div', {
      className: "fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in-0 duration-200"           ,
      onClick: (e) => {
        if (e.target === e.currentTarget && !preventCloseOnOverlayClick) handleClose();
      },
 children: 
      _jsxs('div', { className: "relative w-full max-w-xs rounded-lg bg-card px-8 pb-8 pt-12 shadow-2xl animate-in fade-in-0 zoom-in-95 duration-200"            , children: [
        /* Pop-out icon */
        _jsx('div', {
          className: `absolute -top-10 left-1/2 flex h-20 w-20 -translate-x-1/2 items-center justify-center rounded-full text-white shadow-lg ${config.bgClass}`,
 children: 
          config.icon
        })

        , showCloseButton && (
          _jsx('button', {
            type: "button",
            onClick: handleClose,
            className: "absolute right-2 top-2 z-10 p-2 text-muted-foreground transition-colors hover:text-foreground"       ,
 children: 
            _jsx(X, { className: "h-5 w-5" ,} )
          })
        )

        , _jsxs('div', { className: "mt-2 flex flex-col items-center text-center"    , children: [
          _jsx('h2', { className: "mb-4 text-2xl font-semibold tracking-wide text-foreground"    , children: 
            title
          })

          , _jsx('div', { className: "mb-8 text-sm font-medium leading-relaxed text-muted-foreground"    , children: 
            children
          })

          , _jsx('div', { className: "flex w-full gap-3"  , children: 
            variant === 'warning' || onConfirm ? (
              _jsxs(_Fragment, { children: [
                _jsx(Button, { variant: "outline", className: "flex-1", onClick: handleClose, children: 
                  cancelText
                })
                , _jsx(Button, { variant: config.btnVariant, className: "flex-1", onClick: handleConfirm, children: 
                  confirmText
                })
              ]})
            ) : (
              _jsx(Button, { variant: config.btnVariant, className: "w-full", onClick: handleClose, children: 
                confirmText
              })
            )
          })
        ]})
      ]})
    })
  );
}
