import {jsxs as _jsxs, jsx as _jsx} from "react/jsx-runtime"; function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Clock } from '@/components/icons';

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const ITEM_H = 36;
const PAD_H = ITEM_H * 2;

function parseTime(v) {
  if (!v) return null;
  const [h, m] = v.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return { h, m };
}

function to12h(h24) {
  if (h24 === 0) return { h: 12, period: 'AM'  };
  if (h24 < 12) return { h: h24, period: 'AM'  };
  if (h24 === 12) return { h: 12, period: 'PM'  };
  return { h: h24 - 12, period: 'PM'  };
}

function ScrollColumn({
  items, selected, onSelect, formatItem,
}




) {
  const fmt = formatItem || ((v) => String(v).padStart(2, '0'));
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const idx = items.indexOf(selected);
    if (idx === -1) return;
    ref.current.scrollTop = idx * ITEM_H;
  }, [selected, items]);

  return (
    _jsxs('div', {
      ref: ref,
      className: "w-14 snap-y snap-mandatory overflow-y-auto [&::-webkit-scrollbar]:hidden"    ,
      style: { height: ITEM_H * 5, scrollBehavior: 'smooth', msOverflowStyle: 'none', scrollbarWidth: 'none' },
 children: [
      _jsx('div', { style: { height: PAD_H }, 'aria-hidden': "true",} )
      , items.map((item) => {
        const isSelected = item === selected;
        return (
          _jsx('button', {

            type: "button",
            onClick: () => onSelect(item),
            style: { height: ITEM_H },
            className: [
              'flex w-full items-center justify-center rounded-lg text-sm font-medium transition-all outline-none snap-center',
              isSelected
                ? 'bg-primary font-bold text-primary-foreground shadow-sm scale-105'
                : 'text-foreground hover:bg-muted',
            ].join(' '),
 children: 
            fmt(item)
          }, item)
        );
      })
      , _jsx('div', { style: { height: PAD_H }, 'aria-hidden': "true",} )
    ]})
  );
}












export default function TimeInput({
  label,
  name,
  errorMessage = '',
  placeholder = 'Select a time',
  className = '',
  isDisabled = false,
  value = '',
  onChange,
}) {
  const initFromValue = (v) => {
    const parsed = parseTime(v);
    if (!parsed) return { hour: 12, minute: 0, period: 'PM' , hasValue: false };
    const { h, period } = to12h(parsed.h);
    return { hour: h, minute: parsed.m, period, hasValue: true };
  };

  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const init = initFromValue(value);
  const [hour, setHour] = useState(init.hour);
  const [minute, setMinute] = useState(init.minute);
  const [period, setPeriod] = useState(init.period);
  const hasValue = value !== '';

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !triggerRef.current) return;
    const updatePosition = () => {
      const rect = triggerRef.current.getBoundingClientRect();
      let top = rect.bottom;
      let left = rect.left;

      if (dropdownRef.current) {
        const ddRect = dropdownRef.current.getBoundingClientRect();
        if (window.innerHeight - rect.bottom < ddRect.height && rect.top > ddRect.height) {
          top = rect.top - ddRect.height;
        }
        if (rect.left + ddRect.width > window.innerWidth) {
          left = Math.max(8, window.innerWidth - ddRect.width - 8);
        }
        if (rect.left < 8) left = 8;
      }

      setCoords({ top, left });
    };

    const id = requestAnimationFrame(updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  useEffect(() => {
    const onOutside = (e) => {
      if (!_optionalChain([containerRef, 'access', _2 => _2.current, 'optionalAccess', _3 => _3.contains, 'call', _4 => _4(e.target )]) && !_optionalChain([dropdownRef, 'access', _5 => _5.current, 'optionalAccess', _6 => _6.contains, 'call', _7 => _7(e.target )])) {
        setIsOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        _optionalChain([triggerRef, 'access', _8 => _8.current, 'optionalAccess', _9 => _9.focus, 'call', _10 => _10()]);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const emit = (h, m, p) => {
    const to24h = (h12, pr) => {
      if (pr === 'AM') return h12 === 12 ? 0 : h12;
      return h12 === 12 ? 12 : h12 + 12;
    };
    const toISO = (h24, mi) =>
      `${String(h24).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
    _optionalChain([onChange, 'optionalCall', _11 => _11({ target: { name, value: toISO(to24h(h, p), m) } })]);
  };

  const handleHour = (h) => {
    setHour(h);
    emit(h, minute, period);
  };
  const handleMinute = (m) => {
    setMinute(m);
    emit(hour, m, period);
  };
  const handlePeriod = (p) => {
    setPeriod(p);
    emit(hour, minute, p);
  };
  const handleClear = () => {
    _optionalChain([onChange, 'optionalCall', _12 => _12({ target: { name, value: '' } })]);
  };

  const displayValue = hasValue
    ? `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`
    : '';

  return (
    _jsxs('div', { ref: containerRef, className: `relative inline-block w-full ${className}`, children: [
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
        onClick: () => setIsOpen((o) => !o),
        'aria-haspopup': "dialog",
        'aria-expanded': isOpen,
        className: [
          'flex w-full items-center justify-between gap-3 rounded-lg border bg-card px-4 py-2.5 text-start text-sm outline-none transition-all',
          'disabled:cursor-not-allowed disabled:opacity-50',
          !isDisabled && 'cursor-pointer',
          isOpen ? 'border-primary shadow-sm' : 'border-border',
        ].join(' '),
 children: [
        _jsx('span', { className: displayValue ? 'font-medium text-foreground' : 'text-muted-foreground', children: 
          displayValue || placeholder
        })
        , _jsx(Clock, { className: `h-[18px] w-[18px] shrink-0 transition-colors ${isOpen ? 'text-primary' : 'text-muted-foreground'}`,} )
      ]})

      , isOpen && createPortal(
        _jsxs('div', {
          ref: dropdownRef,
          role: "dialog",
          'aria-label': "Time picker" ,
          style: { position: 'fixed', top: `${coords.top}px`, left: `${coords.left}px` },
          className: "z-[9999] w-max select-none rounded-xl border border-border bg-card p-4 shadow-2xl"        ,
 children: [
          _jsx('p', { className: "mb-3 text-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground"      , children: "Select Time"

          })

          , _jsxs('div', { className: "relative flex items-start gap-1"   , children: [
            _jsx('div', {
              style: { top: `calc(${PAD_H}px + 14px)` },
              className: "pointer-events-none absolute inset-x-0 bottom-[72px] h-[36px] rounded-md border border-border/60 bg-muted/40"        ,}
            )

            , _jsxs('div', { className: "relative z-10 flex flex-col items-center gap-1"     , children: [
              _jsx('span', { className: "text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"    , children: "Hr"})
              , _jsxs('div', { className: "relative", children: [
                _jsx('div', { className: "pointer-events-none absolute inset-x-0 top-0 z-20 h-[50px] bg-gradient-to-b from-card to-transparent"        ,} )
                , _jsx('div', { className: "pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[50px] bg-gradient-to-t from-card to-transparent"        ,} )
                , _jsx(ScrollColumn, { items: HOURS, selected: hour, onSelect: handleHour,} )
              ]})
            ]})

            , _jsx('span', { className: "z-10 mt-[22px] px-0.5 text-lg font-bold text-muted-foreground"     , children: ":"})

            , _jsxs('div', { className: "relative z-10 flex flex-col items-center gap-1"     , children: [
              _jsx('span', { className: "text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"    , children: "Min"})
              , _jsxs('div', { className: "relative", children: [
                _jsx('div', { className: "pointer-events-none absolute inset-x-0 top-0 z-20 h-[50px] bg-gradient-to-b from-card to-transparent"        ,} )
                , _jsx('div', { className: "pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[50px] bg-gradient-to-t from-card to-transparent"        ,} )
                , _jsx(ScrollColumn, { items: MINUTES, selected: minute, onSelect: handleMinute,} )
              ]})
            ]})

            , _jsx('div', { className: "z-10 mx-2 mt-5 self-stretch w-px bg-border"     ,} )

            , _jsx('div', { className: "z-10 mt-[21px] flex flex-col gap-1.5"    , children: 
              (['AM', 'PM'] ).map((p) => (
                _jsx('button', {

                  type: "button",
                  onClick: () => handlePeriod(p),
                  className: [
                    'w-12 rounded-lg py-2 text-xs font-bold transition-all outline-none',
                    period === p
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-muted',
                  ].join(' '),
 children: 
                  p
                }, p)
              ))
            })
          ]})

          , _jsxs('div', { className: `mt-3 flex items-center border-t border-border pt-3 ${hasValue ? 'justify-between' : 'justify-end'}`, children: [
            hasValue && (
              _jsx('button', { type: "button", onClick: handleClear, className: "text-xs font-medium text-muted-foreground transition-colors hover:text-destructive"    , children: "Clear"

              })
            )
            , _jsx('button', { type: "button", onClick: () => setIsOpen(false), className: "text-xs font-bold text-primary hover:underline transition-colors"    , children: "Done"

            })
          ]})
        ]}),
        document.body,
      )

      , errorMessage && _jsx('p', { className: "mt-1 text-xs text-destructive"  , children: errorMessage})
    ]})
  );
}
