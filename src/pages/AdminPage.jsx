import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  CheckCircle2, XCircle, Star, Loader2, ShieldCheck, ShieldAlert,
  Home, Pencil, LogIn, Eye, EyeOff, UserPlus, Trash2, Download,
  FileSpreadsheet, Settings, Key, ChevronRight, ChevronLeft,
} from 'lucide-react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  getSubmissions, clearSubmissions, deleteSubmission, exportToExcel,
  getFormFields, saveFormFields, resetFormFields,
  fetchPendingTestimonials, fetchApprovedTestimonials,
  updateTestimonialInSheet, fetchRegistrations, updateRegistration,
} from '@/lib/formSubmissions';

// ─── ADMIN_KEY storage ────────────────────────────────────

const ADMIN_KEY_STORE = 'ecoshoham_admin_key';
const getStoredKey  = () => { try { return localStorage.getItem(ADMIN_KEY_STORE) || ''; } catch { return ''; } };
const saveStoredKey = (k) => { try { k ? localStorage.setItem(ADMIN_KEY_STORE, k) : localStorage.removeItem(ADMIN_KEY_STORE); } catch {} };

// ─── Star rating ──────────────────────────────────────────

function StarRating({ rating }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-3.5 h-3.5 ${i <= rating ? 'fill-accent text-accent' : 'text-muted'}`} />
      ))}
    </div>
  );
}

// ─── ADMIN_KEY input section ──────────────────────────────

function AdminKeySection({ adminKey, onKeyChange }) {
  const [editing, setEditing] = useState(!adminKey);
  const [draft,   setDraft]   = useState('');
  const [show,    setShow]    = useState(false);

  const save = () => {
    const k = draft.trim();
    onKeyChange(k);
    setEditing(false);
    setDraft('');
  };

  if (!editing && adminKey) {
    return (
      <div className="flex items-center gap-3 bg-secondary/10 border border-secondary/20 rounded-xl px-4 py-2.5 text-sm">
        <Key className="w-4 h-4 text-secondary shrink-0" />
        <span className="text-secondary font-semibold">ADMIN_KEY מוגדר ✓</span>
        <div className="flex gap-3 mr-auto">
          <button onClick={() => { setEditing(true); setDraft(''); }}
            className="text-xs text-muted-foreground hover:text-primary underline">שנה</button>
          <button onClick={() => onKeyChange('')}
            className="text-xs text-destructive hover:text-destructive/70 underline">נקה</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
      <p className="text-sm font-semibold text-amber-800 mb-2 flex items-center gap-1.5">
        <Key className="w-4 h-4" />
        {adminKey ? 'שנה ADMIN_KEY' : 'הזן ADMIN_KEY כדי לצפות ברישומים ובממתינות'}
      </p>
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Input
            type={show ? 'text' : 'password'}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && draft.trim()) save(); }}
            placeholder="המפתח הסודי..."
            className="rounded-xl pl-10"
            dir="ltr"
            autoFocus
          />
          <button type="button" onClick={() => setShow(s => !s)}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <Button size="sm" onClick={save} disabled={!draft.trim()} className="rounded-xl px-5">שמור</Button>
        {adminKey && (
          <button onClick={() => setEditing(false)} className="text-sm text-muted-foreground hover:text-foreground">
            ביטול
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Login form ───────────────────────────────────────────

function LoginForm({ onLogin }) {
  const [username, setUsername]       = useState('');
  const [password, setPassword]       = useState('');
  const [showPass,  setShowPass]      = useState(false);
  const [error,     setError]         = useState('');
  const trimmed     = username.trim();
  const needsPassword = base44.auth.isPasswordRequired(trimmed);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!onLogin(trimmed, needsPassword ? password : undefined)) setError('פרטי התחברות שגויים');
  };

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center font-heebo" dir="rtl">
      <div className="bg-white rounded-3xl shadow-xl p-10 w-full max-w-sm border border-border">
        <div className="text-center mb-6">
          <LogIn className="w-14 h-14 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-black text-primary mb-2">כניסה למערכת</h2>
          <p className="text-muted-foreground text-sm">הזינו אימייל או מספר טלפון</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1.5">שם משתמש</label>
            <Input type="text" value={username} onChange={e => setUsername(e.target.value)}
              placeholder="your@email.com או 0501234567" required className="rounded-xl" dir="ltr" />
          </div>
          {needsPassword && (
            <div>
              <label className="block text-sm font-semibold mb-1.5">סיסמה</label>
              <div className="relative">
                <Input type={showPass ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)} placeholder="••••••" required
                  className="rounded-xl pl-10" dir="ltr" />
                <button type="button" onClick={() => setShowPass(s => !s)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}
          {error && <p className="text-destructive text-sm text-center">{error}</p>}
          <Button type="submit" className="w-full rounded-xl py-5 font-bold">התחבר</Button>
        </form>
        <div className="mt-4 text-center">
          <Link to="/" className="text-sm text-primary hover:underline">← חזרה לדף הבית</Link>
        </div>
      </div>
    </div>
  );
}

// ─── Form submissions (localStorage) ─────────────────────

function FormSubmissionsSection() {
  const [submissions, setSubmissions] = useState([]);
  const [fields,      setFields]      = useState([]);

  useEffect(() => { setSubmissions(getSubmissions()); setFields(getFormFields()); }, []);

  return (
    <section className="bg-white rounded-2xl border border-border/50 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-black text-primary">נתוני טפסים מקומיים ({submissions.length})</h2>
        </div>
        <div className="flex gap-2">
          <Button size="sm" className="gap-1.5 rounded-full bg-secondary hover:bg-secondary/90"
            onClick={() => exportToExcel(submissions, fields)} disabled={!submissions.length}>
            <Download className="w-4 h-4" />הורד אקסל
          </Button>
          {submissions.length > 0 && (
            <Button size="sm" variant="outline"
              className="gap-1.5 rounded-full border-destructive/40 text-destructive hover:bg-destructive/5"
              onClick={() => { if (confirm('למחוק הכל?')) { clearSubmissions(); setSubmissions([]); } }}>
              <Trash2 className="w-4 h-4" />נקה הכל
            </Button>
          )}
        </div>
      </div>
      {submissions.length === 0 ? (
        <p className="text-sm text-muted-foreground">עדיין לא התקבלו נתונים.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-right py-2 px-2 font-bold text-primary">#</th>
                {fields.slice(0,5).map(f => (
                  <th key={f.id} className="text-right py-2 px-2 font-bold text-primary whitespace-nowrap">{f.label}</th>
                ))}
                <th className="text-right py-2 px-2 font-bold text-primary">תאריך</th>
                <th className="py-2 px-2" />
              </tr>
            </thead>
            <tbody>
              {submissions.slice(0,50).map((sub, i) => (
                <tr key={sub.id} className="border-b border-border/30 hover:bg-muted/20 group">
                  <td className="py-2 px-2 text-muted-foreground">{i+1}</td>
                  {fields.slice(0,5).map(f => (
                    <td key={f.id} className="py-2 px-2 whitespace-nowrap">{sub[f.id] || '-'}</td>
                  ))}
                  <td className="py-2 px-2 text-muted-foreground whitespace-nowrap">
                    {sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString('he-IL') : '-'}
                  </td>
                  <td className="py-2 px-2">
                    <button onClick={() => setSubmissions(deleteSubmission(sub.id))}
                      className="opacity-0 group-hover:opacity-100 text-destructive p-1 rounded-lg hover:bg-destructive/10 transition-opacity">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// ─── Form fields editor ───────────────────────────────────

function FormFieldsEditor() {
  const [fields,  setFields]  = useState(() => getFormFields());
  const [editing, setEditing] = useState(false);
  const [saved,   setSaved]   = useState(false);

  const update = (i, k, v) => setFields(prev => { const a = [...prev]; a[i] = { ...a[i], [k]: v }; return a; });

  const handleSave = () => {
    saveFormFields(fields);
    setSaved(true);
    setEditing(false);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <section className="bg-white rounded-2xl border border-border/50 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-black text-primary">עריכת שדות הטופס</h2>
        </div>
        <div className="flex gap-2">
          {!editing ? (
            <Button size="sm" className="gap-1.5 rounded-full" onClick={() => setEditing(true)}>
              <Pencil className="w-4 h-4" />ערוך
            </Button>
          ) : (
            <>
              <Button size="sm" className="gap-1.5 rounded-full bg-secondary hover:bg-secondary/90" onClick={handleSave}>
                <CheckCircle2 className="w-4 h-4" />שמור
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5 rounded-full"
                onClick={() => { setFields(getFormFields()); setEditing(false); }}>
                ביטול
              </Button>
            </>
          )}
        </div>
      </div>
      {saved && <p className="text-secondary text-sm mb-3">נשמר! רענן את הדף הראשי.</p>}
      <div className="space-y-2">
        {fields.map((field, i) => (
          <div key={field.id} className="border border-border/50 rounded-xl p-3">
            {editing ? (
              <div className="grid sm:grid-cols-3 gap-2">
                <Input value={field.label} onChange={e => update(i,'label',e.target.value)}
                  placeholder="שם השדה" className="rounded-lg text-sm" />
                <Input value={field.placeholder||''} onChange={e => update(i,'placeholder',e.target.value)}
                  placeholder="placeholder" className="rounded-lg text-sm" />
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <input type="checkbox" checked={!!field.required} onChange={e => update(i,'required',e.target.checked)} />
                  חובה
                </label>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium">{field.label}</span>
                {field.required && <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">חובה</span>}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Registration card ────────────────────────────────────

const REG_STATUSES = [
  { label: 'טופל',       active: 'bg-secondary text-white border-secondary',   inactive: 'border-border text-muted-foreground hover:border-secondary/40 hover:text-secondary' },
  { label: 'חזרתי אליו', active: 'bg-primary text-white border-primary',        inactive: 'border-border text-muted-foreground hover:border-primary/40 hover:text-primary' },
  { label: 'לא רלוונטי', active: 'bg-muted-foreground text-white border-muted-foreground', inactive: 'border-border text-muted-foreground hover:border-muted-foreground/40' },
];

function RegistrationCard({ reg, onStatusChange }) {
  const [busy, setBusy] = useState(null);
  const name    = [reg['שם פרטי'], reg['שם משפחה']].filter(Boolean).join(' ') || 'ללא שם';
  const current = reg['_status'] || '';

  const handle = async (label) => {
    if (busy) return;
    setBusy(label);
    await onStatusChange(reg['_rowIndex'], label);
    setBusy(null);
  };

  const details = [
    { icon: '📱', value: reg['טלפון מורה'] },
    { icon: '🏫', value: [reg['בית ספר'], reg['עיר']].filter(Boolean).join(', ') },
    { icon: '✉️', value: reg['מייל'] },
    { icon: '📦', value: [reg['סוג ערכה'], reg['גודל ערכה']].filter(Boolean).join(' | ') },
    { icon: '⏰', value: reg['עיתוי'] },
    { icon: '🎓', value: reg['סדנה'] },
    { icon: '📅', value: reg['תאריך'] },
  ].filter(d => d.value);

  return (
    <div className={`bg-white rounded-2xl border shadow-sm p-4 transition-colors ${
      current ? 'border-border/40' : 'border-primary/25 ring-1 ring-primary/10'
    }`}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <p className="font-bold text-primary">{name}</p>
          {current ? (
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border inline-block mt-0.5 ${
              current === 'טופל'       ? 'bg-secondary/10 text-secondary border-secondary/20' :
              current === 'חזרתי אליו' ? 'bg-primary/10 text-primary border-primary/20' :
                                         'bg-muted text-muted-foreground border-border'
            }`}>{current}</span>
          ) : (
            <span className="text-xs px-2 py-0.5 rounded-full font-semibold border inline-block mt-0.5 bg-accent/10 text-accent border-accent/20">חדש</span>
          )}
        </div>
      </div>

      <div className="space-y-1 mb-3">
        {details.map(d => (
          <div key={d.icon} className="flex items-baseline gap-1.5 text-xs">
            <span className="shrink-0">{d.icon}</span>
            <span className="text-foreground/80">{d.value}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-1.5 flex-wrap pt-2 border-t border-border/30">
        {REG_STATUSES.map(opt => (
          <button key={opt.label} onClick={() => handle(opt.label)} disabled={!!busy}
            className={`text-xs px-3 py-1.5 rounded-full font-semibold border transition-all ${
              current === opt.label ? opt.active : opt.inactive
            }`}>
            {busy === opt.label
              ? <Loader2 className="w-3 h-3 animate-spin inline" />
              : opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Main AdminPage ───────────────────────────────────────

export default function AdminPage() {
  const [searchParams] = useSearchParams();
  const { user, isLoadingAuth, login } = useAuth();

  const [adminKey, setAdminKeyState] = useState(() => getStoredKey());

  const [pending,  setPending]  = useState([]);
  const [approved, setApproved] = useState([]);
  const [testimonialsLoading, setTestimonialsLoading] = useState(false);
  const [actionLoading,       setActionLoading]       = useState(null);

  const [registrations,  setRegistrations]  = useState([]);
  const [regsLoading,    setRegsLoading]    = useState(false);

  const [teachers,       setTeachers]       = useState([]);
  const [teacherUsername,setTeacherUsername]= useState('');
  const [teacherName,    setTeacherName]    = useState('');
  const [teacherError,   setTeacherError]   = useState('');
  const [teacherSuccess, setTeacherSuccess] = useState('');
  const [teacherLoading, setTeacherLoading] = useState(false);

  const isAdmin = user?.role === 'admin';

  const handleKeyChange = (k) => { saveStoredKey(k); setAdminKeyState(k); };

  const loadTestimonials = async (key) => {
    if (!key) return;
    setTestimonialsLoading(true);
    const [p, a] = await Promise.all([
      fetchPendingTestimonials(key),
      fetchApprovedTestimonials(),
    ]);
    setPending(Array.isArray(p) ? p : []);
    setApproved(Array.isArray(a) ? a : []);
    setTestimonialsLoading(false);
  };

  const loadRegistrations = async (key) => {
    if (!key) return;
    setRegsLoading(true);
    const data = await fetchRegistrations(key);
    setRegistrations(Array.isArray(data) ? data : []);
    setRegsLoading(false);
  };

  const loadTeachers = async () => {
    try {
      const items = await base44.auth.listTeacherUsers();
      setTeachers(items.sort((a,b) => (b.created_date||'').localeCompare(a.created_date||'')));
    } catch {}
  };

  useEffect(() => {
    if (isAdmin) { loadTestimonials(adminKey); loadRegistrations(adminKey); loadTeachers(); }
  }, [isAdmin, adminKey]);

  const handleApprove = async (item) => {
    setActionLoading(item.id + '_approve');
    await updateTestimonialInSheet(item.id, 'מאושר', adminKey);
    await loadTestimonials(adminKey);
    setActionLoading(null);
  };

  const handleReject = async (item) => {
    setActionLoading(item.id + '_reject');
    await updateTestimonialInSheet(item.id, 'נדחה', adminKey);
    setPending(prev => prev.filter(p => p.id !== item.id));
    setActionLoading(null);
  };

  const handleDeleteApproved = async (id) => {
    await updateTestimonialInSheet(id, 'נדחה', adminKey);
    setApproved(prev => prev.filter(t => t.id !== id));
  };

  const handleRegStatus = async (rowIndex, status) => {
    await updateRegistration(rowIndex, status, adminKey);
    setRegistrations(prev => prev.map(r => r['_rowIndex'] === rowIndex ? { ...r, _status: status } : r));
  };

  const handleAddTeacher = async (e) => {
    e.preventDefault();
    setTeacherError(''); setTeacherSuccess('');
    const u = teacherUsername.trim();
    if (!u) { setTeacherError('יש להזין שם משתמש'); return; }
    setTeacherLoading(true);
    try {
      await base44.auth.createTeacherUser({ username: u, name: teacherName.trim() });
      setTeacherUsername(''); setTeacherName('');
      setTeacherSuccess('משתמש מורה נוסף בהצלחה');
      await loadTeachers();
    } catch (err) { setTeacherError(err?.message || 'הוספת משתמש נכשלה'); }
    setTeacherLoading(false);
  };

  const handleDeleteTeacher = async (id) => {
    setTeacherError(''); setTeacherSuccess('');
    try { await base44.auth.deleteTeacherUser(id); await loadTeachers(); }
    catch { setTeacherError('מחיקת משתמש נכשלה'); }
  };

  if (isLoadingAuth) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (!user) return <LoginForm onLogin={login} />;

  if (user.role === 'teacher') {
    const raw = searchParams.get('return');
    return <Navigate to={raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/resources'} replace />;
  }

  if (!isAdmin) return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center font-heebo" dir="rtl">
      <div className="bg-white rounded-3xl shadow-xl p-10 text-center max-w-sm border border-border">
        <ShieldAlert className="w-14 h-14 text-destructive mx-auto mb-4" />
        <h2 className="text-2xl font-black text-primary mb-2">אין גישה</h2>
        <Button className="mt-6 rounded-full" onClick={() => window.location.href = '/'}>חזרה לדף הבית</Button>
      </div>
    </div>
  );

  const untreatedCount = registrations.filter(r => !r['_status']).length;

  return (
    <div className="min-h-screen bg-muted/30 font-heebo" dir="rtl">

      {/* ── Header ── */}
      <div className="bg-white border-b border-border sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 sm:py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 sm:gap-3 min-w-0">
            <div className="flex">
              <button onClick={() => window.history.back()}
                className="p-3 -m-1 rounded-xl hover:bg-muted transition-colors touch-manipulation">
                <ChevronRight className="w-6 h-6 text-muted-foreground" />
              </button>
              <button onClick={() => window.history.forward()}
                className="p-3 -m-1 rounded-xl hover:bg-muted transition-colors touch-manipulation">
                <ChevronLeft className="w-6 h-6 text-muted-foreground" />
              </button>
            </div>
            <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-primary shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-primary truncate">לוח בקרה</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="text-xs sm:text-sm text-muted-foreground hidden sm:inline">{user.email}</span>
            <Link to="/editor">
              <Button size="sm" className="gap-1.5 rounded-full text-xs sm:text-sm px-3 sm:px-5 py-2.5 min-h-[44px] touch-manipulation">
                <Pencil className="w-4 h-4" /><span className="hidden sm:inline">ערוך אתר</span>
              </Button>
            </Link>
            <Link to="/">
              <Button variant="outline" size="sm" className="gap-1.5 rounded-full text-xs sm:text-sm px-3 sm:px-5 py-2.5 min-h-[44px] touch-manipulation">
                <Home className="w-4 h-4" /><span className="hidden sm:inline">דף הבית</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">

        {/* ── ADMIN_KEY ── */}
        <AdminKeySection adminKey={adminKey} onKeyChange={handleKeyChange} />

        {/* ── Tabs ── */}
        <Tabs defaultValue="testimonials" dir="rtl">
          <TabsList className="w-full h-auto p-1 gap-1">
            <TabsTrigger value="testimonials" className="flex-1 gap-2 py-2.5 text-sm font-semibold">
              המלצות
              {pending.length > 0 && (
                <Badge className="bg-accent text-white text-xs px-1.5 py-0 min-w-[20px] h-5 rounded-full">
                  {pending.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="registrations" className="flex-1 gap-2 py-2.5 text-sm font-semibold">
              רישומים
              {untreatedCount > 0 && (
                <Badge className="bg-primary text-white text-xs px-1.5 py-0 min-w-[20px] h-5 rounded-full">
                  {untreatedCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex-1 py-2.5 text-sm font-semibold">הגדרות</TabsTrigger>
          </TabsList>

          {/* ════════ Tab: המלצות ════════ */}
          <TabsContent value="testimonials" className="space-y-10 mt-6">
            {!adminKey && (
              <div className="bg-white rounded-2xl p-10 text-center text-muted-foreground border border-border/50">
                הזן ADMIN_KEY למעלה כדי לצפות בממתינות
              </div>
            )}

            {adminKey && (
              <>
                {/* Pending */}
                <section>
                  <div className="flex items-center gap-3 mb-4 flex-wrap">
                    <h2 className="text-xl font-black text-primary">ממתינות לאישור</h2>
                    <Badge className="bg-accent/10 text-accent border border-accent/20 font-bold">
                      {pending.length}
                    </Badge>
                    <Button size="sm" variant="outline" className="rounded-full gap-1.5 mr-auto text-xs"
                      onClick={() => loadTestimonials(adminKey)} disabled={testimonialsLoading}>
                      {testimonialsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : '↻'} רענן
                    </Button>
                  </div>

                  {testimonialsLoading ? (
                    <div className="flex justify-center py-10">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    </div>
                  ) : pending.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 text-center text-muted-foreground border border-border/50">
                      אין המלצות ממתינות לאישור
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <AnimatePresence>
                        {pending.map(item => (
                          <motion.div key={item.id} layout
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl border border-border/50 shadow-sm p-5">
                            <div className="flex items-start justify-between gap-2 mb-3">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="font-bold text-primary">{item.author_name}</p>
                                  {item.topic && (
                                    <span className="text-xs bg-secondary/10 text-secondary px-2 py-0.5 rounded-full font-semibold border border-secondary/20">
                                      {item.topic}
                                    </span>
                                  )}
                                </div>
                                {(item.role || item.school) && (
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {[item.role, item.school].filter(Boolean).join(' · ')}
                                  </p>
                                )}
                              </div>
                              <StarRating rating={item.rating || 5} />
                            </div>
                            <p className="text-sm text-foreground/80 leading-relaxed mb-2">"{item.text}"</p>
                            {item.created_date && (
                              <p className="text-xs text-muted-foreground mb-3">{item.created_date}</p>
                            )}
                            <div className="flex gap-2">
                              <Button size="sm" disabled={actionLoading === item.id + '_approve'}
                                className="flex-1 bg-secondary hover:bg-secondary/90 text-white rounded-xl gap-1.5 text-xs"
                                onClick={() => handleApprove(item)}>
                                {actionLoading === item.id + '_approve'
                                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  : <CheckCircle2 className="w-3.5 h-3.5" />}
                                אשר ופרסם
                              </Button>
                              <Button size="sm" variant="outline" disabled={actionLoading === item.id + '_reject'}
                                className="flex-1 border-destructive/40 text-destructive hover:bg-destructive/5 rounded-xl gap-1.5 text-xs"
                                onClick={() => handleReject(item)}>
                                {actionLoading === item.id + '_reject'
                                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  : <XCircle className="w-3.5 h-3.5" />}
                                דחה
                              </Button>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </section>

                {/* Approved */}
                <section>
                  <h2 className="text-xl font-black text-primary mb-4">מפורסמות ({approved.length})</h2>
                  {approved.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 text-center text-muted-foreground border border-border/50">
                      אין המלצות מפורסמות עדיין
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {approved.map(item => (
                        <div key={item.id} className="bg-white rounded-2xl border border-secondary/20 shadow-sm p-4">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <Badge className="bg-secondary/10 text-secondary border-secondary/20 text-xs">מפורסם</Badge>
                            {item.topic && (
                              <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold border border-primary/20">
                                {item.topic}
                              </span>
                            )}
                          </div>
                          <p className="font-bold text-primary text-sm mt-1">{item.author_name}</p>
                          {(item.role || item.school) && (
                            <p className="text-xs text-muted-foreground mb-1">
                              {[item.role, item.school].filter(Boolean).join(' · ')}
                            </p>
                          )}
                          <p className="text-xs text-foreground/70 leading-relaxed line-clamp-2 mt-1">"{item.text}"</p>
                          <button onClick={() => handleDeleteApproved(item.id)}
                            className="mt-3 text-xs text-destructive hover:underline">
                            הסר מהאתר
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </TabsContent>

          {/* ════════ Tab: רישומים ════════ */}
          <TabsContent value="registrations" className="mt-6">
            {!adminKey ? (
              <div className="bg-white rounded-2xl p-10 text-center text-muted-foreground border border-border/50">
                הזן ADMIN_KEY למעלה כדי לצפות ברישומים
              </div>
            ) : regsLoading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-4 flex-wrap">
                  <h2 className="text-xl font-black text-primary">רישומים ({registrations.length})</h2>
                  {untreatedCount > 0 && (
                    <Badge className="bg-accent/10 text-accent border border-accent/20 font-bold">
                      {untreatedCount} לא טופלו
                    </Badge>
                  )}
                  <Button size="sm" variant="outline" className="rounded-full gap-1.5 mr-auto text-xs"
                    onClick={() => loadRegistrations(adminKey)}>
                    ↻ רענן
                  </Button>
                </div>

                {registrations.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 text-center text-muted-foreground border border-border/50">
                    אין רישומים עדיין
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {registrations.map((reg, i) => (
                      <RegistrationCard
                        key={reg['_rowIndex'] ?? i}
                        reg={reg}
                        onStatusChange={handleRegStatus}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </TabsContent>

          {/* ════════ Tab: הגדרות ════════ */}
          <TabsContent value="settings" className="mt-6 space-y-8">
            <FormSubmissionsSection />
            <FormFieldsEditor />

            {/* Teachers */}
            <section className="bg-white rounded-2xl border border-border/50 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4">
                <UserPlus className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-black text-primary">משתמשי מורה</h2>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                רק מורים שמופיעים כאן יכולים להתחבר ולצפות בחומרי עזר.
              </p>
              <form onSubmit={handleAddTeacher} className="grid sm:grid-cols-3 gap-3 mb-4">
                <Input type="text" value={teacherUsername} onChange={e => setTeacherUsername(e.target.value)}
                  placeholder="אימייל או טלפון" className="rounded-xl" dir="ltr" required />
                <Input type="text" value={teacherName} onChange={e => setTeacherName(e.target.value)}
                  placeholder="שם המורה (אופציונלי)" className="rounded-xl" />
                <Button type="submit" className="rounded-xl gap-2" disabled={teacherLoading}>
                  {teacherLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  הוסף מורה
                </Button>
              </form>
              {teacherError   && <p className="text-destructive text-sm mb-3">{teacherError}</p>}
              {teacherSuccess && <p className="text-secondary  text-sm mb-3">{teacherSuccess}</p>}
              {teachers.length === 0 ? (
                <p className="text-sm text-muted-foreground">עדיין לא נוספו משתמשי מורה.</p>
              ) : (
                <div className="space-y-2">
                  {teachers.map(teacher => (
                    <div key={teacher.id} className="flex items-center justify-between rounded-xl border border-border/50 px-3 py-2">
                      <div>
                        <p className="text-sm font-semibold">{teacher.name || 'מורה'}</p>
                        <p className="text-xs text-muted-foreground" dir="ltr">{teacher.username}</p>
                      </div>
                      <Button type="button" variant="outline" size="sm"
                        className="rounded-lg text-destructive border-destructive/40 hover:bg-destructive/5"
                        onClick={() => handleDeleteTeacher(teacher.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
