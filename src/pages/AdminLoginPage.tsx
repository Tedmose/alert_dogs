import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Lock, LogIn } from 'lucide-react';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setError(null);
    if (!email.trim() || !password) {
      setError('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }
    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (authError) {
      setError('بيانات الدخول غير صحيحة. تأكد من البريد وكلمة المرور.');
      return;
    }
    window.location.hash = '#/dashboard';
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10" dir="rtl">
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-full bg-teal-50 flex items-center justify-center">
            <Lock className="w-6 h-6 text-teal-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">دخول المشرفين</h1>
            <p className="text-sm text-slate-500">لوحة تحكم بلدية إقلي</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="email">البريد الإلكتروني</label>
            <input id="email" className="input" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
          </div>
          <div>
            <label className="label" htmlFor="password">كلمة المرور</label>
            <input id="password" className="input" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" onKeyDown={(e) => e.key === 'Enter' && signIn()} />
          </div>
          {error && <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 p-3 text-sm">{error}</div>}
          <button className="btn-primary w-full" onClick={signIn} disabled={loading}>
            <LogIn className="w-5 h-5" />
            {loading ? 'جارٍ التحقق...' : 'تسجيل الدخول'}
          </button>
        </div>

        <p className="text-xs text-slate-400 mt-4 leading-relaxed">
          حسابات المشرفين تُنشأ داخلياً من إدارة البلدية فقط. لا يوجد تسجيل عام. بعد 5 محاولات فاشلة يُقفل الحساب مؤقتاً لأمن النظام.
        </p>
      </div>
    </div>
  );
}
