import React, { useState } from 'react';
import { sendTestimonialToSheet } from '@/lib/formSubmissions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Star, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

const TOPIC_OPTIONS = ['ערכה', 'סדנה', 'ערכה וסדנה'];

export default function TestimonialForm() {
  const [form, setForm] = useState({
    author_name: '', role: '', school: '', topic: '', text: '', rating: 5,
  });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const result = await sendTestimonialToSheet(form);
    setLoading(false);
    if (result.ok) {
      setDone(true);
    } else {
      setError('שגיאה בשליחה — נסו שוב או פנו אלינו ישירות.');
    }
  };

  if (done) {
    return (
      <div className="text-center py-10 space-y-3">
        <CheckCircle2 className="w-14 h-14 text-secondary mx-auto" />
        <h3 className="text-xl font-black text-primary">תודה רבה!</h3>
        <p className="text-muted-foreground">ההמלצה התקבלה ותופיע באתר לאחר אישור.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" dir="rtl">
      {/* שם */}
      <div>
        <label className="block text-sm font-semibold mb-1.5 text-foreground">שם מלא *</label>
        <Input
          value={form.author_name}
          onChange={e => set('author_name', e.target.value)}
          placeholder="ישראל ישראלי"
          required
          className="rounded-xl bg-white"
        />
      </div>

      {/* תפקיד + בית ספר */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold mb-1.5 text-foreground">תפקיד</label>
          <Input
            value={form.role}
            onChange={e => set('role', e.target.value)}
            placeholder="מורה ביולוגיה"
            className="rounded-xl bg-white"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1.5 text-foreground">בית ספר</label>
          <Input
            value={form.school}
            onChange={e => set('school', e.target.value)}
            placeholder="תיכון רמת גן"
            className="rounded-xl bg-white"
          />
        </div>
      </div>

      {/* נושא */}
      <div>
        <label className="block text-sm font-semibold mb-1.5 text-foreground">על מה ההמלצה? *</label>
        <div className="flex flex-wrap gap-2">
          {TOPIC_OPTIONS.map(opt => (
            <button
              type="button"
              key={opt}
              onClick={() => set('topic', opt)}
              className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
                form.topic === opt
                  ? 'bg-secondary text-white border-secondary shadow-md'
                  : 'bg-white text-foreground/70 border-border hover:border-secondary/50 hover:text-secondary'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
        {/* hidden input for required validation */}
        <input type="text" required value={form.topic} onChange={() => {}} className="sr-only" tabIndex={-1} />
      </div>

      {/* דירוג */}
      <div>
        <label className="block text-sm font-semibold mb-1.5 text-foreground">דירוג</label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map(i => (
            <button type="button" key={i} onClick={() => set('rating', i)}>
              <Star className={`w-7 h-7 transition-colors ${i <= form.rating ? 'fill-accent text-accent' : 'text-muted-foreground/40'}`} />
            </button>
          ))}
        </div>
      </div>

      {/* טקסט */}
      <div>
        <label className="block text-sm font-semibold mb-1.5 text-foreground">ההמלצה שלכם *</label>
        <textarea
          value={form.text}
          onChange={e => set('text', e.target.value)}
          placeholder="ספרו על הניסיון שלכם עם מודלי ECOShoham — מה עבד בכיתה, איך הגיבו התלמידים..."
          required
          rows={4}
          className="w-full rounded-xl border border-input bg-white px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
        />
      </div>

      {error && (
        <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/5 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-secondary hover:bg-secondary/90 text-white rounded-xl py-6 font-black text-base shadow-md"
      >
        {loading
          ? <><Loader2 className="w-5 h-5 animate-spin ml-2" />שולח...</>
          : '✍️ שלחו המלצה'}
      </Button>
      <p className="text-xs text-center text-muted-foreground">ההמלצה תפורסם לאחר אישור המנהל</p>
    </form>
  );
}
