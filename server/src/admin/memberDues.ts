export const MEMBER_SESSION_RATE = 250_000;

export function getWeeklySessionCount(scheduleDays: string[]): number {
  return scheduleDays.length;
}

export function getCurrentJakartaPeriod(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  return `${year}-${month}-01`;
}

export function calculateMemberMonthlyDues(scheduleDays: string[]): number {
  const sessionsPerMonth = scheduleDays.length * 4;
  return sessionsPerMonth * MEMBER_SESSION_RATE;
}
