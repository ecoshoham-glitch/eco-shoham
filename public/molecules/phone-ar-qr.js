// "הצג ב-AR בטלפון" — רק במחשב (platform-other, ראו .desktop-only ב-style.css).
// במחשב אין AR (canActivateAR=false ואין WebXR immersive-ar), ולכן במקום
// להסתיר את האפשרות לגמרי מציגים כפתור שפותח חלון עם קוד QR לכתובת של
// הרצף הנוכחי. סריקה בטלפון פותחת את אותו רצף במסך ה-AR הרגיל:
//   /molecules/?sequence=gly  או  /molecules/?sequence=gly-ala-ser
//   (app.js:initSequenceFromUrl — מחליף את הרצף השמור בטלפון, לא מוסיף לו)
// הקוד נוצר בדפדפן בלבד (vendor/qrcode-generator.js) — הכתובת לא נשלחת
// לשום שירות חיצוני.

function buildPhoneArUrl() {
  if (typeof sequence === 'undefined' || sequence.length === 0) return null;
  const base = new URL('./', window.location.href); // /molecules/ גם כשהדף נפתח כ-index.html
  base.search = '';
  base.hash = '';
  // תמיד ?sequence= (גם לחומצה בודדת), ולא ?aa=: ?aa= מוסיף לרצף שכבר
  // שמור בטלפון (כך עובדים קודי ה-QR המודפסים על המוצרים), ואילו
  // ?sequence= מחליף אותו — כך הטלפון פותח בדיוק את מה שמוצג במחשב.
  base.searchParams.set('sequence', sequence.join('-'));
  return base.toString();
}

function isLocalHost() {
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.localhost');
}

function openPhoneArDialog() {
  const dialog = document.getElementById('phone-ar-dialog');
  const qrBox = document.getElementById('phone-ar-qr');
  const urlEl = document.getElementById('phone-ar-url');
  const nameEl = document.getElementById('phone-ar-name');
  const localNote = document.getElementById('phone-ar-local-note');
  const customNote = document.getElementById('phone-ar-custom-note');
  const emptyNote = document.getElementById('phone-ar-empty-note');
  if (!dialog || !qrBox) return;

  const url = buildPhoneArUrl();
  qrBox.innerHTML = '';
  if (urlEl) urlEl.textContent = url || '';
  if (emptyNote) emptyNote.hidden = !!url;
  if (nameEl) {
    nameEl.textContent = url ? sequence.map((id) => (AMINO_ACIDS[id] && AMINO_ACIDS[id].three) || id).join('–') : '';
  }

  if (url) {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      qrBox.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true, alt: 'קוד QR לפתיחת הרצף ב-AR בטלפון' });
    } catch (err) {
      qrBox.textContent = 'לא הצלחנו ליצור קוד QR: ' + (err && err.message ? err.message : err);
    }
  }

  // לרצף חופשי (לא חומצה בודדת ולא רצף-דוגמה עם קובץ קבוע) אין קובץ
  // USDZ/GLB קבוע — באייפון אין לו Quick Look, ובאנדרואיד זמין "AR חי" בלבד.
  const key = typeof sequence !== 'undefined' ? sequence.join('-') : '';
  const isCustom = url && sequence.length > 1 && !(typeof AR_SEQUENCES !== 'undefined' && AR_SEQUENCES[key]);
  if (customNote) customNote.hidden = !isCustom;
  if (localNote) localNote.hidden = !(url && isLocalHost());

  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

function closePhoneArDialog() {
  const dialog = document.getElementById('phone-ar-dialog');
  if (!dialog) return;
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.phone-ar-open').forEach((btn) => {
    btn.addEventListener('click', openPhoneArDialog);
  });
  const closeBtn = document.getElementById('phone-ar-close');
  if (closeBtn) closeBtn.addEventListener('click', closePhoneArDialog);
  const dialog = document.getElementById('phone-ar-dialog');
  if (dialog) {
    // לחיצה על הרקע מחוץ לכרטיס סוגרת את החלון
    dialog.addEventListener('click', (ev) => {
      if (ev.target === dialog) closePhoneArDialog();
    });
  }
});
