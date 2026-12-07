import React, { useLayoutEffect, useRef, useState } from 'react';

export interface SlidingTabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
  testId?: string;
}

interface SlidingTabsProps<T extends string> {
  items: SlidingTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  bordered?: boolean;
}

export function SlidingTabs<T extends string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  bordered = false,
}: SlidingTabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const activeEl = tabRefs.current[activeId];
    if (activeEl) {
      setIndicator({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        ready: true,
      });
    }
  }, [activeId, items]);

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative inline-flex w-fit items-center rounded-full p-1 ${
        bordered ? 'border border-[var(--border-primary)] bg-[var(--bg-primary)]' : ''
      }`}
    >
      {/* Sliding pill presentation indicator */}
      {indicator.ready && (
        <span
          role="presentation"
          aria-hidden="true"
          className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[var(--bg-elevation)] transition-[transform,width] duration-300"
          style={{
            transform: `translateX(${indicator.left}px)`,
            width: `${indicator.width}px`,
            transitionTimingFunction: 'var(--ease-out-quint)',
          }}
        />
      )}

      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            data-testid={item.testId}
            aria-selected={isActive}
            data-active={isActive ? '' : undefined}
            onClick={() => onChange(item.id)}
            className={`relative z-10 flex items-center gap-2 rounded-full px-4 py-2 text-[14px] font-medium transition-colors ${
              isActive
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span
                className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums transition-colors ${
                  isActive
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'bg-[var(--bg-elevation)] text-[var(--text-tertiary)]'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
