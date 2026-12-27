import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Heart,
  Info,
  Layers,
  Lightbulb,
  MapPin,
  Scale,
  Share2,
  TrainFront,
  Users,
} from 'lucide-react';
import type { ImageAsset, PlaceView } from '../data/types';
import { PLACE_CATEGORIES, PRECISION_LABELS } from '../data/types';
import { formatCoordinates, getExternalMap } from '../lib/format';
import type { MarkStatus } from '../lib/journey';
import { PhotoSlot } from './PhotoSlot';

interface PlaceDetailProps {
  place: PlaceView;
  onBack: () => void;
  onShare: (locationId: string) => void;
  mark: MarkStatus | null;
  onToggleMark: (status: MarkStatus) => void;
}

function ScenePhoto({ image, fallbackAlt }: { image: ImageAsset; fallbackAlt: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [image.src]);

  if (!image.src || failed) return null;

  return (
    <figure className="scene-photo">
      <img
        src={image.src}
        alt={image.alt || fallbackAlt}
        loading="lazy"
        onError={() => setFailed(true)}
      />
      {image.credit ? (
        <figcaption>
          {image.credit}
          {image.license ? ` · ${image.license}` : ''}
        </figcaption>
      ) : null}
    </figure>
  );
}

export function PlaceDetail({ place, onBack, onShare, mark, onToggleMark }: PlaceDetailProps) {
  const { location, appearances } = place;
  const backRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const category = PLACE_CATEGORIES[location.category];
  const externalMap = getExternalMap(location);
  const concept = location.category === 'fiction';

  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
    scrollRef.current?.scrollTo({ top: 0 });
  }, []);

  return (
    <article className="detail" aria-labelledby="place-title">
      <div className="detail__topbar">
        <button ref={backRef} type="button" className="detail__back" onClick={onBack}>
          <ArrowLeft size={17} strokeWidth={1.9} aria-hidden="true" />
          <span>返回地图</span>
        </button>
        <span className="detail__topbar-title">地点详情</span>
        <button
          type="button"
          className="icon-button"
          aria-label="复制这个地点的链接"
          title="复制地点链接"
          onClick={() => onShare(location.id)}
        >
          <Share2 size={17} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      <div className="detail__scroll" ref={scrollRef}>
        <div className="detail__hero">
          <PhotoSlot
            image={location.image}
            eyebrow={concept ? 'CONCEPT ART SLOT · 场景概念图位' : 'PHOTO SLOT · 实景影像位'}
            title={location.name}
            subtitle={concept ? '留一格，给想象中的那座城。' : '留一格，给亲眼所见的风景。'}
            concept={concept}
          />
        </div>

        <div className="detail__content">
          <div className="detail__badges">
            <span className={`status-badge status-badge--${location.category}`}>
              <i aria-hidden="true" />
              {category.name}
            </span>
            <span className="detail__precision">
              {PRECISION_LABELS[location.precision]} · {formatCoordinates(location)}
            </span>
          </div>

          <h2 className="detail__title" id="place-title">
            {location.name}
          </h2>
          {location.jpName ? <p className="detail__jp">{location.jpName}</p> : null}
          <p className="detail__where">
            <MapPin size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>
              {location.prefecture} · {location.locality}
            </span>
          </p>
          <p className={`detail__explainer detail__explainer--${location.category}`}>{category.description}</p>

          <div className="detail__actions">
            <div className="detail__marks" role="group" aria-label="我的巡礼清单">
              <button
                type="button"
                className={`detail__mark detail__mark--want${mark === 'want' ? ' is-active' : ''}`}
                aria-pressed={mark === 'want'}
                onClick={() => onToggleMark('want')}
              >
                <Heart size={15} strokeWidth={1.9} aria-hidden="true" />
                想去
              </button>
              <button
                type="button"
                className={`detail__mark detail__mark--visited${mark === 'visited' ? ' is-active' : ''}`}
                aria-pressed={mark === 'visited'}
                onClick={() => onToggleMark('visited')}
              >
                <CheckCircle2 size={15} strokeWidth={1.9} aria-hidden="true" />
                已去过
              </button>
            </div>
            {externalMap ? (
              <a
                className="button button--secondary detail__external"
                href={externalMap.url}
                target="_blank"
                rel="noreferrer noopener"
                title={externalMap.label}
              >
                Google 地图
                <ArrowUpRight size={15} strokeWidth={1.9} aria-hidden="true" />
              </a>
            ) : null}
          </div>

          {location.coordinateNote ? (
            <p className="coordinate-note">
              <Info size={15} strokeWidth={1.8} aria-hidden="true" />
              <span>{location.coordinateNote}</span>
            </p>
          ) : null}

          {appearances.length > 1 ? (
            <p className="dedupe-note">
              <Layers size={14} strokeWidth={1.9} aria-hidden="true" />
              同一地点，{appearances.length} 段故事在这里相遇。
            </p>
          ) : null}

          <div className="appearances">
            {appearances.map((appearance) => {
              const workStyle = {
                '--work-color': appearance.work.color,
                '--work-tint': appearance.work.tint,
              } as CSSProperties;
              return (
                <section className="appearance" key={appearance.id} style={workStyle} aria-label={`${appearance.work.title}：${appearance.sceneTitle}`}>
                  <header className="appearance__work">
                    <span className="work-stamp" aria-hidden="true">
                      {appearance.work.mark}
                    </span>
                    <span className="appearance__work-name">
                      <strong>《{appearance.work.title}》</strong>
                      <span>{appearance.work.subtitle}</span>
                    </span>
                    <span className="appearance__work-meta">
                      {appearance.work.creator} · {appearance.work.period}
                    </span>
                  </header>

                  <h3 className="appearance__title">{appearance.sceneTitle}</h3>

                  {appearance.quote ? (
                    <figure className="scene-quote">
                      <blockquote>
                        <span aria-hidden="true">“</span>
                        {appearance.quote.text}
                        <span aria-hidden="true">”</span>
                      </blockquote>
                      <figcaption>
                        {appearance.quote.speaker ? `${appearance.quote.speaker} · ` : ''}
                        {appearance.quote.source}
                      </figcaption>
                    </figure>
                  ) : null}

                  <p className="appearance__synopsis">{appearance.synopsis}</p>

                  {appearance.image?.src ? (
                    <ScenePhoto image={appearance.image} fallbackAlt={appearance.sceneTitle} />
                  ) : null}

                  <div className="appearance__meta">
                    <div className="meta-row">
                      <span className="meta-row__label">
                        <BookOpen size={14} strokeWidth={1.8} aria-hidden="true" />
                        出自
                      </span>
                      <ul className="chapter-list" aria-label="出现章节">
                        {appearance.chapters.map((chapter) => (
                          <li key={chapter}>{chapter}</li>
                        ))}
                      </ul>
                    </div>
                    {appearance.characters && appearance.characters.length > 0 ? (
                      <div className="meta-row">
                        <span className="meta-row__label">
                          <Users size={14} strokeWidth={1.8} aria-hidden="true" />
                          人物
                        </span>
                        <p className="character-line">{appearance.characters.join(' · ')}</p>
                      </div>
                    ) : null}
                  </div>

                  {appearance.realityCheck ? (
                    <aside className="reality-card" aria-label="书里与现实的差别">
                      <div className="reality-card__title">
                        <Scale size={15} strokeWidth={1.9} aria-hidden="true" />
                        书里 × 现实
                      </div>
                      <p>{appearance.realityCheck}</p>
                    </aside>
                  ) : null}
                </section>
              );
            })}
          </div>

          <section className="visit-section" aria-labelledby="visit-title">
            <div className="section-title">
              <span className="section-title__line" aria-hidden="true" />
              <h3 id="visit-title">抵达现场</h3>
            </div>
            <div className="visit-row">
              <span className="visit-row__icon" aria-hidden="true">
                <TrainFront size={16} strokeWidth={1.8} />
              </span>
              <div>
                <h4>怎么去</h4>
                <p>{location.access}</p>
              </div>
            </div>
            <div className="visit-row">
              <span className="visit-row__icon" aria-hidden="true">
                <Lightbulb size={16} strokeWidth={1.8} />
              </span>
              <div>
                <h4>小贴士</h4>
                <p>{location.tip}</p>
              </div>
            </div>
          </section>

          <p className="detail__footnote">
            路线、开放时间与票务会变化，出发前请以官方最新信息为准。本页为非官方粉丝考据，图钉坐标为故事关联位置，不替代导航。
          </p>
        </div>
      </div>
    </article>
  );
}
