import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { CosmosCluster } from '../types/cosmos';

interface ClusterCarouselProps {
  clusters: CosmosCluster[];
  onSelectCluster?: (cluster: CosmosCluster) => void;
}

export const ClusterCarousel: React.FC<ClusterCarouselProps> = ({
  clusters,
  onSelectCluster,
}) => {
  const { t } = useI18n();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateArrows = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 8);
  };

  useEffect(() => {
    updateArrows();
    window.addEventListener('resize', updateArrows);
    return () => window.removeEventListener('resize', updateArrows);
  }, [clusters]);

  const scrollByAmount = (direction: 'prev' | 'next') => {
    const el = scrollRef.current;
    if (!el) return;
    const offset = direction === 'next' ? 400 : -400;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section className="w-full px-6 pt-6 pb-3">
      <h2 className="cosmos-heading mb-3.5">
        {t('home.selectedByCosmos')}
      </h2>

      <div className="relative -mx-6">
        {/* Scrollable Carousel with Horizontal Edge Fade Mask */}
        <div
          ref={scrollRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Selected by Cosmos"
          onScroll={updateArrows}
          className="no-scrollbar fade-x-mask flex gap-x-6 overflow-x-auto px-6 pt-1 pb-2 md:gap-x-8"
        >
          {clusters.map((cluster) => (
            <button
              key={cluster.id}
              type="button"
              role="group"
              aria-roledescription="slide"
              onClick={() => onSelectCluster?.(cluster)}
              className="group/cluster flex w-[340px] shrink-0 cursor-pointer flex-col gap-y-2 text-left focus:outline-none md:w-[365px]"
            >
              {/* 365x151px 3-panel collage with silky soft 520ms ease-out-quint scale-[1.06] */}
              <div
                className="relative grid h-[141px] w-full grid-cols-3 gap-x-[2px] overflow-hidden rounded-2xl bg-[var(--bg-elevation)] after:pointer-events-none after:absolute after:inset-0 after:rounded-2xl after:border after:border-[var(--border-primary)] after:content-[''] md:h-[151px]"
                style={{ boxShadow: 'var(--shadow-card)' }}
              >
                {cluster.images.map((img, i) => (
                  <div
                    key={i}
                    className="h-full w-full overflow-hidden"
                    style={{ backgroundColor: cluster.fallbackColors[i] }}
                  >
                    <img
                      src={img}
                      alt={`${cluster.title} ${i + 1}`}
                      loading="lazy"
                      className="cluster-img-scale h-full w-full object-cover group-hover/cluster:scale-[1.08]"
                    />
                  </div>
                ))}
              </div>

              {/* Exact 2-line stacked metadata below (no avatar) */}
              <div className="px-1">
                <div
                  data-testid="explore-cluster-name"
                  className="truncate text-[16px] leading-[1.4] font-medium tracking-[-0.02em] text-[var(--text-primary)]"
                >
                  {cluster.title}
                </div>
                <div className="mt-0.5 truncate text-[14px] leading-[1.4] font-normal tracking-[-0.02em] text-[var(--text-tertiary)]">
                  <span data-testid="explore-cluster-username">{cluster.handle}</span>
                  <span>
                    {' '}
                    · {cluster.elementCount}{' '}
                    {cluster.elementCount === 1 ? t('home.elementCount') : t('home.elementsCount')}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Floating 32x32px Prev / Next Scroll Arrows */}
        {canPrev && (
          <button
            type="button"
            aria-label="Go to previous slide"
            onClick={() => scrollByAmount('prev')}
            className="absolute top-[64px] left-4 z-20 hidden h-8 w-8 items-center justify-center rounded-full border border-[var(--border-primary)] bg-[var(--bg-elevation)]/90 text-[var(--text-primary)] shadow-[0_3px_12px_rgba(0,0,0,0.08)] backdrop-blur-xl transition-all hover:bg-[var(--bg-elevation-hover)] active:scale-95 md:flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        {canNext && (
          <button
            type="button"
            aria-label="Go to next slide"
            onClick={() => scrollByAmount('next')}
            className="absolute top-[64px] right-4 z-20 hidden h-8 w-8 items-center justify-center rounded-full border border-[var(--border-primary)] bg-[var(--bg-elevation)]/90 text-[var(--text-primary)] shadow-[0_3px_12px_rgba(0,0,0,0.08)] backdrop-blur-xl transition-all hover:bg-[var(--bg-elevation-hover)] active:scale-95 md:flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </section>
  );
};
