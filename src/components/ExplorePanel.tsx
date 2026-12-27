import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Download,
  Heart,
  LocateFixed,
  Navigation,
  Printer,
  Route,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { getVisiblePlaces, type Catalog } from '../lib/catalog';
import {
  buildGoogleMapsUrl,
  buildJourneyDays,
  CATEGORY_FILTERS,
  chunkRouteStops,
  countMarks,
  distanceKm,
  formatDistance,
  type CategoryFilter,
  type MarkScope,
  type MarkStatus,
  type PlaceMarks,
} from '../lib/journey';
import type { PwaState } from '../lib/pwa';

interface ExplorePanelProps {
  open: boolean;
  catalog: Catalog;
  selectedWorkIds: ReadonlySet<string>;
  category: CategoryFilter;
  marks: PlaceMarks;
  pwa: PwaState;
  onClose: () => void;
  onCategoryChange: (category: CategoryFilter) => void;
  onToggleMark: (id: string, status: MarkStatus) => void;
  onSelectLocation: (id: string) => void;
  onPrint: () => void;
}

type ExploreTab = 'search' | 'list' | 'route';

export function ExplorePanel({
  open,
  catalog,
  selectedWorkIds,
  category,
  marks,
  pwa,
  onClose,
  onCategoryChange,
  onToggleMark,
  onSelectLocation,
  onPrint,
}: ExplorePanelProps) {
  const [tab, setTab] = useState<ExploreTab>('search');
  const [query, setQuery] = useState('');
  const [userPosition, setUserPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMessage, setGeoMessage] = useState('');
  const [locating, setLocating] = useState(false);
  const [routeScope, setRouteScope] = useState<MarkScope>('want');
  const [routeDays, setRouteDays] = useState<1 | 2>(1);
  const dialogRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;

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
        container.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])'),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === container)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      if (tab === 'search') searchRef.current?.focus({ preventScroll: true });
      else dialogRef.current?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(focusTimer);
  }, [open, tab]);

  const workPlaces = useMemo(() => getVisiblePlaces(catalog, selectedWorkIds), [catalog, selectedWorkIds]);
  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = { all: workPlaces.length, real: 0, prototype: 0, fiction: 0, gone: 0 };
    for (const place of workPlaces) counts[place.location.category] += 1;
    return counts;
  }, [workPlaces]);

  const results = useMemo(() => {
    const matched = getVisiblePlaces(catalog, selectedWorkIds, query).filter(
      (place) => category === 'all' || place.location.category === category,
    );
    if (!userPosition) return matched.map((place) => ({ place, distance: null as number | null }));
    return matched
      .map((place) => ({ place, distance: distanceKm(userPosition, place.location) }))
      .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
  }, [catalog, category, query, selectedWorkIds, userPosition]);

  const markCounts = countMarks(marks);
  const myLocations = useMemo(() => catalog.locations.filter((location) => Boolean(marks[location.id])), [catalog, marks]);
  const routeStops = buildJourneyDays(catalog, marks, routeScope, routeDays);
  const scopeCounts: Record<MarkScope, number> = {
    want: markCounts.want,
    visited: markCounts.visited,
    all: markCounts.total,
  };

  if (!open) return null;

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeoMessage('这个浏览器不支持定位。');
      return;
    }
    setLocating(true);
    setGeoMessage('正在获取位置…');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserPosition({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocating(false);
        setGeoMessage('已按距离从近到远排序。位置只在本机计算，不会上传。');
      },
      (error) => {
        setLocating(false);
        setGeoMessage(
          error.code === error.PERMISSION_DENIED
            ? '没有获得定位权限，请在浏览器设置中允许后再试。'
            : error.code === error.TIMEOUT
              ? '获取位置超时，请稍后再试。'
              : '暂时无法取得你的位置，请稍后再试。',
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  return (
    <div
      className="modal-backdrop explore-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="explore-panel"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="explore-title"
      >
        <header className="explore-panel__header">
          <div>
            <p className="eyebrow eyebrow--tight">SEARCH · MARKS · ROUTE</p>
            <h2 id="explore-title">探索与我的巡礼</h2>
          </div>
          <button type="button" className="icon-button explore-panel__close" aria-label="关闭探索面板" onClick={onClose}>
            <X size={19} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </header>

        <nav className="explore-tabs" role="tablist" aria-label="探索功能">
          <button
            type="button"
            role="tab"
            id="explore-tab-search"
            aria-selected={tab === 'search'}
            aria-controls="explore-panel-body"
            className={`explore-tab${tab === 'search' ? ' is-active' : ''}`}
            onClick={() => setTab('search')}
          >
            <Search size={16} strokeWidth={1.9} aria-hidden="true" />
            找地点
          </button>
          <button
            type="button"
            role="tab"
            id="explore-tab-list"
            aria-selected={tab === 'list'}
            aria-controls="explore-panel-body"
            className={`explore-tab${tab === 'list' ? ' is-active' : ''}`}
            onClick={() => setTab('list')}
          >
            <Heart size={16} strokeWidth={1.9} aria-hidden="true" />
            我的清单
            {markCounts.total > 0 ? <span className="explore-tab__count">{markCounts.total}</span> : null}
          </button>
          <button
            type="button"
            role="tab"
            id="explore-tab-route"
            aria-selected={tab === 'route'}
            aria-controls="explore-panel-body"
            className={`explore-tab${tab === 'route' ? ' is-active' : ''}`}
            onClick={() => setTab('route')}
          >
            <Route size={16} strokeWidth={1.9} aria-hidden="true" />
            巡礼路线
          </button>
        </nav>

        <div className="explore-panel__body" id="explore-panel-body" role="tabpanel" aria-labelledby={`explore-tab-${tab}`}>
          {tab === 'search' ? (
            <>
              <div className="explore-search">
                <Search size={18} strokeWidth={1.9} aria-hidden="true" />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="搜地点、日文名、地区或作品场景…"
                  aria-label="搜索地点"
                  autoComplete="off"
                />
                {query ? (
                  <button type="button" className="explore-search__clear" aria-label="清空搜索" onClick={() => setQuery('')}>
                    <X size={15} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="explore-categories" role="group" aria-label="按地点类型筛选地图">
                {CATEGORY_FILTERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`explore-chip${category === item.id ? ' is-active' : ''}`}
                    aria-pressed={category === item.id}
                    onClick={() => onCategoryChange(item.id)}
                  >
                    {item.label}
                    <span>{categoryCounts[item.id]}</span>
                  </button>
                ))}
              </div>

              <div className="explore-nearby">
                <button type="button" className="explore-nearby__button" onClick={locate} disabled={locating}>
                  <LocateFixed size={15} strokeWidth={1.9} aria-hidden="true" />
                  {locating ? '正在定位…' : userPosition ? '重新定位' : '按距离排序'}
                </button>
                {userPosition ? (
                  <button
                    type="button"
                    className="explore-text-button"
                    onClick={() => {
                      setUserPosition(null);
                      setGeoMessage('');
                    }}
                  >
                    清除距离
                  </button>
                ) : (
                  <span className="explore-nearby__hint">打开后会请求定位权限，位置只在本机计算、不上传。</span>
                )}
              </div>
              {geoMessage ? (
                <p className="explore-geo-message" role="status">
                  {geoMessage}
                </p>
              ) : null}

              <div className="explore-results-head">
                <strong>找到 {results.length} 个地点</strong>
                <span>搜索与分类跟随当前作品筛选</span>
              </div>
              {results.length > 0 ? (
                <ul className="explore-results">
                  {results.map(({ place, distance }) => {
                    const { location, appearances } = place;
                    const mark = marks[location.id];
                    return (
                      <li key={location.id}>
                        <button type="button" className="explore-result" onClick={() => onSelectLocation(location.id)}>
                          <span className={`explore-result__glyph status-dot--${location.category}`} aria-hidden="true" />
                          <span className="explore-result__main">
                            <strong>{location.name}</strong>
                            <small>
                              {location.prefecture} · {location.locality} · {appearances.map((appearance) => `《${appearance.work.title}》`).join(' ')}
                            </small>
                          </span>
                          {distance !== null ? (
                            <span className="explore-result__distance" data-distance-km={distance.toFixed(3)}>
                              {formatDistance(distance)}
                            </span>
                          ) : null}
                          {mark ? <span className={`explore-result__mark is-${mark}`}>{mark === 'visited' ? '已去过' : '想去'}</span> : null}
                          <ChevronRight size={15} strokeWidth={1.8} aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="explore-empty">
                  <Search size={24} strokeWidth={1.5} aria-hidden="true" />
                  <p>{workPlaces.length === 0 ? '当前作品筛选下没有地点，请先在右上角调整作品。' : '没有找到匹配的地点，试试换一个关键词或「全部」。'}</p>
                </div>
              )}
            </>
          ) : null}

          {tab === 'list' ? (
            <>
              <div className="explore-stats">
                <div>
                  <span>
                    <Heart size={14} aria-hidden="true" /> 想去 <strong>{markCounts.want}</strong>
                  </span>
                  <span>
                    <Check size={14} aria-hidden="true" /> 已去过 <strong>{markCounts.visited}</strong>
                  </span>
                  <small>共 {markCounts.total} / {catalog.locations.length} 个地点</small>
                </div>
                <div className="explore-progress" aria-hidden="true">
                  <span style={{ width: `${(markCounts.visited / catalog.locations.length) * 100}%` }} />
                </div>
                <button type="button" className="explore-print-button" onClick={onPrint} disabled={markCounts.total === 0}>
                  <Printer size={15} strokeWidth={1.9} aria-hidden="true" />
                  打印 / 存为 PDF
                </button>
              </div>
              {markCounts.total === 0 ? (
                <div className="explore-empty">
                  <Heart size={25} strokeWidth={1.5} aria-hidden="true" />
                  <p>打开任意地点详情，点「想去」或「已去过」，这里就会成为你的专属巡礼清单；路线也会根据这些标记自动生成。</p>
                </div>
              ) : (
                <div className="explore-mark-groups">
                  {(['want', 'visited'] as const).map((status) => {
                    const list = myLocations.filter((location) => marks[location.id] === status);
                    if (list.length === 0) return null;
                    return (
                      <section key={status} className="explore-mark-group">
                        <h3>{status === 'want' ? '想去' : '已去过'} <span>{list.length}</span></h3>
                        <ul>
                          {list.map((location) => (
                            <li key={location.id} className="explore-mark-row">
                              <button type="button" className="explore-mark-row__open" onClick={() => onSelectLocation(location.id)}>
                                <strong>{location.name}</strong>
                                <small>{location.prefecture} · {location.locality}</small>
                              </button>
                              <button
                                type="button"
                                className="explore-mark-row__status"
                                onClick={() => onToggleMark(location.id, status === 'want' ? 'visited' : 'want')}
                              >
                                {status === 'want' ? '标为已去过' : '改回想去'}
                              </button>
                              <button
                                type="button"
                                className="explore-mark-row__remove"
                                aria-label={`从清单移除${location.name}`}
                                title="移除"
                                onClick={() => onToggleMark(location.id, status)}
                              >
                                <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      </section>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}

          {tab === 'route' ? (
            <>
              <div className="explore-route-controls">
                <div>
                  <span className="explore-control-label">地点来源</span>
                  <div className="explore-segmented" role="group" aria-label="选择路线地点来源">
                    {(['want', 'visited', 'all'] as const).map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        aria-pressed={routeScope === scope}
                        className={routeScope === scope ? 'is-active' : ''}
                        onClick={() => setRouteScope(scope)}
                      >
                        {scope === 'want' ? '想去' : scope === 'visited' ? '已去过' : '全部标记'}
                        <span>{scopeCounts[scope]}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="explore-control-label">旅行天数</span>
                  <div className="explore-segmented" role="group" aria-label="选择旅行天数">
                    {([1, 2] as const).map((days) => (
                      <button
                        key={days}
                        type="button"
                        aria-pressed={routeDays === days}
                        className={routeDays === days ? 'is-active' : ''}
                        onClick={() => setRouteDays(days)}
                      >
                        {days} 天
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <p className="explore-route-hint">
                按地区从北到南排列，同一地区内按最近邻排序；两日路线从中间切分。距离为直线估算、仅供排序，请为实际交通预留时间。
              </p>
              {routeStops.length === 0 ? (
                <div className="explore-empty">
                  <Route size={25} strokeWidth={1.5} aria-hidden="true" />
                  <p>{scopeCounts[routeScope] === 0 ? `还没有标记为「${routeScope === 'want' ? '想去' : routeScope === 'visited' ? '已去过' : '想去 / 已去过'}」的地点。先在详情或「我的清单」中标记，再来生成路线。` : '还没有可以规划的标记地点。'}</p>
                </div>
              ) : (
                <div className="explore-route-days">
                  {routeStops.map((day) => {
                    const chunks = chunkRouteStops(day.stops, 10);
                    const straightKm = day.stops.reduce((sum, stop) => sum + stop.distanceFromPreviousKm, 0);
                    return (
                      <section key={day.day} className="explore-route-day">
                        <header>
                          <h3>Day {day.day}</h3>
                          <span>{day.stops.length} 站 · 直线约 {formatDistance(straightKm)}</span>
                        </header>
                        <ol>
                          {day.stops.map((stop, index) => (
                            <li key={stop.location.id} className="explore-route-stop">
                              <span className="explore-route-stop__index">{index + 1}</span>
                              <button type="button" className="explore-route-stop__open" onClick={() => onSelectLocation(stop.location.id)}>
                                <strong>{stop.location.name}</strong>
                                <small>
                                  {stop.location.prefecture} · {stop.location.locality}
                                  {index > 0 ? ` · 距上一站约 ${formatDistance(stop.distanceFromPreviousKm)}` : ' · 起点'}
                                </small>
                              </button>
                            </li>
                          ))}
                        </ol>
                        <div className="explore-route-links">
                          {chunks.map((chunk, index) => (
                            <a
                              key={index}
                              className="explore-map-link"
                              href={buildGoogleMapsUrl(chunk) ?? '#'}
                              target="_blank"
                              rel="noreferrer noopener"
                            >
                              <Navigation size={14} strokeWidth={1.9} aria-hidden="true" />
                              {chunks.length > 1 ? `Google 地图 · ${index * 10 + 1}–${index * 10 + chunk.length} 站` : 'Google 地图打开路线'}
                            </a>
                          ))}
                        </div>
                        {chunks.length > 1 ? <p className="explore-route-chunk-note">Google 地图网页一次最多接收 10 个途经点，已按顺序拆成 {chunks.length} 段。</p> : null}
                      </section>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}
        </div>

        <footer className="explore-panel__footer">
          <span className={`explore-pwa-status${pwa.offlineReady ? ' is-ready' : ''}`}>
            <i aria-hidden="true" />
            {pwa.installed ? '已作为应用安装' : pwa.offlineReady ? '离线资源已缓存，可在无网络时阅读已访问地点' : '离线缓存准备中…'}
          </span>
          {!pwa.installed && pwa.canInstall ? (
            <button type="button" className="explore-install-button" onClick={() => void pwa.install()}>
              <Download size={14} strokeWidth={1.9} aria-hidden="true" />
              安装到主屏幕
            </button>
          ) : !pwa.installed ? (
            <span className="explore-install-hint">浏览器菜单可「添加到主屏幕」</span>
          ) : null}
        </footer>
      </section>
    </div>
  );
}
