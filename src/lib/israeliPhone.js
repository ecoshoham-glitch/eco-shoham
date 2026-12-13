// בדיקה ונרמול של מספרי טלפון ישראליים.
// מקבל: נייד 05X-XXXXXXX, 07X-XXXXXXX, קווי 0[2,3,4,8,9]-XXXXXXX,
// עם או בלי מקפים/רווחים/סוגריים, ועם קידומת +972 / 972 במקום ה-0.

function digitsOnly(raw) {
  return String(raw || '').replace(/[\s\-().]/g, '');
}

// מחזיר את המספר בפורמט מקומי (ספרות בלבד, מתחיל ב-0) או null אם לא תקין.
export function normalizeIsraeliPhone(raw) {
  let s = digitsOnly(raw);
  if (!s) return null;
  if (s.startsWith('+972')) s = '0' + s.slice(4);
  else if (s.startsWith('00972')) s = '0' + s.slice(5);
  else if (s.startsWith('972')) s = '0' + s.slice(3);
  // משתמשים כותבים לפעמים +972-050-..., כלומר 0 כפול
  if (s.startsWith('00')) s = s.slice(1);
  if (!/^\d+$/.test(s)) return null;

  if (/^05\d{8}$/.test(s)) return s;      // נייד
  if (/^07\d{8}$/.test(s)) return s;      // קידומות 07X
  if (/^0[23489]\d{7}$/.test(s)) return s; // קווי
  return null;
}

export function isValidIsraeliPhone(raw) {
  return normalizeIsraeliPhone(raw) !== null;
}

// 0501234567 -> 050-1234567, 031234567 -> 03-1234567
export function formatIsraeliPhone(raw) {
  const s = normalizeIsraeliPhone(raw);
  if (!s) return String(raw || '').trim();
  return s.length === 10 ? `${s.slice(0, 3)}-${s.slice(3)}` : `${s.slice(0, 2)}-${s.slice(2)}`;
}

export const ISRAELI_PHONE_ERROR =
  'מספר הטלפון לא תקין. יש להזין מספר טלפון ישראלי, למשל 050-1234567';
