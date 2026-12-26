import { useEffect, useRef } from 'react';
import { ArrowUpRight, BookOpen, Images, Layers, X } from 'lucide-react';
import { SOURCE_NOTES } from '../data/dataset';
import type { PlaceCategory } from '../data/types';
import { PLACE_CATEGORIES } from '../data/types';
import type { Catalog } from '../lib/catalog';
import { MarkerGlyph } from './MarkerGlyph';

interface AboutDialogProps {
  open: boolean;
  catalog: Catalog;
  onClose: () => void;
}

const CATEGORY_ORDER: PlaceCategory[] = ['real', 'prototype', 'fiction', 'gone'];

export function AboutDialog({ open, catalog, onClose }: AboutDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const container = dialogRef.current;
      if (!container) return;
      const focusable = Array.from(
        container.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  if (!open) return null;

  const counts = CATEGORY_ORDER.map((category) => ({
    category,
    count: catalog.locations.filter((location) => location.category === category).length,
  }));
  const sharedCount = catalog.locations.filter((location) => {
    const works = new Set((catalog.scenesByLocation.get(location.id) ?? []).map((scene) => scene.workId));
    return works.size > 1;
  }).length;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="about-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        aria-describedby="about-lead"
      >
        <button
          ref={closeRef}
          type="button"
          className="about-dialog__close icon-button"
          aria-label="关闭关于地图"
          onClick={onClose}
        >
          <X size={19} strokeWidth={1.8} aria-hidden="true" />
        </button>

        <div className="about-dialog__scroll">
          <header className="about-dialog__header">
            <p className="eyebrow eyebrow--tight">ABOUT THE ATLAS</p>
            <h2 id="about-title">关于这张地图</h2>
            <p id="about-lead" className="about-dialog__lead">
              <span className="about-lead__line">一张由小说、现实与克制的好奇心共同绘成的地图。</span>{' '}
              <span className="about-lead__line">
                当前收录
                {catalog.works.map((work, index) => (
                  <span key={work.id}>
                    {index > 0 ? '、' : ''}
                    <span className="nowrap">《{work.title}》</span>
                  </span>
                ))}
                ，共 {catalog.locations.length} 处故事地点、{catalog.works.length} 部作品。
              </span>
            </p>
          </header>

          <div className="about-dialog__body">
            <section aria-labelledby="about-legend-title">
              <h3 id="about-legend-title" className="about-section-title">
                <span>01</span>四种图钉，四种现实距离
              </h3>
              <p className="about-copy">
                小说把真实地标写进了故事，也虚构了整座大楼、整口井与整座小镇。我们没有把两者混在一起：
                每一处都注明它究竟是实地、原型、虚构，还是已经消失。
              </p>
              <ul className="about-legend">
                {counts.map(({ category, count }) => (
                  <li key={category} className={`about-legend__item about-legend__item--${category}`}>
                    <MarkerGlyph category={category} size={28} />
                    <div>
                      <strong>
                        {PLACE_CATEGORIES[category].name}
                        <em>{count} 处</em>
                      </strong>
                      <p>{PLACE_CATEGORIES[category].description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="about-dedupe-title">
              <h3 id="about-dedupe-title" className="about-section-title">
                <span>02</span>一个地点，只有一枚图钉
              </h3>
              <div className="about-rules">
                <div className="about-rule">
                  <span className="about-rule__num">A</span>
                  <div>
                    <strong>坐标只属于地点。</strong>
                    <p>
                      一个现实地点在「地点主表」里只存一次经纬度。同一地点写到十次，也只是同一枚图钉；
                      详情里再把各段情节都列出来。
                    </p>
                  </div>
                </div>
                <div className="about-rule">
                  <span className="about-rule__num">B</span>
                  <div>
                    <strong>作品只负责讲故事。</strong>
                    <p>
                      每个场景通过地点编号关联到地点。当前有 {sharedCount} 处现实地点同时被两部作品写到——
                      东京塔、东京晴空塔、涩谷十字路口。选中两部作品，它们仍各只有一枚图钉；
                      取消其中一部，另一个人的故事也不会被一起带走。
                    </p>
                  </div>
                </div>
                <div className="about-rule">
                  <span className="about-rule__num">C</span>
                  <div>
                    <strong>筛选是自由的。</strong>
                    <p>
                      右上角可以任意勾选作品。地图上的图钉颜色会跟着当前作品变化：单选时使用作品主色，
                      多选时共享地点以分格色环 / 扇形标出交集。清空作品会得到一张空地图，不会擅自替你选回来。
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section aria-labelledby="about-image-title">
              <h3 id="about-image-title" className="about-section-title">
                <span>03</span>关于图片位与后续作品
              </h3>
              <div className="about-feature-grid">
                <div className="about-feature">
                  <Images size={19} strokeWidth={1.7} aria-hidden="true" />
                  <div>
                    <strong>图片位已留好</strong>
                    <p>
                      当前详情里是原创的占位画面，没有搬运剧照、漫画或未获授权的实拍。每条地点数据都预留了图片字段；
                      填入地址、替代文字和署名后，占位图会自动换成图片。每个作品场景也有自己的图位。
                    </p>
                  </div>
                </div>
                <div className="about-feature">
                  <Layers size={19} strokeWidth={1.7} aria-hidden="true" />
                  <div>
                    <strong>新作品直接接进来</strong>
                    <p>
                      新增一部作品只需补上作品档案和它的场景，不用改地图或筛选器。
                      已有的地点直接复用地点编号，新地点才新增坐标。这样图钉数量只会随「去过的现实地点」增加。
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section aria-labelledby="about-source-title">
              <h3 id="about-source-title" className="about-section-title">
                <span>04</span>资料从哪里来
              </h3>
              <div className="about-sources">
                {SOURCE_NOTES.map((source) => (
                  <div key={source.label} className="about-source">
                    <span className="about-source__label">{source.label}</span>
                    <div>
                      <p>{source.detail}</p>
                      {'links' in source && source.links ? (
                        <p className="about-source__links">
                          {source.links.map((link) => (
                            <a key={link.url} href={link.url} target="_blank" rel="noreferrer noopener">
                              {link.label}
                              <ArrowUpRight size={12} strokeWidth={1.9} aria-hidden="true" />
                            </a>
                          ))}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section aria-labelledby="about-contact-title">
              <h3 id="about-contact-title" className="about-section-title">
                <span>05</span>项目与联系
              </h3>
              <div className="about-contact">
                <div className="about-contact__item">
                  <span className="about-contact__label">项目地址</span>
                  <a
                    className="about-contact__value"
                    href="https://github.com/siyu-sug/junrei-atlas"
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    github.com/siyu-sug/junrei-atlas
                    <ArrowUpRight size={12} strokeWidth={1.9} aria-hidden="true" />
                  </a>
                </div>
                <div className="about-contact__item">
                  <span className="about-contact__label">邮箱</span>
                  <a className="about-contact__value" href="mailto:342788389@qq.com">
                    342788389@qq.com
                  </a>
                </div>
                <div className="about-contact__item">
                  <span className="about-contact__label">QQ 群</span>
                  <span className="about-contact__value about-contact__value--plain">904538320</span>
                </div>
              </div>
            </section>
          </div>

          <footer className="about-dialog__footer">
            <p>
              <BookOpen size={14} strokeWidth={1.8} aria-hidden="true" />
              非官方粉丝项目，与《龙族》及任何其他作品的版权方无关。作品权利归原作者与相关权利人所有；
              本站情节概述为考据整理，短引仅作评论与说明，请支持正版。
            </p>
            <button type="button" className="button button--primary about-dialog__done" onClick={onClose}>
              开始探索
            </button>
          </footer>
        </div>
      </section>
    </div>
  );
}
