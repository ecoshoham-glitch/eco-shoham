// ===========================================================
// Google Apps Script — טופס ההרשמה + פניות בוט (ECOShoham)
// ===========================================================
// מבוסס על הקוד שרץ בפועל (גיבוי: apps-script/live-backup.gs), עם התיקונים:
// - הטופס נכתב ללשונית Sheet1 לפי שם (לא "הלשונית הפעילה"), עם LockService
// - עמודות לפי כותרת: שדה חדש בטופס מקבל עמודה חדשה ולא מזיז נתונים
// - המייל נשלח גם אם הכתיבה לגיליון נכשלה (ואז מציין זאת)
// - ווטסאפ דרך CallMeBot, טלפון ומפתח מתוך Script Properties (מדולג אם חסרים)
// - התשובה לאתר אומרת אם הפנייה באמת נשמרה, כדי שהאתר יציג "נשלח" רק אז
// נשמר מהקוד החי: פניות בוט ללשונית "פניות בוט", המיילים ל-ecoshoham@gmail.com
// באותו נוסח, mailStatus ב-doGet, ו-authMail.
//
// התקנה:
// 1. בגיליון: Extensions > Apps Script. החליפו את כל הקוד בקוד הזה ושמרו.
// 2. Project Settings (גלגל שיניים) > Script Properties > Add script property:
//      CALLMEBOT_PHONE   = 972503366993   (בלי + ובלי 0 בהתחלה)
//      CALLMEBOT_APIKEY  = <המפתח שקיבלתם מ-CallMeBot>
//    אם אחד מהם חסר — הווטסאפ פשוט מדולג, השאר עובד.
// 3. בחרו בפונקציה testWhatsApp בתפריט למעלה ולחצו Run פעם אחת כדי לאשר
//    את ההרשאה החדשה (שליחת בקשות חיצוניות). היא שולחת הודעת בדיקה.
// 4. Deploy > Manage deployments > ✏️ על הפריסה הקיימת > Version: New version > Deploy.
//    לא "New deployment" — כך כתובת ה-URL שהאתר משתמש בה לא משתנה.
// ===========================================================

var NOTIFY_EMAIL = 'ecoshoham@gmail.com';
var FORM_SHEET_NAME = 'Sheet1';          // הלשונית הקיימת של טופס ההרשמה
var CHATBOT_SHEET_NAME = 'פניות בוט';
var FORM_DATE_HEADER = 'תאריך הגשה';

var CHATBOT_HEADERS = [
  'שם פרטי', 'שם משפחה', 'טלפון מורה', 'בית ספר', 'עיר',
  'סמל מוסד', 'מייל', 'סוג ערכה', 'גודל ערכה', 'עיתוי',
  'סדנה', 'אמצעי קשר', 'תאריך'
];

// שדות הבוט בסדר העמודות שלמעלה, עם תווית לווטסאפ
var CHATBOT_FIELDS = [
  { id: 'firstName', label: 'שם פרטי' },
  { id: 'lastName', label: 'שם משפחה' },
  { id: 'teacherPhone', label: 'טלפון מורה' },
  { id: 'school', label: 'בית ספר' },
  { id: 'schoolCity', label: 'עיר' },
  { id: 'institutionCode', label: 'סמל מוסד' },
  { id: 'schoolEmail', label: 'מייל' },
  { id: 'kitType', label: 'סוג ערכה' },
  { id: 'kitSize', label: 'גודל ערכה' },
  { id: 'timing', label: 'עיתוי' },
  { id: 'workshop', label: 'סדנה' },
  { id: 'contactMethod', label: 'אמצעי קשר' }
];

// ---------- entry points ----------

function doPost(e) {
  var result = { success: false, sheet: false, email: false, whatsapp: 'skipped' };
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    result.error = 'bad request: ' + err;
    return jsonOut(result);
  }

  var isChatbot = data.type === 'chatbot';
  var values = data.values || {};
  var fields = isChatbot ? CHATBOT_FIELDS : normalizeFields(data.fields, values);
  var sheetError = '';

  // 1. כתיבה לגיליון
  try {
    if (isChatbot) {
      appendChatbotRow(values);
    } else {
      appendFormRow(fields, values);
    }
    result.sheet = true;
  } catch (err) {
    sheetError = String(err);
    result.sheetError = sheetError;
    Logger.log('Sheet write failed: ' + err);
  }

  // 2. מייל ל-NOTIFY_EMAIL — נשלח גם אם הכתיבה לגיליון נכשלה
  try {
    if (isChatbot) {
      sendEmailNotification(values, sheetError);
    } else {
      sendFormEmail(fields, values, sheetError);
    }
    result.email = true;
    setMailStatus('mailapp ok ' + new Date().toISOString());
  } catch (err) {
    result.emailError = String(err);
    setMailStatus('all failed ' + err + ' | ' + getMailStatus());
    Logger.log('Email notification failed: ' + err);
  }

  // 3. ווטסאפ (CallMeBot) — רק אם הוגדרו טלפון ומפתח
  try {
    result.whatsapp = sendWhatsApp(isChatbot, fields, values, sheetError);
  } catch (err) {
    result.whatsapp = 'failed';
    Logger.log('WhatsApp failed: ' + err);
  }

  // הצלחה = הפנייה נשמרה בגיליון או הגיעה במייל. אחרת האתר מציג שגיאה עם טלפון.
  result.success = result.sheet || result.email;
  if (!result.success) result.error = 'sheet and email both failed';
  return jsonOut(result);
}

function doGet(e) {
  return jsonOut({ status: 'ok', mail: getMailStatus() });
}

// הרצה ידנית מהעורך: מאשרת הרשאת מייל (מהקוד החי)
function authMail() {
  MailApp.sendEmail(NOTIFY_EMAIL, 'בדיקת הרשאת מייל - ECOShoham', 'בדיקה אחת להרשאת שליחת מייל. אפשר למחוק.');
}

// הרצה ידנית מהעורך: מאשרת הרשאת UrlFetch ושולחת ווטסאפ בדיקה
function testWhatsApp() {
  var r = sendWhatsApp(false, [{ id: 'msg', label: 'בדיקה' }], { msg: 'הודעת בדיקה מ-Apps Script' }, '');
  Logger.log('whatsapp: ' + r);
}

// ---------- sheet ----------

function getOrCreateSheet(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function withLock(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000); // זורק שגיאה אם לא התפנה תוך 20 שניות
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

// טופס ההרשמה ל-Sheet1. אם הלשונית ריקה — כותרות כמו בקוד החי (תוויות + "תאריך הגשה").
// אם כבר יש כותרות — כל ערך נכתב לעמודה עם התווית שלו; תווית חדשה מקבלת עמודה בסוף.
function appendFormRow(fields, values) {
  withLock(function () {
    var sheet = getOrCreateSheet(FORM_SHEET_NAME);
    var lastCol = sheet.getLastColumn();
    var headers = (sheet.getLastRow() > 0 && lastCol > 0)
      ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); })
      : [];

    var wanted = fields.map(function (f) { return f.label; }).concat([FORM_DATE_HEADER]);
    var added = false;
    wanted.forEach(function (h) {
      if (headers.indexOf(h) === -1) { headers.push(h); added = true; }
    });
    if (added) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }

    var row = headers.map(function () { return ''; });
    fields.forEach(function (f) {
      row[headers.indexOf(f.label)] = safeCell(values[f.id]);
    });
    row[headers.indexOf(FORM_DATE_HEADER)] = new Date().toLocaleString('he-IL');
    sheet.appendRow(row);
  });
}

// פניות בוט: בדיוק כמו בקוד החי, עם נעילה
function appendChatbotRow(v) {
  withLock(function () {
    var sheet = getOrCreateSheet(CHATBOT_SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(CHATBOT_HEADERS);
      sheet.getRange(1, 1, 1, CHATBOT_HEADERS.length).setFontWeight('bold');
    }
    var row = CHATBOT_FIELDS.map(function (f) { return safeCell(v[f.id]); });
    row.push(new Date().toLocaleString('he-IL'));
    sheet.appendRow(row);
  });
}

// ---------- email (אותו נוסח כמו בקוד החי; זורק שגיאה כדי ש-doPost ידע אם נשלח) ----------

function sheetWarning(sheetError) {
  return sheetError
    ? ['', '⚠️ הפרטים לא נכתבו לגיליון (' + sheetError + '). הם נמצאים רק במייל הזה.']
    : [];
}

function replyToOptions(email) {
  var s = clean(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? { replyTo: s } : {};
}

// מייל על פנייה מהבוט
function sendEmailNotification(v, sheetError) {
  var fullName = (clean(v.firstName) + ' ' + clean(v.lastName)).trim() || 'לא צוין';
  var subject = '📋 פנייה חדשה מהבוט - ' + fullName;
  var body = [
    'פנייה חדשה מהבוט באתר ECOShoham:',
    '',
    'שם: ' + fullName,
    'טלפון: ' + (v.teacherPhone || 'לא צוין'),
    'בית ספר: ' + (v.school || 'לא צוין') + (v.schoolCity ? ', ' + v.schoolCity : ''),
    v.institutionCode ? 'סמל מוסד: ' + v.institutionCode : '',
    v.schoolEmail ? 'מייל: ' + v.schoolEmail : '',
    'ערכה: ' + (v.kitType || 'לא צוין') + (v.kitSize ? ' | ' + v.kitSize : ''),
    'עיתוי: ' + (v.timing || 'לא צוין'),
    v.workshop ? 'סדנה: ' + v.workshop : '',
    'אמצעי קשר: ' + (v.contactMethod || 'לא צוין'),
    '',
    'תאריך: ' + new Date().toLocaleString('he-IL'),
  ].filter(function (line) { return line !== ''; }).concat(sheetWarning(sheetError)).join('\n');

  MailApp.sendEmail(NOTIFY_EMAIL, subject, body, replyToOptions(v.schoolEmail));
}

// מייל על הרשמה מהטופס — כל שדות הטופס
function sendFormEmail(fields, values, sheetError) {
  var lines = ['רישום חדש מהטופס באתר ECOShoham:', ''];
  fields.forEach(function (f) {
    var val = (values && values[f.id]) ? values[f.id] : '';
    lines.push(f.label + ': ' + (val || 'לא צוין'));
  });
  lines.push('', 'תאריך: ' + new Date().toLocaleString('he-IL'));
  lines = lines.concat(sheetWarning(sheetError));
  var nm = ((values && values.firstName) || '') + ' ' + ((values && values.lastName) || '');
  var subj = '📋 רישום חדש מהאתר - ' + (nm.trim() || 'לא צוין');
  MailApp.sendEmail(NOTIFY_EMAIL, subj, lines.join('\n'), replyToOptions(values && values.contactEmail));
}

function getMailStatus() {
  return PropertiesService.getScriptProperties().getProperty('mailStatus');
}

function setMailStatus(s) {
  try { PropertiesService.getScriptProperties().setProperty('mailStatus', s); } catch (err) { Logger.log(err); }
}

// ---------- WhatsApp (CallMeBot) ----------

// מחזיר 'sent' / 'skipped' / 'failed: <code>'
function sendWhatsApp(isChatbot, fields, values, sheetError) {
  var props = PropertiesService.getScriptProperties();
  var phone = (props.getProperty('CALLMEBOT_PHONE') || '').replace(/[^\d]/g, '');
  var apiKey = (props.getProperty('CALLMEBOT_APIKEY') || '').trim();
  if (!phone || !apiKey) return 'skipped';

  var lines = [isChatbot ? '📋 פנייה חדשה מהבוט!' : '📋 רישום חדש מהאתר!'];
  fields.forEach(function (f) {
    var val = clean(values[f.id]);
    if (val && val !== '—') lines.push(f.label + ': ' + val);
  });
  if (sheetError) lines.push('⚠️ לא נכתב לגיליון — ראו מייל');

  var url = 'https://api.callmebot.com/whatsapp.php' +
    '?phone=' + encodeURIComponent(phone) +
    '&text=' + encodeURIComponent(lines.join('\n')) +
    '&apikey=' + encodeURIComponent(apiKey);
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  var code = res.getResponseCode();
  return code >= 200 && code < 300 ? 'sent' : 'failed: ' + code;
}

// ---------- helpers ----------

// שומר רק שדות עם id ותווית; אם האתר לא שלח רשימת שדות — לוקח את המפתחות עצמם
function normalizeFields(fields, values) {
  if (Object.prototype.toString.call(fields) === '[object Array]' && fields.length) {
    return fields
      .filter(function (f) { return f && f.id; })
      .map(function (f) { return { id: String(f.id), label: String(f.label || f.id).trim() }; });
  }
  return Object.keys(values).map(function (k) { return { id: k, label: k }; });
}

function clean(val) {
  return val === undefined || val === null ? '' : String(val).trim();
}

// מונע מערך שמתחיל ב- = + - @ להתפרש כנוסחה בגיליון
function safeCell(val) {
  var s = clean(val);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
