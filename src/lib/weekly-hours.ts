export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export type WeeklyHour = {
  dayOfWeek: number; // 0=Sunday..6=Saturday
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm", "24:00" allowed
};

export const HH_MM = /^([01]\d|2[0-3]):([0-5]\d)$|^24:00$/;

export function timeToMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function isTimeInRange(hhmm: string, startTime: string, endTime: string) {
  const t = timeToMinutes(hhmm);
  return t >= timeToMinutes(startTime) && t <= timeToMinutes(endTime);
}

export function upcomingDatesForWeekdays(enabledDays: Set<number>, days = 60): string[] {
  const dates: string[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    if (enabledDays.has(d.getDay())) {
      dates.push(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`
      );
    }
  }
  return dates;
}

export function formatTimeLabel(hhmm: string) {
  if (hhmm === "24:00") return "12:00 AM";
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}
