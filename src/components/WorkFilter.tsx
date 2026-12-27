import { useEffect, useRef, type CSSProperties } from 'react';
import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { Catalog } from '../lib/catalog';
import { getWorkLocationCounts } from '../lib/catalog';

interface WorkFilterProps {
  catalog: Catalog;
  selectedWorkIds: ReadonlySet<string>;
  onToggleWork: (workId: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WorkFilter({
  catalog,
  selectedWorkIds,
  onToggleWork,
  onSelectAll,
  onClearAll,
  open,
  onOpenChange,
}: WorkFilterProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const firstCheckboxRef = useRef<HTMLInputElement>(null);
  const counts = getWorkLocationCounts(catalog);
  const selectedCount = catalog.works.filter((work) => selectedWorkIds.has(work.id)).length;
  const allSelected = selectedCount === catalog.works.length;

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onOpenChange(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onOpenChange(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    const frame = window.requestAnimationFrame(() => firstCheckboxRef.current?.focus());
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
      window.cancelAnimationFrame(frame);
    };
  }, [open, onOpenChange]);

  return (
    <div className="work-filter" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`filter-trigger${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-controls="work-filter-panel"
        aria-haspopup="dialog"
        aria-label={`筛选作品，已选 ${selectedCount} 部，共 ${catalog.works.length} 部`}
        onClick={() => onOpenChange(!open)}
      >
        <SlidersHorizontal size={16} strokeWidth={1.9} aria-hidden="true" />
        <span>筛选作品</span>
        <span className="filter-trigger__count" aria-label={`已选 ${selectedCount} 部，共 ${catalog.works.length} 部`}>
          {selectedCount}
          <span aria-hidden="true">/{catalog.works.length}</span>
        </span>
        <ChevronDown size={15} strokeWidth={2} aria-hidden="true" className="filter-trigger__chevron" />
      </button>

      {open ? (
        <div
          id="work-filter-panel"
          className="filter-popover"
          role="dialog"
          aria-modal="false"
          aria-labelledby="filter-title"
        >
          <div className="filter-popover__head">
            <p className="eyebrow eyebrow--tight">CHOOSE YOUR STORIES</p>
            <h2 id="filter-title">这次，想看谁的故事？</h2>
            <p>自由勾选任意作品，地图图钉、图例与详情会实时更新。</p>
          </div>

          <div className="filter-works" role="group" aria-label="选择作品">
            {catalog.works.map((work, index) => {
              const checked = selectedWorkIds.has(work.id);
              const style = {
                '--work-color': work.color,
                '--work-tint': work.tint,
              } as CSSProperties;
              return (
                <label
                  key={work.id}
                  className={`filter-work${checked ? ' is-checked' : ''}`}
                  style={style}
                >
                  <input
                    ref={index === 0 ? firstCheckboxRef : undefined}
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleWork(work.id)}
                  />
                  <span className="filter-work__check" aria-hidden="true">
                    <Check size={14} strokeWidth={2.8} />
                  </span>
                  <span className="filter-work__mark" aria-hidden="true">
                    {work.mark}
                  </span>
                  <span className="filter-work__text">
                    <span className="filter-work__title">
                      {work.title}
                      <em>{work.subtitle}</em>
                    </span>
                    <span className="filter-work__desc">{work.descriptor}</span>
                  </span>
                  <span className="filter-work__count">
                    <strong>{counts.get(work.id) ?? 0}</strong>
                    <small>处地点</small>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="filter-popover__bulk">
            <div className="filter-popover__bulk-actions">
              <button type="button" onClick={onSelectAll} disabled={allSelected}>
                全选
              </button>
              <span aria-hidden="true">/</span>
              <button type="button" onClick={onClearAll} disabled={selectedCount === 0}>
                清空
              </button>
            </div>
            <span>
              已选 {selectedCount} / {catalog.works.length} 部
            </span>
          </div>

          <div className="filter-popover__future">
            <span className="filter-popover__future-plus" aria-hidden="true">
              +
            </span>
            <div>
              <strong>更多作品，正在路上</strong>
              <p>以后接入新作品时，同一个现实地点仍只有一枚图钉，详情里各自成篇。</p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
