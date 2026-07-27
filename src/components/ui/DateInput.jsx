import {jsx as _jsx, jsxs as _jsxs} from "react/jsx-runtime"; function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from '@/components/icons';

const MONTHS = [
  'January', 'February', 'March', 'April',
  'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseISO(v) {
  if (!v) return null;
  const parts = v.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toISO(d) {
  if (!d) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toDisplay(d) {
  if (!d) return '';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function getTodayISO() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}














export default function DateInput({
  label,
  name,
  errorMessage = '',
  placeholder = 'Select a date',
  className = '',
  isDisabled = false,
  value = '',
  onChange,
  minDate = getTodayISO(),
  maxDate,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  const selected = parseISO(value);
  const [view, setView] = useState(() => {
    const d = _nullishCoalesce(parseISO(value), () => ( new Date()));
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (
        containerRef.current && !containerRef.current.contains(e.target ) &&
        dropdownRef.current && !dropdownRef.current.contains(e.target )
      ) {
        setIsOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        _optionalChain([triggerRef, 'access', _ => _.current, 'optionalAccess', _2 => _2.focus, 'call', _3 => _3()]);
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    let top = rect.bottom;
    let left = rect.left;

    if (dropdownRef.current) {
      const ddRect = dropdownRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      if (spaceBelow < ddRect.height && spaceAbove > ddRect.height) {
        top = rect.top - ddRect.height;
      }
      if (left + ddRect.width > window.innerWidth) {
        left = Math.max(8, window.innerWidth - ddRect.width - 8);
      }
      if (left < 8) left = 8;
    }

    setCoords({ top, left });
  };

  useEffect(() => {
    if (!isOpen) return;
    const id = requestAnimationFrame(updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  const isDisabledDate = (date) => {
    const min = parseISO(minDate);
    const max = parseISO(_nullishCoalesce(maxDate, () => ( '')));
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    if (min && d < min) return true;
    if (max && d > max) return true;
    return false;
  };

  const handleSelect = (date) => {
    if (isDisabledDate(date)) return;
    setIsOpen(false);
    _optionalChain([onChange, 'optionalCall', _4 => _4({ target: { name, value: toISO(date) } })]);
    _optionalChain([triggerRef, 'access', _5 => _5.current, 'optionalAccess', _6 => _6.focus, 'call', _7 => _7()]);
  };

  const handleClear = () => {
    _optionalChain([onChange, 'optionalCall', _8 => _8({ target: { name, value: '' } })]);
  };

  const goToPrevMonth = () =>
    setView(new Date(view.getFullYear(), view.getMonth() - 1, 1));
  const goToNextMonth = () =>
    setView(new Date(view.getFullYear(), view.getMonth() + 1, 1));
  const goToToday = () => {
    const today = new Date();
    setView(new Date(today.getFullYear(), today.getMonth(), 1));
    handleSelect(today);
  };

  const buildDays = () => {
    const year = view.getFullYear();
    const month = view.getMonth();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const firstDayCol = new Date(year, month, 1).getDay();

    const todayStr = new Date().toDateString();
    const selectedStr = _optionalChain([selected, 'optionalAccess', _9 => _9.toDateString, 'call', _10 => _10()]);

    const cells = [];

    for (let i = 0; i < firstDayCol; i++) {
      cells.push(_jsx('span', { 'aria-hidden': "true",}, `pad-${i}` ));
    }

    for (let d = 1; d <= totalDays; d++) {
      const date = new Date(year, month, d);
      const isSelected = date.toDateString() === selectedStr;
      const isToday = date.toDateString() === todayStr;
      const disabled = isDisabledDate(date);

      cells.push(
        _jsx('button', {

          type: "button",
          disabled: disabled,
          onClick: () => handleSelect(date),
          className: [
            'mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium transition-colors',
            disabled ? 'cursor-not-allowed opacity-30' : 'cursor-pointer',
            isSelected && 'bg-primary text-primary-foreground shadow-sm',
            !isSelected && isToday && 'ring-1 ring-primary text-foreground',
            !isSelected && !isToday && 'text-foreground',
            !disabled && !isSelected && 'hover:bg-muted',
          ].filter(Boolean).join(' '),
 children: 
          d
        }, d),
      );
    }

    return cells;
  };

  return (
    _jsxs('div', { ref: containerRef, className: `relative ${className}`, children: [
      label && (
        _jsx('label', { htmlFor: name, className: "mb-2 block text-sm font-bold text-foreground"    , children: 
          label
        })
      )

      , _jsxs('button', {
        ref: triggerRef,
        id: name,
        type: "button",
        disabled: isDisabled,
        onClick: () => setIsOpen((prev) => !prev),
        'aria-haspopup': "dialog",
        'aria-expanded': isOpen,
        className: [
          'flex w-full items-center justify-between gap-3 rounded-lg border bg-card px-4 py-2.5 text-start text-sm outline-none transition-colors',
          'disabled:cursor-not-allowed disabled:opacity-50',
          !isDisabled && 'cursor-pointer',
          isOpen ? 'border-primary' : 'border-border',
        ].join(' '),
 children: [
        _jsx('span', { className: `truncate ${selected ? 'text-foreground' : 'text-muted-foreground'}`, children: 
          selected ? toDisplay(selected) : placeholder
        })
        , _jsx(Calendar, { className: `h-[18px] w-[18px] shrink-0 transition-colors ${isOpen ? 'text-primary' : 'text-muted-foreground'}`,} )
      ]})

      , isOpen && createPortal(
        _jsxs('div', {
          ref: dropdownRef,
          role: "dialog",
          'aria-label': "Date picker" ,
          className: "z-[9999] max-h-[calc(100vh-2rem)] w-72 overflow-y-auto rounded-xl border border-border bg-card p-4 shadow-xl"         ,
          style: { position: 'fixed', top: `${coords.top}px`, left: `${coords.left}px` },
 children: [
          _jsxs('div', { className: "mb-4 flex items-center justify-between"   , children: [
            _jsx('button', { type: "button", onClick: goToPrevMonth, className: "rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted"    , children: 
              _jsx(ChevronLeft, { className: "h-4 w-4" ,} )
            })
            , _jsxs('span', { className: "select-none text-sm font-semibold text-foreground"   , children: [
              MONTHS[view.getMonth()], " " , view.getFullYear()
            ]})
            , _jsx('button', { type: "button", onClick: goToNextMonth, className: "rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted"    , children: 
              _jsx(ChevronRight, { className: "h-4 w-4" ,} )
            })
          ]})

          , _jsx('div', { className: "mb-1 grid grid-cols-7"  , children: 
            WEEKDAYS.map((d) => (
              _jsx('div', { className: "py-1 text-center text-xs font-semibold text-muted-foreground select-none"     , children: d}, d)
            ))
          })

          , _jsx('div', { className: "grid grid-cols-7 gap-y-1"  , children: buildDays()})

          , _jsxs('div', { className: `mt-3 flex items-center border-t border-border pt-3 ${selected ? 'justify-between' : 'justify-start'}`, children: [
            _jsx('button', { type: "button", onClick: goToToday, className: "text-xs font-medium text-primary hover:underline transition-colors"    , children: "Today"

            })
            , selected && (
              _jsx('button', { type: "button", onClick: handleClear, className: "text-xs font-medium text-muted-foreground transition-colors hover:text-destructive"    , children: "Clear"

              })
            )
          ]})
        ]}),
        document.body,
      )

      , errorMessage && _jsx('p', { className: "mt-1 text-xs text-destructive"  , children: errorMessage})
    ]})
  );
}
