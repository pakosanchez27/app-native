import {
  getTianguisByDay,
  getTodayTianguisDay,
  TianguisRoute,
  weekDays,
} from '@/services/explora-neza-tianguis-map';

export type TianguisEntry = {
  id: string;
  day: string;
  location: string;
  schedule: string;
  route: TianguisRoute;
};

function toTianguisEntry(route: TianguisRoute): TianguisEntry {
  return {
    id: route.id,
    day: route.normalizedDay,
    location: route.address,
    schedule: route.schedule,
    route,
  };
}

export function getTodayTianguis() {
  return getTianguisByDay(getTodayTianguisDay()).map(toTianguisEntry);
}

export function getReadableTodayLabel() {
  const today = getTodayTianguisDay();
  return weekDays.find((day) => day.key === today)?.label || today;
}
