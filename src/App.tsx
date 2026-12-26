import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Info } from 'lucide-react';
import { DATASET } from './data/dataset';
import { buildCatalog, getPlaceView, getVisiblePlaces } from './lib/catalog';
import { useMediaQuery } from './lib/useMediaQuery';
import { AboutDialog } from './components/AboutDialog';
import { JapanMap, type JapanMapHandle } from './components/JapanMap';
import { PlaceDetail } from './components/PlaceDetail';
import { WorkFilter } from './components/WorkFilter';

const catalog = buildCatalog(DATASET);
const ALL_WORK_IDS = catalog.works.map((work) => work.id);
const DRAWER_WIDTH = 468;

interface UrlState {
  workIds: string[];
  placeId: string | null;
}

function readUrlState(): UrlState {
  const params = new URLSearchParams(window.location.search);
  const worksParam = params.get('works');
  let workIds: string[];
  if (worksParam === null) {
    workIds = ALL_WORK_IDS;
  } else if (worksParam === 'none' || worksParam === '') {
    workIds = [];
  } else {
    const requested = new Set(worksParam.split(','));
    workIds = ALL_WORK_IDS.filter((id) => requested.has(id));
  }

  let placeId = params.get('place');
  if (placeId && !catalog.locationMap.has(placeId)) placeId = null;
  if (placeId) {
    const placeHasSelectedWork = (catalog.scenesByLocation.get(placeId) ?? []).some((scene) =>
      workIds.includes(scene.workId),
    );
    if (!placeHasSelectedWork) placeId = null;
  }

  return { workIds, placeId };
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 某些浏览器 / 权限环境会拒绝 Clipboard API，下面用降级方案再试一次。
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

export default function App() {
  const initial = useMemo(readUrlState, []);
  const isNarrow = useMediaQuery('(max-width: 820px)');
  const [selectedWorkIds, setSelectedWorkIds] = useState<string[]>(initial.workIds);
  const [selectedId, setSelectedId] = useState<string | null>(initial.placeId);
  const [detailOpen, setDetailOpen] = useState(Boolean(initial.placeId));
  const [filterOpen, setFilterOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const mapRef = useRef<JapanMapHandle>(null);
  const toastTimer = useRef<number | null>(null);
  // 首次进入和 popstate 只校正当前历史记录；用户主动改变筛选或地点时再新增记录。
  const replaceHistoryOnSync = useRef(true);

  const selectedWorkSet = useMemo(() => new Set(selectedWorkIds), [selectedWorkIds]);
  const places = useMemo(() => getVisiblePlaces(catalog, selectedWorkSet), [selectedWorkSet]);
  const activePlace = useMemo(
    () => (selectedId ? getPlaceView(catalog, selectedId, selectedWorkSet) : null),
    [selectedId, selectedWorkSet],
  );
  const activePlaceIsVisible = Boolean(activePlace && activePlace.appearances.length > 0);
  const showDetail = Boolean(detailOpen && activePlaceIsVisible);
  const selectedWorkCount = selectedWorkIds.length;

  // 如果筛选后当前详情已经没有任何选中的作品，就把它合上。
  useEffect(() => {
    if (!selectedId) return;
    if (!activePlaceIsVisible) {
      setSelectedId(null);
      setDetailOpen(false);
    }
  }, [selectedId, activePlaceIsVisible]);

  // 将当前状态同步回可分享的 URL（不刷新页面）。
  // 用户每次切换筛选或打开 / 关闭地点都新增一条历史记录，浏览器前进 / 后退
  // 才能在筛选与地点之间往返；首次载入、popstate 与非法参数纠正只替换当前记录。
  useEffect(() => {
    const params = new URLSearchParams();
    const orderedSelected = ALL_WORK_IDS.filter((id) => selectedWorkSet.has(id));
    if (orderedSelected.length === 0) params.set('works', 'none');
    else if (orderedSelected.length !== ALL_WORK_IDS.length) params.set('works', orderedSelected.join(','));
    if (selectedId && activePlaceIsVisible) params.set('place', selectedId);
    const search = params.toString();
    const nextUrl = `${window.location.pathname}${search ? `?${search}` : ''}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      if (replaceHistoryOnSync.current) {
        window.history.replaceState(window.history.state, '', nextUrl);
      } else {
        window.history.pushState(window.history.state, '', nextUrl);
      }
    }
    replaceHistoryOnSync.current = false;
  }, [selectedWorkSet, selectedId, activePlaceIsVisible]);

  // 浏览器前进 / 后退时恢复筛选与地点。
  useEffect(() => {
    const handlePopState = () => {
      const next = readUrlState();
      replaceHistoryOnSync.current = true;
      setSelectedWorkIds(next.workIds);
      setSelectedId(next.placeId);
      setDetailOpen(Boolean(next.placeId));
      if (next.placeId) {
        const location = catalog.locationMap.get(next.placeId);
        if (location) {
          window.setTimeout(
            () => mapRef.current?.focusLocation(location, { offsetX: isNarrow ? 0 : -DRAWER_WIDTH / 2 }),
            90,
          );
        }
      } else {
        window.setTimeout(() => mapRef.current?.resetView(false), 40);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isNarrow]);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  /** 桌面端详情从右侧覆盖地图时，让选中图钉落在剩余可见区域的中心。 */
  const drawerOffset = (): number => {
    return isNarrow ? 0 : -DRAWER_WIDTH / 2;
  };

  const selectPlace = useCallback(
    (locationId: string) => {
      const location = catalog.locationMap.get(locationId);
      if (!location) return;
      setSelectedId(locationId);
      setDetailOpen(true);
      window.setTimeout(() => {
        mapRef.current?.focusLocation(location, { offsetX: drawerOffset() });
      }, isNarrow ? 20 : 60);
    },
    [isNarrow],
  );

  const closeDetail = useCallback(() => {
    const location = selectedId ? catalog.locationMap.get(selectedId) : null;
    setSelectedId(null);
    setDetailOpen(false);
    if (location) {
      window.setTimeout(() => mapRef.current?.focusLocation(location), 90);
    }
  }, [selectedId]);

  const locateOnMap = useCallback(
    (location: NonNullable<typeof activePlace>['location']) => {
      mapRef.current?.focusLocation(location, { offsetX: detailOpen && !isNarrow ? drawerOffset() : 0 });
      if (isNarrow) {
        setDetailOpen(false);
      }
    },
    [isNarrow, detailOpen],
  );

  const sharePlace = useCallback(
    async (locationId: string) => {
      const params = new URLSearchParams();
      const orderedSelected = ALL_WORK_IDS.filter((id) => selectedWorkSet.has(id));
      if (orderedSelected.length === 0) params.set('works', 'none');
      else if (orderedSelected.length !== ALL_WORK_IDS.length) params.set('works', orderedSelected.join(','));
      params.set('place', locationId);
      const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
      const copied = await copyText(url);
      showToast(copied ? '地点链接已复制，去分享这段故事吧' : '复制失败，请从地址栏复制当前链接');
    },
    [selectedWorkSet, showToast],
  );

  const toggleWork = useCallback((workId: string) => {
    setSelectedWorkIds((previous) => {
      if (previous.includes(workId)) return previous.filter((id) => id !== workId);
      return ALL_WORK_IDS.filter((id) => id === workId || previous.includes(id));
    });
  }, []);

  const selectAllWorks = useCallback(() => setSelectedWorkIds(ALL_WORK_IDS), []);
  const clearAllWorks = useCallback(() => setSelectedWorkIds([]), []);
  const closeAbout = useCallback(() => setAboutOpen(false), []);

  const handleHome = () => {
    setSelectedWorkIds(ALL_WORK_IDS);
    setSelectedId(null);
    setDetailOpen(false);
    setFilterOpen(false);
    mapRef.current?.resetView();
  };

  const openAbout = () => {
    setFilterOpen(false);
    setAboutOpen(true);
  };

  const mapEmptyMessage =
    selectedWorkCount === 0 ? '请先在右上角选择想看的作品' : '当前作品下暂时没有故事地点';

  return (
    <div className={`app${showDetail ? ' has-detail' : ''}`}>
      <a className="skip-link" href="#map-panel">
        跳到地图
      </a>

      <header className="topbar">
        <div className="topbar__inner">
          <a
            className="brand"
            href="./"
            aria-label="巡礼帖，回到初始地图"
            onClick={(event) => {
              event.preventDefault();
              handleHome();
            }}
          >
            <span className="brand__seal" aria-hidden="true">
              巡
            </span>
            <span className="brand__text">
              <strong>巡礼帖</strong>
              <small>JUNREI ATLAS</small>
            </span>
          </a>

          <p className="topbar__tagline">
            <span aria-hidden="true" />
            把故事里的日本，走成自己的地图。
          </p>

          <div className="topbar__actions">
            <button type="button" className="about-trigger" onClick={openAbout}>
              <Info size={16} strokeWidth={1.9} aria-hidden="true" />
              <span>关于地图</span>
            </button>
            <WorkFilter
              catalog={catalog}
              selectedWorkIds={selectedWorkSet}
              onToggleWork={toggleWork}
              onSelectAll={selectAllWorks}
              onClearAll={clearAllWorks}
              open={filterOpen}
              onOpenChange={setFilterOpen}
            />
          </div>
        </div>
      </header>

      <main className="workspace" id="explorer">
        <section className="map-shell" id="map-panel" aria-label="全日本互动地图">
          <JapanMap
            ref={mapRef}
            places={places}
            selectedId={selectedId}
            onSelect={selectPlace}
            emptyMessage={mapEmptyMessage}
            focusOffsetX={showDetail && !isNarrow ? -DRAWER_WIDTH / 2 : 0}
          />
        </section>

        {showDetail && activePlace ? (
          <div
            className="detail-drawer"
            role="dialog"
            aria-modal={isNarrow ? true : undefined}
            aria-label={`${activePlace.location.name} 地点详情`}
          >
            <PlaceDetail
              key={activePlace.location.id}
              place={activePlace}
              onBack={closeDetail}
              onLocate={locateOnMap}
              onShare={sharePlace}
            />
          </div>
        ) : null}
      </main>

      <AboutDialog open={aboutOpen} catalog={catalog} onClose={closeAbout} />

      {toast ? (
        <div className="toast" role="status" aria-live="polite">
          <Check size={15} strokeWidth={2.4} aria-hidden="true" />
          {toast}
        </div>
      ) : null}
    </div>
  );
}
