// ===========================================================
// Google Apps Script - הדבק את הקוד הזה ב-Google Sheets
// ===========================================================
// הוראות פריסה:
// 1. פתח את הגיליון: https://docs.google.com/spreadsheets/d/1ga6RfCoSJBtDmzqU2tSw8TGF5WMSgobw4DU33048-o0/edit
// 2. לחץ על Extensions > Apps Script
// 3. מחק את כל הקוד הקיים והדבק את הקוד הזה
// 4. Deploy > Manage deployments > ערוך (עיפרון) > גרסה: "New version" > Deploy
//    (ה-URL נשאר זהה — אין צורך לעדכן בקוד האתר)
// ===========================================================

var NOTIFY_EMAIL = 'ecoshoham@gmail.com';
var ADMIN_URL = 'https://ecoshoham.co.il/admin';

var CHATBOT_HEADERS = [
  'שם פרטי', 'שם משפחה', 'טלפון מורה', 'בית ספר', 'עיר',
  'סמל מוסד', 'מייל', 'סוג ערכה', 'גודל ערכה', 'עיתוי',
  'סדנה', 'אמצעי קשר', 'תאריך'
];

var TESTIMONIAL_HEADERS = ['ID', 'שם', 'תפקיד', 'בית ספר', 'טקסט', 'דירוג', 'סטטוס', 'תאריך', 'נושא'];

// ─── Helpers ─────────────────────────────────────────────

function getOrCreateSheet(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function ok(extra) {
  var payload = Object.assign({ success: true }, extra || {});
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function fail(msg) {
  return ContentService
    .createTextOutput(JSON.stringify({ success: false, error: msg }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ─── Testimonials ─────────────────────────────────────────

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
    v.role || '',
    v.school || '',
    v.text || '',
    Number(v.rating) || 5,
    'ממתין',
    new Date().toLocaleString('he-IL'),
    v.topic || ''
  ]);
  return id;
}

function updateTestimonialStatus(id, status) {
  var sheet = getOrCreateSheet('המלצות');
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.getRange(i + 1, 7).setValue(status); // column G = סטטוס
      return true;
    }
  }
  return false;
}

function getTestimonialsByStatus(status) {
  var sheet = getOrCreateSheet('המלצות');
  if (sheet.getLastRow() <= 1) return [];
  var data = sheet.getDataRange().getValues();
  var result = [];
  for (var i = 1; i < data.length; i++) {
    if (!status || data[i][6] === status) {
      result.push({
        id: String(data[i][0]),
        author_name: String(data[i][1] || ''),
        role: String(data[i][2] || ''),
        school: String(data[i][3] || ''),
        text: String(data[i][4] || ''),
        rating: Number(data[i][5]) || 5,
        status: String(data[i][6] || ''),
        created_date: String(data[i][7] || ''),
        topic: String(data[i][8] || '')
      });
    }
  }
  return result;
}

function sendTestimonialEmail(v) {
  try {
    var name = v.author_name || 'לא צוין';
    var subject = '✍️ המלצה חדשה ממתינה לאישור – ' + name;
    var body = [
      'התקבלה המלצה חדשה באתר ECOShoham:',
      '',
      'שם: ' + name,
      'תפקיד: ' + (v.role || 'לא צוין'),
      'בית ספר: ' + (v.school || 'לא צוין'),
      'נושא: ' + (v.topic || 'לא צוין'),
      'דירוג: ' + (Number(v.rating) || 5) + '/5',
      '',
      'ההמלצה:',
      v.text || '',
      '',
      'לאישור / דחייה: ' + ADMIN_URL,
      'תאריך: ' + new Date().toLocaleString('he-IL'),
    ].join('\n');
    MailApp.sendEmail(NOTIFY_EMAIL, subject, body);
  } catch (err) {
    Logger.log('Testimonial email failed: ' + err);
  }
}

// ─── Registration form ────────────────────────────────────

function sendEmailNotification(v) {
  try {
    var fullName = ((v.firstName || '') + ' ' + (v.lastName || '')).trim() || 'לא צוין';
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
    ].filter(function(line) { return line !== ''; }).join('\n');
    MailApp.sendEmail(NOTIFY_EMAIL, subject, body);
  } catch (err) {
    Logger.log('Email notification failed: ' + err);
  }
}

function sendFormEmail(fields, values) {
  try {
    var lines = ['רישום חדש מהטופס באתר ECOShoham:', ''];
    fields.forEach(function(f) {
      var val = (values && values[f.id]) ? values[f.id] : '';
      lines.push(f.label + ': ' + (val || 'לא צוין'));
    });
    lines.push('', 'תאריך: ' + new Date().toLocaleString('he-IL'));
    var name = ((values && values.firstName) || '') + ' ' + ((values && values.lastName) || '');
    MailApp.sendEmail(
      NOTIFY_EMAIL,
      '📋 רישום חדש מהאתר - ' + (name.trim() || 'לא צוין'),
      lines.join('\n')
    );
  } catch (err) {
    Logger.log('Form email notification failed: ' + err);
  }
}

// ─── doPost ───────────────────────────────────────────────

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    // --- המלצה חדשה ---
    if (data.type === 'testimonial') {
      saveTestimonial(data.values || {});
      sendTestimonialEmail(data.values || {});
      return ok();
    }

    // --- עדכון סטטוס המלצה ---
    if (data.type === 'update_testimonial') {
      var updated = updateTestimonialStatus(data.id, data.status);
      return ok({ updated: updated });
    }

    // --- טופס בוט ---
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

    // --- טופס רגיל ---
    var mainSheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var fields = data.fields || [];
    if (mainSheet.getLastRow() === 0) {
      var headers = fields.map(function(f) { return f.label; });
      headers.push('תאריך הגשה');
      mainSheet.appendRow(headers);
    }
    var row = fields.map(function(f) {
      return (data.values && data.values[f.id]) ? data.values[f.id] : '';
    });
    row.push(new Date().toLocaleString('he-IL'));
    mainSheet.appendRow(row);
    sendFormEmail(fields, data.values);
    return ok();

  } catch (error) {
    return fail(error.toString());
  }
}

// ─── doGet ────────────────────────────────────────────────

function doGet(e) {
  var P = PropertiesService.getScriptProperties();
  var action = e && e.parameter && e.parameter.action;

  // המלצות מאושרות — לאתר הציבורי
  if (action === 'testimonials') {
    var approved = getTestimonialsByStatus('מאושר');
    return ContentService
      .createTextOutput(JSON.stringify(approved))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // המלצות ממתינות — ללוח הניהול
  if (action === 'pending') {
    var pending = getTestimonialsByStatus('ממתין');
    return ContentService
      .createTextOutput(JSON.stringify(pending))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // בדיקת תקינות
  return ContentService
    .createTextOutput(JSON.stringify({
      status: 'ok',
      mail: P.getProperty('mailStatus')
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ─── Utils ────────────────────────────────────────────────

function authMail() {
  MailApp.sendEmail(NOTIFY_EMAIL, 'בדיקת הרשאת מייל - ECOShoham', 'בדיקה. אפשר למחוק.');
}
