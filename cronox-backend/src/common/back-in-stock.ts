// Calendar dates, independent of the host timezone. A month ends on the same
// day of the next month, clamped to its last day, at midnight Europe/Madrid.
export const madridDay = (now = new Date()): string =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

export function nextMonthDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  const end = new Date(Date.UTC(year, month + 1, 0));
  end.setUTCDate(Math.min(date, end.getUTCDate()));
  return end.toISOString().slice(0, 10);
}

export function madridMidnight(day: string): string {
  const utc = Date.parse(day + 'T00:00:00.000Z');
  // Madrid midnight is unambiguous, including on DST transition days.
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(utc)),
  );
  return new Date(utc - hour * 3600000).toISOString();
}

export function backInStockWindow(day: string) {
  return {
    startsAt: madridMidnight(day),
    expiresAt: madridMidnight(nextMonthDay(day)),
  };
}
