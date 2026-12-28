// ==========================================================================
// Exact Jalali (Solar Hijri) <-> Gregorian Calendar Engine + Timezone Utils
// ==========================================================================

export const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

export const GREGORIAN_MONTHS_FA = [
  'ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن',
  'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'
];

export const WEEKDAYS_SAT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
export const WEEKDAYS_MON = ['د', 'س', 'چ', 'پ', 'ج', 'ش', 'ی'];
export const WEEKDAYS_FULL_SAT = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toFaDigits(input) {
  if (input === null || input === undefined) return '';
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

export function formatMoney(amount, currency = 'تومان') {
  const num = Number(amount) || 0;
  const formatted = Math.abs(num).toLocaleString('en-US');
  return `${num < 0 ? '−' : ''}${toFaDigits(formatted)} ${currency}`;
}

// Breaks algorithm (verified accurate for 1300-1500+ Jalali, including 1403/1404/1405/1406/1407/1408)
function div(a, b) { return ~~(a / b); }
function mod(a, b) { return a - ~~(a / b) * b; }

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210,
  1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178
];

function jalCal(jy) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm, jump, leap, n;

  for (let i = 1; i < bl; i++) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
    + div(153 * mod(gm + 9, 12) + 2, 5)
    + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy, jm, jd) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let jd, jm, k;

  k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    } else {
      k -= 186;
    }
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

export function toJalaali(gy, gm, gd) {
  return d2j(g2d(gy, gm, gd));
}

export function toGregorian(jy, jm, jd) {
  return d2g(j2d(jy, jm, jd));
}

export function isLeapJalaaliYear(jy) {
  return jalCal(jy).leap === 0;
}

export function jalaaliMonthLength(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaaliYear(jy) ? 30 : 29;
}

export function gregorianMonthLength(gy, gm) {
  return new Date(gy, gm, 0).getDate();
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function isoFromGregorian(gy, gm, gd) {
  return `${gy}-${pad2(gm)}-${pad2(gd)}`;
}

export function parseIso(iso) {
  const [gy, gm, gd] = iso.split('-').map(Number);
  return { gy, gm, gd };
}

export function getNowInTimezone(tz = 'Asia/Tehran') {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
    const gy = get('year');
    const gm = get('month');
    const gd = get('day');
    let hour = get('hour');
    if (hour === 24) hour = 0;
    const minute = get('minute');
    const second = get('second');
    const iso = isoFromGregorian(gy, gm, gd);
    const jal = toJalaali(gy, gm, gd);
    return { gy, gm, gd, hour, minute, second, iso, ...jal };
  } catch {
    const d = new Date();
    const gy = d.getFullYear(), gm = d.getMonth() + 1, gd = d.getDate();
    return {
      gy, gm, gd,
      hour: d.getHours(), minute: d.getMinutes(), second: d.getSeconds(),
      iso: isoFromGregorian(gy, gm, gd),
      ...toJalaali(gy, gm, gd),
    };
  }
}

export function weekdayIndexSat(iso) {
  const { gy, gm, gd } = parseIso(iso);
  const jsDay = new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay(); // 0=Sun..6=Sat
  return (jsDay + 1) % 7; // 0=Sat, 1=Sun, ..., 6=Fri
}

export function weekdayIndexMon(iso) {
  const { gy, gm, gd } = parseIso(iso);
  const jsDay = new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay();
  return (jsDay + 6) % 7; // 0=Mon..6=Sun
}

export function formatJalaliFull(iso) {
  const { gy, gm, gd } = parseIso(iso);
  const { jy, jm, jd } = toJalaali(gy, gm, gd);
  const wd = WEEKDAYS_FULL_SAT[weekdayIndexSat(iso)];
  return `${wd}، ${toFaDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${toFaDigits(jy)}`;
}

export function formatJalaliShort(iso) {
  const { gy, gm, gd } = parseIso(iso);
  const { jy, jm, jd } = toJalaali(gy, gm, gd);
  return `${toFaDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${toFaDigits(jy)}`;
}

export function formatGregorianFa(iso) {
  const { gy, gm, gd } = parseIso(iso);
  return `${toFaDigits(gd)} ${GREGORIAN_MONTHS_FA[gm - 1]} ${toFaDigits(gy)}`;
}

export function addDaysIso(iso, delta) {
  const { gy, gm, gd } = parseIso(iso);
  const d = new Date(Date.UTC(gy, gm - 1, gd + delta));
  return isoFromGregorian(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function getGreeting(hour, name) {
  if (hour >= 5 && hour < 12) return `صبح بخیر، ${name}`;
  if (hour >= 12 && hour < 17) return `ظهر بخیر، ${name}`;
  if (hour >= 17 && hour < 21) return `عصر بخیر، ${name}`;
  return `شب بخیر، ${name}`;
}

export function getTimeOfDayKey(hour) {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'noon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

export function eventOccursOnDate(ev, targetIso) {
  if (!ev || !ev.date) return false;
  if (ev.date === targetIso) return true;
  if (!ev.recurrence || ev.recurrence === 'none') return false;
  if (targetIso < ev.date) return false;
  if (ev.recurrence === 'daily') return true;
  if (ev.recurrence === 'weekly') {
    return weekdayIndexSat(ev.date) === weekdayIndexSat(targetIso);
  }
  if (ev.recurrence === 'monthly') {
    const a = toJalaali(...Object.values(parseIso(ev.date)));
    const b = toJalaali(...Object.values(parseIso(targetIso)));
    return a.jd === b.jd;
  }
  if (ev.recurrence === 'yearly') {
    const a = toJalaali(...Object.values(parseIso(ev.date)));
    const b = toJalaali(...Object.values(parseIso(targetIso)));
    return a.jm === b.jm && a.jd === b.jd;
  }
  return false;
}
