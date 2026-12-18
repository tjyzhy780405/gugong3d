// Solar and lunar position for the page (our own implementation of the NOAA solar-calculator equations
// (Meeus, "Astronomical Algorithms", ch. 25 low-precision form) and a low-precision lunar position (Meeus ch. 47 main terms)).
// All angles in degrees unless named *Rad. Time is a JS Date (absolute instant); the observer is Beijing by default.
export const BEIJING = { lat: 39.916, lon: 116.397, tz: "Asia/Shanghai", utcOffsetH: 8 };
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const norm360 = (a) => ((a % 360) + 360) % 360;

export function julianDay(date) { return date.getTime() / 86400000 + 2440587.5; }

// returns { elevation, azimuth (from north, clockwise, degrees), declination, eqTimeMin, refracted elevation }
export function sunPosition(date, lat = BEIJING.lat, lon = BEIJING.lon) {
  const jd = julianDay(date), T = (jd - 2451545.0) / 36525;
  const L0 = norm360(280.46646 + T * (36000.76983 + T * 0.0003032));
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(M * D2R) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * D2R) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * D2R) * 0.000289;
  const trueLong = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  const lambda = trueLong - 0.00569 - 0.00478 * Math.sin(omega * D2R);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * D2R);
  const decl = Math.asin(Math.sin(eps * D2R) * Math.sin(lambda * D2R)) * R2D;
  const y = Math.tan((eps / 2) * D2R) ** 2;
  const eqTime = 4 * R2D * (y * Math.sin(2 * L0 * D2R) - 2 * e * Math.sin(M * D2R) + 4 * e * y * Math.sin(M * D2R) * Math.cos(2 * L0 * D2R)
    - 0.5 * y * y * Math.sin(4 * L0 * D2R) - 1.25 * e * e * Math.sin(2 * M * D2R));   // minutes
  // true solar time from UTC minutes of the day
  const utcMin = ((date.getTime() / 60000) % 1440 + 1440) % 1440;
  const tst = ((utcMin + eqTime + 4 * lon) % 1440 + 1440) % 1440;
  let ha = tst / 4 - 180; if (ha < -180) ha += 360;
  const cz = Math.sin(lat * D2R) * Math.sin(decl * D2R) + Math.cos(lat * D2R) * Math.cos(decl * D2R) * Math.cos(ha * D2R);
  const zen = Math.acos(Math.max(-1, Math.min(1, cz))) * R2D;
  const elev = 90 - zen;
  let az;
  const den = Math.cos(lat * D2R) * Math.sin(zen * D2R);
  if (Math.abs(den) > 1e-6) {
    let a = ((Math.sin(lat * D2R) * cz) - Math.sin(decl * D2R)) / den; a = Math.max(-1, Math.min(1, a));
    az = ha > 0 ? norm360(Math.acos(a) * R2D + 180) : norm360(540 - Math.acos(a) * R2D);
  } else az = lat > 0 ? 180 : 0;
  // atmospheric refraction (NOAA)
  let refr = 0;
  if (elev <= 85) {
    const te = Math.tan(elev * D2R);
    if (elev > 5) refr = 58.1 / te - 0.07 / te ** 3 + 0.000086 / te ** 5;
    else if (elev > -0.575) refr = 1735 + elev * (-518.2 + elev * (103.4 + elev * (-12.79 + elev * 0.711)));
    else refr = -20.774 / te;
    refr /= 3600;
  }
  return { elevation: elev + refr, geometricElevation: elev, azimuth: az, declination: decl, eqTimeMin: eqTime };
}

// moon: geocentric ecliptic → equatorial → horizontal (≈ 0.3° accuracy, enough for a sky dome) + illuminated fraction
export function moonPosition(date, lat = BEIJING.lat, lon = BEIJING.lon) {
  const d = julianDay(date) - 2451545.0;
  const Lm = norm360(218.316 + 13.176396 * d), Mm = norm360(134.963 + 13.064993 * d), F = norm360(93.272 + 13.22935 * d);
  const lamb = Lm + 6.289 * Math.sin(Mm * D2R), beta = 5.128 * Math.sin(F * D2R);
  const eps = 23.4397 * D2R;
  const ra = Math.atan2(Math.sin(lamb * D2R) * Math.cos(eps) - Math.tan(beta * D2R) * Math.sin(eps), Math.cos(lamb * D2R));
  const dec = Math.asin(Math.sin(beta * D2R) * Math.cos(eps) + Math.cos(beta * D2R) * Math.sin(eps) * Math.sin(lamb * D2R));
  const gmst = norm360(280.16 + 360.9856235 * d);
  const H = (gmst + lon) * D2R - ra, phi = lat * D2R;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const azS = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));   // from south, westward
  // phase: elongation from the sun
  const s = sunPosition(date, lat, lon);
  const Ms = norm360(357.5291 + 0.98560028 * d), Ls = norm360(280.459 + 0.98564736 * d + 1.915 * Math.sin(Ms * D2R));
  const elong = Math.acos(Math.cos((lamb - Ls) * D2R) * Math.cos(beta * D2R));
  return { elevation: alt * R2D, azimuth: norm360(azS * R2D + 180), illum: (1 - Math.cos(elong)) / 2, sunElevation: s.elevation };
}

// direction vector in the page frame (+X east, +Y up, −Z north) for an elevation/azimuth (azimuth from north, clockwise)
export function dirFromAngles(elevDeg, azDeg, out) {
  const e = elevDeg * D2R, a = azDeg * D2R;
  const x = Math.cos(e) * Math.sin(a), y = Math.sin(e), z = -Math.cos(e) * Math.cos(a);
  if (out) { out.set(x, y, z); return out; }
  return [x, y, z];
}

// Beijing wall-clock parts for an instant (UTC+8 all year: China has no DST)
export function beijingParts(date) {
  const t = new Date(date.getTime() + 8 * 3600000);
  return { y: t.getUTCFullYear(), mo: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes(), s: t.getUTCSeconds() };
}
// the instant for a Beijing wall-clock time on the Beijing date of `date` (minutes after midnight)
export function beijingAt(date, minutes) {
  const p = beijingParts(date);
  return new Date(Date.UTC(p.y, p.mo - 1, p.d, 0, 0, 0) - 8 * 3600000 + minutes * 60000);
}
export function seasonFromDate(date) {   // meteorological seasons in Beijing: 春 3–5, 夏 6–8, 秋 9–11, 冬 12–2
  const m = beijingParts(date).mo;
  return m >= 3 && m <= 5 ? "spring" : m >= 6 && m <= 8 ? "summer" : m >= 9 && m <= 11 ? "autumn" : "winter";
}
