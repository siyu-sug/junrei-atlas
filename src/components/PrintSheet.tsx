import type { Catalog } from '../lib/catalog';
import { countMarks, type PlaceMarks } from '../lib/journey';
import { PLACE_CATEGORIES } from '../data/types';

interface PrintSheetProps {
  catalog: Catalog;
  marks: PlaceMarks;
}

/** 仅打印时显示；浏览器「打印 / 另存为 PDF」会输出这份 A4 巡礼手账页。 */
export function PrintSheet({ catalog, marks }: PrintSheetProps) {
  const counts = countMarks(marks);
  const marked = catalog.locations
    .filter((location) => Boolean(marks[location.id]))
    .sort((a, b) => {
      // 已去过放前面，其内按东北 → 九州、都道府县与名称排序。
      const statusOrder = (marks[a.id] === 'visited' ? 0 : 1) - (marks[b.id] === 'visited' ? 0 : 1);
      return statusOrder || a.prefecture.localeCompare(b.prefecture, 'ja') || a.name.localeCompare(b.name, 'zh-CN');
    });

  if (counts.total === 0) return null;

  return (
    <article className="print-sheet" id="pilgrimage-print-sheet" aria-label="打印版巡礼清单">
      <header className="print-sheet__header">
        <div>
          <p className="print-sheet__kicker">JUNREI ATLAS · PERSONAL PILGRIMAGE LIST</p>
          <h1>我的巡礼清单</h1>
        </div>
        <div className="print-sheet__stats">
          <span>已去过 <strong>{counts.visited}</strong></span>
          <span>想去 <strong>{counts.want}</strong></span>
          <span>共 <strong>{counts.total}</strong> / {catalog.locations.length} 处</span>
        </div>
      </header>
      <p className="print-sheet__note">
        □ 在出发前勾选进度 · 插画为 AI 生成的艺术演绎（非实景照片），仅作氛围提示，不替代导航与官方信息。
      </p>
      <div className="print-grid">
        {marked.map((location) => {
          const works = [...new Set((catalog.scenesByLocation.get(location.id) ?? []).map((scene) => scene.workId))]
            .map((workId) => catalog.workMap.get(workId)?.title)
            .filter(Boolean);
          const isVisited = marks[location.id] === 'visited';
          return (
            <section key={location.id} className={`print-card${isVisited ? ' is-visited' : ''}`}>
              {location.image?.src ? <img className="print-card__image" src={location.image.src} alt="" /> : null}
              <div className="print-card__body">
                <div className="print-card__title">
                  <h2>{location.name}</h2>
                  <span className={`print-card__box${isVisited ? ' is-checked' : ''}`} aria-label={isVisited ? '已去过' : '想去'}>
                    {isVisited ? '✓' : ''}
                  </span>
                </div>
                <p className="print-card__jp">{location.jpName ?? location.name}</p>
                <p className="print-card__meta">
                  {location.prefecture} · {location.locality} · {PLACE_CATEGORIES[location.category].name}
                </p>
                <p className="print-card__works">{works.map((title) => `《${title}》`).join(' · ')}</p>
                <p className="print-card__status">{isVisited ? '已去过' : '想去'}</p>
              </div>
            </section>
          );
        })}
      </div>
      <footer className="print-sheet__footer">
        <span>巡礼帖 · JUNREI ATLAS</span>
        <span>保留一点好奇，把故事里的日本走成自己的地图。</span>
      </footer>
    </article>
  );
}
