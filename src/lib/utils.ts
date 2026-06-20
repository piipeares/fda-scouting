import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatSeason(season: number): string {
  const year = season.toString();
  return `${year.slice(0, 4)}/${year.slice(4)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function percentileRank<T>(
  values: T[],
  value: T,
  ascending = true
): number {
  const sorted = [...values].sort((a, b) =>
    ascending
      ? (a as number) - (b as number)
      : (b as number) - (a as number)
  );
  const count = sorted.length;
  if (count === 0) return 0;
  const rank = sorted.indexOf(value);
  return rank >= 0 ? (rank / count) * 100 : 0;
}
