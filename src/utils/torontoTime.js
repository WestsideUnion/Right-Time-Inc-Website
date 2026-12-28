const TORONTO_LAT = 43.6532;
const TORONTO_LON = -79.3832;
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

const torontoFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Toronto',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  timeZoneName: 'short'
});

/**
 * Computes Toronto sunrise and sunset UTC epoch timestamps (ms) for a given
 * Toronto calendar date using the NOAA solar position equations.
 */
export function getTorontoSunTimes(year, month, day) {
  const jd = Date.UTC(year, month - 1, day, 12, 0, 0) / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = (((280.460 + 0.9856474 * n) % 360) + 360) % 360;
  const LRad = L * RAD;
  const g = ((((357.528 + 0.9856003 * n) % 360) + 360) % 360) * RAD;
  const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;

  const sinDec = Math.sin(eps) * Math.sin(lam);
  const dec = Math.asin(sinDec);
  const cosDec = Math.cos(dec);

  const y = Math.tan(eps / 2) ** 2;
  const e = 0.016708634;
  const eqTime = 4 * DEG * (
    y * Math.sin(2 * LRad)
    - 2 * e * Math.sin(g)
    + 4 * e * y * Math.sin(g) * Math.cos(2 * LRad)
    - 0.5 * y * y * Math.sin(4 * LRad)
    - 1.25 * e * e * Math.sin(2 * g)
  );

  const latRad = TORONTO_LAT * RAD;
  const cosHA = Math.max(-1, Math.min(1,
    Math.cos(90.833 * RAD) / (Math.cos(latRad) * cosDec) - Math.tan(latRad) * Math.tan(dec)
  ));
  const haDeg = Math.acos(cosHA) * DEG;

  const sunriseUtcMin = 720 - 4 * (TORONTO_LON + haDeg) - eqTime;
  const sunsetUtcMin = 720 - 4 * (TORONTO_LON - haDeg) - eqTime;

  const dayStartUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
  return {
    sunriseMs: dayStartUtc + sunriseUtcMin * 60000,
    sunsetMs: dayStartUtc + sunsetUtcMin * 60000
  };
}

/**
 * Returns live Toronto wall-clock components, timezone abbreviation (EST/EDT),
 * boutique open/closed status, and astronomical sunrise/sunset night status.
 */
export function getTorontoTime() {
  const now = new Date();
  const map = {};
  for (const part of torontoFmt.formatToParts(now)) {
    map[part.type] = part.value;
  }

  const year = Number(map.year || now.getUTCFullYear());
  const month = Number(map.month || now.getUTCMonth() + 1);
  const day = Number(map.day || now.getUTCDate());
  const weekday = map.weekday || 'Tue';
  const hours = Number(map.hour || 0) % 24;
  const minutes = Number(map.minute || 0);
  const seconds = Number(map.second || 0);
  const ms = now.getMilliseconds();
  const tzName = map.timeZoneName && map.timeZoneName.includes('EDT') ? 'EDT' : 'EST';

  const dec = hours + minutes / 60;
  const isWeekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday);
  // Mon–Fri 10am–7pm · Sat–Sun 12pm–5pm
  const isOpen = isWeekday ? (dec >= 10 && dec < 19) : (dec >= 12 && dec < 17);

  const nowMs = now.getTime();
  const { sunriseMs, sunsetMs } = getTorontoSunTimes(year, month, day);
  const isNight = nowMs < sunriseMs || nowMs >= sunsetMs;

  return {
    weekday,
    hours,
    minutes,
    seconds,
    tzName,
    isOpen,
    isNight,
    sunriseMs,
    sunsetMs,
    totalSeconds: hours * 3600 + minutes * 60 + seconds + ms / 1000
  };
}
