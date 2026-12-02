const torontoFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Toronto',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  timeZoneName: 'short'
});

/**
 * Returns live Toronto wall-clock components, timezone abbreviation (EST/EDT),
 * and whether the Union Station boutique is currently open.
 */
export function getTorontoTime() {
  const now = new Date();
  const map = {};
  for (const part of torontoFmt.formatToParts(now)) {
    map[part.type] = part.value;
  }

  const weekday = map.weekday || 'Tue';
  const hours = Number(map.hour || 0) % 24;
  const minutes = Number(map.minute || 0);
  const seconds = Number(map.second || 0);
  const ms = now.getMilliseconds();
  const tzName = map.timeZoneName && map.timeZoneName.includes('EDT') ? 'EDT' : 'EST';

  const dec = hours + minutes / 60;
  const isWeekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday);
  // Mon–Fri 8am–7pm · Sat–Sun 11am–7pm
  const isOpen = isWeekday ? (dec >= 8 && dec < 19) : (dec >= 11 && dec < 19);

  return {
    weekday,
    hours,
    minutes,
    seconds,
    tzName,
    isOpen,
    totalSeconds: hours * 3600 + minutes * 60 + seconds + ms / 1000
  };
}
