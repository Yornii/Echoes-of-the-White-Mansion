import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CosmosElement, GridSize, UserCollection } from '../types/cosmos';
import { ElementCard } from './ElementCard';

interface MasonryGridProps {
  elements: CosmosElement[];
  isLoading: boolean;
  gridSize: GridSize;
  collections: UserCollection[];
  likedIds: Set<string>;
  onToggleLike: (id: string) => void;
  onToggleCollection: (collectionId: string, elementId: string) => void;
  onOpenCreateCollection: (pendingElementId: string) => void;
  onOpenDetail: (element: CosmosElement) => void;
  onVisualSearch?: (element: CosmosElement) => void;
  onContextMenuElement?: (e: React.MouseEvent, element: CosmosElement) => void;
}

const GAP = 20;

const SKELETON_RATIOS = [
  1, 0.74, 0.68, 0.85, 1.15, 0.78, 0.8, 1.22, 0.72, 0.9, 1.05, 0.75, 0.82, 1.12, 0.76,
];

function computeColumns(width: number, gridSize: GridSize): number {
  if (gridSize === 'sm') {
    if (width >= 1280) return 6;
    if (width >= 1024) return 5;
    if (width >= 640) return 4;
    return 3;
  }
  if (gridSize === 'lg') {
    if (width >= 1280) return 3;
    if (width >= 768) return 2;
    return 1;
  }
  // Default 'md'
  if (width >= 1280) return 5;
  if (width >= 1024) return 4;
  if (width >= 640) return 3;
  return 2;
}

export const MasonryGrid: React.FC<MasonryGridProps> = ({
  elements,
  isLoading,
  gridSize,
  collections,
  likedIds,
  onToggleLike,
  onToggleCollection,
  onOpenCreateCollection,
  onOpenDetail,
  onVisualSearch,
  onContextMenuElement,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(1280);
  const [elevatedId, setElevatedId] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setContainerWidth(el.clientWidth || 1280);

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const colCount = computeColumns(containerWidth, gridSize);
  const colWidth = Math.max((containerWidth - GAP * (colCount - 1)) / colCount, 120);

  // Shortest-column masonry layout computation
  const { positionedItems, totalHeight } = useMemo(() => {
    const colHeights = new Array<number>(colCount).fill(0);
    const items = elements.map((el) => {
      let shortestCol = 0;
      for (let i = 1; i < colCount; i++) {
        if (colHeights[i] < colHeights[shortestCol]) {
          shortestCol = i;
        }
      }
      const x = shortestCol * (colWidth + GAP);
      const y = colHeights[shortestCol];
      const height = Math.round(colWidth / (el.aspectRatio || 1));
      colHeights[shortestCol] += height + GAP;
      return { element: el, x, y, width: colWidth, height };
    });
    return {
      positionedItems: items,
      totalHeight: Math.max(...colHeights, 0),
    };
  }, [elements, colCount, colWidth]);

  // Skeleton layout using the same shortest-column engine
  const skeletonLayout = useMemo(() => {
    const colHeights = new Array<number>(colCount).fill(0);
    const items = SKELETON_RATIOS.map((ratio, idx) => {
      let shortestCol = 0;
      for (let i = 1; i < colCount; i++) {
        if (colHeights[i] < colHeights[shortestCol]) shortestCol = i;
      }
      const x = shortestCol * (colWidth + GAP);
      const y = colHeights[shortestCol];
      const height = Math.round(colWidth / ratio);
      colHeights[shortestCol] += height + GAP;
      return { idx, x, y, width: colWidth, height };
    });
    return { items, height: Math.max(...colHeights, 0) };
  }, [colCount, colWidth]);

  if (isLoading) {
    return (
      <div ref={containerRef} className="relative w-full" style={{ height: skeletonLayout.height }}>
        {skeletonLayout.items.map((sk) => (
          <div
            key={sk.idx}
            className="absolute top-0 left-0 animate-pulse rounded-[14px] bg-[var(--skeleton-bg)]"
            style={{
              width: sk.width,
              height: sk.height,
              transform: `translate3d(${sk.x}px, ${sk.y}px, 0)`,
            }}
          />
        ))}
      </div>
    );
  }

  if (elements.length === 0) {
    return (
      <div ref={containerRef} className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-[16px] font-medium text-[var(--text-primary)]">No elements found</p>
        <p className="mt-1 text-[14px] text-[var(--text-tertiary)]">
          Try clearing your search query or selecting another category.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ height: Math.max(totalHeight, 240) }}
    >
      {positionedItems.map(({ element, x, y, width }) => {
        const isElevated = elevatedId === element.id;
        return (
          <div
            key={element.id}
            className={`masonry-item-transition absolute top-0 left-0 ${
              isElevated ? 'z-40' : 'z-10 hover:z-20'
            }`}
            style={{
              width,
              transform: `translate3d(${x}px, ${y}px, 0)`,
            }}
          >
            <ElementCard
              element={element}
              collections={collections}
              isLiked={likedIds.has(element.id)}
              onToggleLike={onToggleLike}
              onToggleCollection={onToggleCollection}
              onOpenCreateCollection={onOpenCreateCollection}
              onOpenDetail={onOpenDetail}
              onVisualSearch={onVisualSearch}
              onPopupStateChange={(open) =>
                setElevatedId(open ? element.id : elevatedId === element.id ? null : elevatedId)
              }
              onContextMenu={(e) => onContextMenuElement?.(e, element)}
            />
          </div>
        );
      })}
    </div>
  );
};
