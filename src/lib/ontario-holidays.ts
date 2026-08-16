function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

// Meeus/Jones/Butcher Gregorian algorithm.
function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function nthWeekdayOfMonth(year: number, month: number, weekday: number, n: number): Date {
  const first = new Date(year, month, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  return new Date(year, month, 1 + offset + (n - 1) * 7);
}

function mondayOnOrBefore(year: number, month: number, day: number): Date {
  const d = new Date(year, month, day);
  const offset = (d.getDay() + 6) % 7; // days since most recent Monday
  d.setDate(d.getDate() - offset);
  return d;
}

/** Ontario statutory holidays for a given year, mapped to their name (actual date, no weekend-observance shifting). */
export function ontarioHolidayNamesForYear(year: number): Map<string, string> {
  const easter = easterSunday(year);
  const goodFriday = new Date(easter);
  goodFriday.setDate(easter.getDate() - 2);

  const holidays: [Date, string][] = [
    [new Date(year, 0, 1), "New Year's Day"],
    [nthWeekdayOfMonth(year, 1, 1, 3), "Family Day"],
    [goodFriday, "Good Friday"],
    [mondayOnOrBefore(year, 4, 24), "Victoria Day"],
    [new Date(year, 6, 1), "Canada Day"],
    [nthWeekdayOfMonth(year, 8, 1, 1), "Labour Day"],
    [nthWeekdayOfMonth(year, 9, 1, 2), "Thanksgiving"],
    [new Date(year, 11, 25), "Christmas Day"],
    [new Date(year, 11, 26), "Boxing Day"],
  ];

  return new Map(holidays.map(([date, name]) => [toISO(date), name]));
}
