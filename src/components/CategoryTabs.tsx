import React from 'react';
import { CATEGORIES } from '../data/mockData';
import { useI18n } from '../lib/i18n';

interface CategoryTabsProps {
  activeCategory: string;
  onSelectCategory: (category: string) => void;
}

export const CategoryTabs: React.FC<CategoryTabsProps> = ({
  activeCategory,
  onSelectCategory,
}) => {
  const { tCategory } = useI18n();
  return (
    <div className="relative flex h-[48px] w-full items-center px-6">
      <div
        role="tablist"
        aria-label="Explore categories"
        className="no-scrollbar flex w-full items-center gap-1 overflow-x-auto py-1"
      >
        {CATEGORIES.map((category) => {
          const isSelected = activeCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-active={isSelected ? '' : undefined}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelectCategory(category)}
              className={`shrink-0 rounded-full px-5 py-2.5 text-[14px] font-medium transition-colors ${
                isSelected
                  ? 'bg-[var(--bg-elevation)] text-[var(--text-primary)]'
                  : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tCategory(category)}
            </button>
          );
        })}
      </div>
    </div>
  );
};
