/// <reference lib="esnext.temporal" preserve="true" />

import { zdtToDate } from '@rrulenet/core/time';

export function datetime(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  return date;
}

export function cloneDate(date: Date): Date {
  return new Date(date.getTime());
}

export function isValidDate(date: Date): boolean {
  return date instanceof Date && !Number.isNaN(date.getTime());
}

export function collectAllDates(source: {
  all(): Temporal.ZonedDateTime[];
  allEpochNanoseconds?(): readonly bigint[] | undefined;
}): Date[] {
  const stamps = source.allEpochNanoseconds?.();
  if (!stamps) return source.all().map(zdtToDate);
  return stamps.map(stamp => {
    // Temporal floors negative fractional milliseconds. BigInt division truncates toward zero.
    const milliseconds = stamp < 0n ? (stamp + 1n) / 1_000_000n - 1n : stamp / 1_000_000n;
    return new Date(Number(milliseconds));
  });
}

export function collectDateOccurrences(
  values: Iterable<Temporal.ZonedDateTime>,
  callback: (value: Date, index: number) => boolean,
): Date[] {
  const accepted: Date[] = [];
  for (const value of values) {
    const date = zdtToDate(value);
    if (!callback(date, accepted.length)) break;
    accepted.push(date);
  }
  return accepted;
}
