import type { Location, PlaceCategory } from '../data/types';

export function formatCoordinates(location: Pick<Location, 'lat' | 'lng'>): string {
  const lat = `${Math.abs(location.lat).toFixed(4)}° ${location.lat >= 0 ? 'N' : 'S'}`;
  const lng = `${Math.abs(location.lng).toFixed(4)}° ${location.lng >= 0 ? 'E' : 'W'}`;
  return `${lat} · ${lng}`;
}

/** 外部地图只对现实中存在的地点开放；纯虚构地点不给出可能误导的导航链接。 */
export function getExternalMap(location: Location): { url: string; label: string } | null {
  if (location.category === 'fiction') return null;
  const query = location.mapsQuery ?? `${location.lat},${location.lng}`;
  const label =
    location.category === 'prototype'
      ? 'Google 地图 · 查看周边'
      : location.category === 'gone'
        ? 'Google 地图 · 查看原址'
        : 'Google 地图';
  return {
    url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
    label,
  };
}

export function categoryLabel(category: PlaceCategory): string {
  switch (category) {
    case 'real':
      return '实景可访';
    case 'prototype':
      return '原型联想';
    case 'fiction':
      return '虚构设定';
    case 'gone':
      return '已不复在';
  }
}

export function workIndexLabel(index: number): string {
  return String(index + 1).padStart(2, '0');
}
