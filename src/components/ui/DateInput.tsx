import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from '@/components/icons';

const MONTHS = [
  'January', 'February', 'March', 'April',
  'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseISO(v: string) {
  if (!v) return null;
  const parts = v.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toISO(d: Date | null) {
  if (!d) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toDisplay(d: Date | null) {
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

interface DateInputProps {
  label?: string;
  name?: string;
  errorMessage?: string;
  placeholder?: string;
  className?: string;
  isDisabled?: boolean;
  value?: string;
  onChange?: (e: { target: { name?: string; value: string } }) => void;
  minDate?: string;
  maxDate?: string;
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
}: DateInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  const selected = parseISO(value);
  const [view, setView] = useState(() => {
    const d = parseISO(value) ?? new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (
        containerRef.current && !containerRef.current.contains(e.target as Node) &&
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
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

  const isDisabledDate = (date: Date) => {
    const min = parseISO(minDate);
    const max = parseISO(maxDate ?? '');
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    if (min && d < min) return true;
    if (max && d > max) return true;
    return false;
  };

  const handleSelect = (date: Date) => {
    if (isDisabledDate(date)) return;
    setIsOpen(false);
    onChange?.({ target: { name, value: toISO(date) } });
    triggerRef.current?.focus();
  };

  const handleClear = () => {
    onChange?.({ target: { name, value: '' } });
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
    const selectedStr = selected?.toDateString();

    const cells: React.ReactNode[] = [];

    for (let i = 0; i < firstDayCol; i++) {
      cells.push(<span key={`pad-${i}`} aria-hidden="true" />);
    }

    for (let d = 1; d <= totalDays; d++) {
      const date = new Date(year, month, d);
      const isSelected = date.toDateString() === selectedStr;
      const isToday = date.toDateString() === todayStr;
      const disabled = isDisabledDate(date);

      cells.push(
        <button
          key={d}
          type="button"
          disabled={disabled}
          onClick={() => handleSelect(date)}
          className={[
            'mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium transition-colors',
            disabled ? 'cursor-not-allowed opacity-30' : 'cursor-pointer',
            isSelected && 'bg-primary text-primary-foreground shadow-sm',
            !isSelected && isToday && 'ring-1 ring-primary text-foreground',
            !isSelected && !isToday && 'text-foreground',
            !disabled && !isSelected && 'hover:bg-muted',
          ].filter(Boolean).join(' ')}
        >
          {d}
        </button>,
      );
    }

    return cells;
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label htmlFor={name} className="mb-2 block text-sm font-bold text-foreground">
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        id={name}
        type="button"
        disabled={isDisabled}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={[
          'flex w-full items-center justify-between gap-3 rounded-lg border bg-card px-4 py-2.5 text-start text-sm outline-none transition-colors',
          'disabled:cursor-not-allowed disabled:opacity-50',
          !isDisabled && 'cursor-pointer',
          isOpen ? 'border-primary' : 'border-border',
        ].join(' ')}
      >
        <span className={`truncate ${selected ? 'text-foreground' : 'text-muted-foreground'}`}>
          {selected ? toDisplay(selected) : placeholder}
        </span>
        <Calendar className={`h-[18px] w-[18px] shrink-0 transition-colors ${isOpen ? 'text-primary' : 'text-muted-foreground'}`} />
      </button>

      {isOpen && createPortal(
        <div
          ref={dropdownRef}
          role="dialog"
          aria-label="Date picker"
          className="z-[9999] max-h-[calc(100vh-2rem)] w-72 overflow-y-auto rounded-xl border border-border bg-card p-4 shadow-xl"
          style={{ position: 'fixed', top: `${coords.top}px`, left: `${coords.left}px` }}
        >
          <div className="mb-4 flex items-center justify-between">
            <button type="button" onClick={goToPrevMonth} className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="select-none text-sm font-semibold text-foreground">
              {MONTHS[view.getMonth()]} {view.getFullYear()}
            </span>
            <button type="button" onClick={goToNextMonth} className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1 text-center text-xs font-semibold text-muted-foreground select-none">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1">{buildDays()}</div>

          <div className={`mt-3 flex items-center border-t border-border pt-3 ${selected ? 'justify-between' : 'justify-start'}`}>
            <button type="button" onClick={goToToday} className="text-xs font-medium text-primary hover:underline transition-colors">
              Today
            </button>
            {selected && (
              <button type="button" onClick={handleClear} className="text-xs font-medium text-muted-foreground transition-colors hover:text-destructive">
                Clear
              </button>
            )}
          </div>
        </div>,
        document.body,
      )}

      {errorMessage && <p className="mt-1 text-xs text-destructive">{errorMessage}</p>}
    </div>
  );
}
