// ===========================================================
// Google Apps Script — ECOShoham
// ===========================================================
// פריסה:
// 1. פתח הגיליון → Extensions → Apps Script
// 2. מחק הכל → הדבק → Ctrl+S
// 3. Deploy → Manage deployments → Edit (עיפרון) → Version: New version → Deploy
//    ה-URL נשאר זהה
//
// הגדרת ADMIN_KEY (פעם אחת):
// 4. Project Settings (גלגל שיניים) → Script Properties → Add property
//    Property: ADMIN_KEY   Value: <מחרוזת סודית ארוכה לבחירתך>
// ===========================================================

var NOTIFY_EMAIL = 'ecoshoham@gmail.com';
var ADMIN_URL    = 'https://ecoshoham.co.il/admin';

var TESTIMONIAL_HEADERS = [
  'ID', 'שם', 'תפקיד', 'בית ספר', 'טקסט', 'דירוג', 'סטטוס', 'תאריך', 'נושא'
];

var CHATBOT_HEADERS = [
  'שם פרטי', 'שם משפחה', 'טלפון מורה', 'בית ספר', 'עיר',
  'סמל מוסד', 'מייל', 'סוג ערכה', 'גודל ערכה', 'עיתוי',
  'סדנה', 'אמצעי קשר', 'תאריך'
];

// ─── Security ──────────────────────────────────────────────

function validateKey(key) {
  var expected = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  return expected && String(key || '') === expected;
}

function unauthorized() {
  return ContentService
    .createTextOutput(JSON.stringify({ success: false, error: 'unauthorized' }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ─── Helpers ───────────────────────────────────────────────

function getOrCreateSheet(name) {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  return sheet;
}

function jsonOut(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function ok(extra) {
  return jsonOut(Object.assign({ success: true }, extra || {}));
}

function fail(msg) {
  return jsonOut({ success: false, error: msg });
}

// ─── Testimonials ───────────────────────────────────────────

function saveTestimonial(v) {
  var sheet = getOrCreateSheet('המלצות');
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(TESTIMONIAL_HEADERS);
    sheet.getRange(1, 1, 1, TESTIMONIAL_HEADERS.length).setFontWeight('bold');
  }
  var id = Date.now().toString();
  sheet.appendRow([
    id,
    v.author_name || '',
    v.role        || '',
    v.school      || '',
    v.text        || '',
    Number(v.rating) || 5,
    'ממתין',
    new Date().toLocaleString('he-IL'),
    v.topic       || ''
  ]);
  return id;
}

function updateTestimonialStatus(id, status) {
  var sheet = getOrCreateSheet('המלצות');
  var data  = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.getRange(i + 1, 7).setValue(status);
      return true;
    }
  }
  return false;
}

// 'קבוע באתר' מסונן תמיד
function getTestimonialsByStatus(status) {
  var sheet = getOrCreateSheet('המלצות');
  if (sheet.getLastRow() <= 1) return [];
  var data   = sheet.getDataRange().getValues();
  var result = [];
  for (var i = 1; i < data.length; i++) {
    var rowStatus = String(data[i][6] || '');
    if (rowStatus === 'קבוע באתר') continue;
    if (status && rowStatus !== status) continue;
    result.push({
      id:           String(data[i][0] || ''),
      author_name:  String(data[i][1] || ''),
      role:         String(data[i][2] || ''),
      school:       String(data[i][3] || ''),
      text:         String(data[i][4] || ''),
      rating:       Number(data[i][5]) || 5,
      status:       rowStatus,
      created_date: String(data[i][7] || ''),
      topic:        String(data[i][8] || '')
    });
  }
  return result;
}

// ─── Registrations ──────────────────────────────────────────

// קורא את כל הרישומים מ"שמות מתעניינים", חדש ראשון
function getRegistrations() {
  var sheet = getOrCreateSheet('שמות מתעניינים');
  var last  = sheet.getLastRow();
  if (last <= 1) return [];

  var allData = sheet.getDataRange().getValues();
  var headers = allData[0].map(function(h) { return String(h || ''); });

  var result = [];
  for (var i = allData.length - 1; i >= 1; i--) {
    var row = {};
    for (var j = 0; j < headers.length; j++) {
      if (headers[j]) row[headers[j]] = String(allData[i][j] !== undefined ? allData[i][j] : '');
    }
    row['_rowIndex'] = i + 1;
    row['_status']   = row['סטטוס'] || '';
    result.push(row);
  }
  return result;
}

// מעדכן עמודות לפי שם כותרת — יוצר עמודה חדשה אם לא קיימת
function updateRegistrationColumns(rowIndex, columns) {
  var sheet   = getOrCreateSheet('שמות מתעניינים');
  var lastCol = sheet.getLastColumn();
  var headers = lastCol > 0
    ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) { return String(h || ''); })
    : [];

  var colNames = Object.keys(columns);
  for (var ci = 0; ci < colNames.length; ci++) {
    var colName = colNames[ci];
    var idx     = -1;
    for (var j = 0; j < headers.length; j++) {
      if (headers[j] === colName) { idx = j; break; }
    }
    if (idx === -1) {
      idx = headers.length;
      headers.push(colName);
      sheet.getRange(1, idx + 1).setValue(colName);
      sheet.getRange(1, idx + 1).setFontWeight('bold');
    }
    sheet.getRange(Number(rowIndex), idx + 1).setValue(String(columns[colName] !== undefined ? columns[colName] : ''));
  }
}

// ─── Email notifications ────────────────────────────────────

function sendTestimonialEmail(v) {
  try {
    var name = v.author_name || 'לא צוין';
    MailApp.sendEmail(
      NOTIFY_EMAIL,
      '✍️ המלצה חדשה ממתינה לאישור – ' + name,
      [
        'התקבלה המלצה חדשה באתר ECOShoham:', '',
        'שם: '      + name,
        'תפקיד: '   + (v.role   || 'לא צוין'),
        'בית ספר: ' + (v.school || 'לא צוין'),
        'נושא: '    + (v.topic  || 'לא צוין'),
        'דירוג: '   + (Number(v.rating) || 5) + '/5',
        '',
        'ההמלצה:',
        v.text || '',
        '',
        'לאישור / דחייה: ' + ADMIN_URL,
        'תאריך: ' + new Date().toLocaleString('he-IL'),
      ].join('\n')
    );
  } catch (err) {
    Logger.log('Testimonial email failed: ' + err);
  }
}

function sendEmailNotification(v) {
  try {
    var fullName = ((v.firstName || '') + ' ' + (v.lastName || '')).trim() || 'לא צוין';
    MailApp.sendEmail(
      NOTIFY_EMAIL,
      '📋 פנייה חדשה מהבוט - ' + fullName,
      [
        'פנייה חדשה מהבוט באתר ECOShoham:', '',
        'שם: '        + fullName,
        'טלפון: '     + (v.teacherPhone  || 'לא צוין'),
        'בית ספר: '   + (v.school        || 'לא צוין') + (v.schoolCity ? ', ' + v.schoolCity : ''),
        v.institutionCode ? 'סמל מוסד: ' + v.institutionCode : '',
        v.schoolEmail     ? 'מייל: '      + v.schoolEmail      : '',
        'ערכה: '      + (v.kitType       || 'לא צוין') + (v.kitSize ? ' | ' + v.kitSize : ''),
        'עיתוי: '     + (v.timing        || 'לא צוין'),
        v.workshop    ? 'סדנה: '         + v.workshop         : '',
        'אמצעי קשר: ' + (v.contactMethod || 'לא צוין'),
        '', 'תאריך: ' + new Date().toLocaleString('he-IL'),
      ].filter(function(l) { return l !== ''; }).join('\n')
    );
  } catch (err) {
    Logger.log('Chatbot email failed: ' + err);
  }
}

function sendFormEmail(fields, values) {
  try {
    var lines = ['רישום חדש מהטופס באתר ECOShoham:', ''];
    fields.forEach(function(f) {
      lines.push(f.label + ': ' + ((values && values[f.id]) || 'לא צוין'));
    });
    lines.push('', 'תאריך: ' + new Date().toLocaleString('he-IL'));
    var name = ((values && values.firstName) || '') + ' ' + ((values && values.lastName) || '');
    MailApp.sendEmail(
      NOTIFY_EMAIL,
      '📋 רישום חדש מהאתר - ' + (name.trim() || 'לא צוין'),
      lines.join('\n')
    );
  } catch (err) {
    Logger.log('Form email failed: ' + err);
  }
}

// ─── doPost ────────────────────────────────────────────────

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    // ציבורי — המלצה חדשה
    if (data.type === 'testimonial') {
      saveTestimonial(data.values || {});
      sendTestimonialEmail(data.values || {});
      return ok();
    }

    // מוגן — עדכון סטטוס המלצה
    if (data.type === 'update_testimonial') {
      if (!validateKey(data.key)) return unauthorized();
      return ok({ updated: updateTestimonialStatus(data.id, data.status) });
    }

    // מוגן — עדכון עמודות ברישום (סטטוס / הערות / תאריכים)
    // data.columns = { 'שם עמודה': 'ערך', ... }
    if (data.type === 'update_registration') {
      if (!validateKey(data.key)) return unauthorized();
      if (!data.rowIndex || !data.columns) return fail('missing rowIndex or columns');
      updateRegistrationColumns(data.rowIndex, data.columns);
      return ok();
    }

    // ציבורי — בוט → "פניות בוט"
    if (data.type === 'chatbot') {
      var chatSheet = getOrCreateSheet('פניות בוט');
      if (chatSheet.getLastRow() === 0) {
        chatSheet.appendRow(CHATBOT_HEADERS);
        chatSheet.getRange(1, 1, 1, CHATBOT_HEADERS.length).setFontWeight('bold');
      }
      var v = data.values;
      chatSheet.appendRow([
        v.firstName || '', v.lastName || '', v.teacherPhone || '',
        v.school || '', v.schoolCity || '', v.institutionCode || '',
        v.schoolEmail || '', v.kitType || '', v.kitSize || '',
        v.timing || '', v.workshop || '', v.contactMethod || '',
        new Date().toLocaleString('he-IL')
      ]);
      sendEmailNotification(v);
      return ok();
    }

    // ציבורי — טופס רגיל → "שמות מתעניינים"
    var regSheet = getOrCreateSheet('שמות מתעניינים');
    var fields   = data.fields || [];
    if (regSheet.getLastRow() === 0) {
      var hdrs = fields.map(function(f) { return f.label; });
      hdrs.push('תאריך הגשה');
      regSheet.appendRow(hdrs);
      regSheet.getRange(1, 1, 1, hdrs.length).setFontWeight('bold');
    }
    var row = fields.map(function(f) {
      return (data.values && data.values[f.id]) ? data.values[f.id] : '';
    });
    row.push(new Date().toLocaleString('he-IL'));
    regSheet.appendRow(row);
    sendFormEmail(fields, data.values);
    return ok();

  } catch (error) {
    return fail(error.toString());
  }
}

// ─── doGet ─────────────────────────────────────────────────

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  var key    = e && e.parameter && e.parameter.key;

  // ציבורי — מאושרות בלבד
  if (action === 'testimonials') {
    return jsonOut(getTestimonialsByStatus('מאושר'));
  }

  // מוגן — ממתינות
  if (action === 'pending') {
    if (!validateKey(key)) return unauthorized();
    return jsonOut(getTestimonialsByStatus('ממתין'));
  }

  // מוגן — רישומים
  if (action === 'registrations') {
    if (!validateKey(key)) return unauthorized();
    return jsonOut(getRegistrations());
  }

  return jsonOut({ status: 'ok' });
}

// ─── Utils ─────────────────────────────────────────────────

function authMail() {
  MailApp.sendEmail(NOTIFY_EMAIL, 'בדיקת מייל - ECOShoham', 'בדיקה. אפשר למחוק.');
}
