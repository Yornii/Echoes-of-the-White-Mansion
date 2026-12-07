import React from 'react';
import {
  TRENDING_SEARCHES_ROW_1,
  TRENDING_SEARCHES_ROW_2,
  TrendingSearchItem,
} from '../data/mockData';

interface TrendingSearchesProps {
  onSelectQuery: (query: string) => void;
}

const TrendingPill: React.FC<{
  item: TrendingSearchItem;
  onClick: () => void;
}> = ({ item, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex h-12 shrink-0 items-center gap-x-2.5 rounded-full border border-[var(--border-primary)] bg-[var(--bg-elevation)] pr-5 text-[14px] font-normal whitespace-nowrap text-[var(--text-primary)] shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-colors hover:bg-[var(--bg-elevation-hover)] ${
      item.thumbnail ? 'pl-2' : 'pl-5'
    }`}
  >
    {item.thumbnail && (
      <span className="relative flex h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[var(--border-primary)] bg-[var(--bg-elevation-hover)]">
        <img
          src={item.thumbnail}
          alt={item.label}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </span>
    )}
    <span>‘{item.label}’</span>
  </button>
);

export const TrendingSearches: React.FC<TrendingSearchesProps> = ({ onSelectQuery }) => {
  return (
    <section
      role="region"
      aria-label="Trending searches"
      className="w-full px-6 pt-5 pb-4"
    >
      <h2 className="mb-3.5 text-[18px] font-normal tracking-tight text-[var(--text-primary)]">
        Trending searches
      </h2>

      <div className="-mx-6 flex flex-col gap-3">
        {/* Row 1 Marquee (pauses immediately on hover) */}
        <div className="group/trending-row fade-x-mask overflow-hidden">
          <div className="animate-marquee-slow flex w-max gap-3 px-6 group-hover/trending-row:[animation-play-state:paused]">
            {[...TRENDING_SEARCHES_ROW_1, ...TRENDING_SEARCHES_ROW_1].map((item, idx) => (
              <TrendingPill
                key={`r1-${idx}-${item.label}`}
                item={item}
                onClick={() => onSelectQuery(item.query)}
              />
            ))}
          </div>
        </div>

        {/* Row 2 Marquee (slightly offset speed for organic Cosmos cadence, pauses on hover) */}
        <div className="group/trending-row fade-x-mask overflow-hidden">
          <div className="animate-marquee-slower flex w-max gap-3 px-6 group-hover/trending-row:[animation-play-state:paused]">
            {[...TRENDING_SEARCHES_ROW_2, ...TRENDING_SEARCHES_ROW_2].map((item, idx) => (
              <TrendingPill
                key={`r2-${idx}-${item.label}`}
                item={item}
                onClick={() => onSelectQuery(item.query)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
