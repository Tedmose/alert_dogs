import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { TrackedReport } from '@/lib/types';
import { ANIMAL_TYPES, STATUSES } from '@/lib/constants';
import { SafetyNotice, StatusBadge } from '@/components/ui';
import { getReportTimeline } from '@/lib/citizen-flow.mjs';
import { Search, FileSearch, Check, Clock3, AlertTriangle } from 'lucide-react';

export default function TrackReportPage() {
  const [code, setCode] = useState('');
  const [secret, setSecret] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<TrackedReport | null>(null);

  async function track() {
    setError(null);
    setReport(null);
    if (!code.trim() || !secret.trim()) {
      setError('يرجى إدخال رمز التتبع والرمز السري معاً.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('track_report', {
        p_tracking_code: code.trim().toUpperCase(),
        p_secret: secret.trim(),
      });
      if (rpcError || !data || data.error) {
        const message = rpcError?.message?.toLowerCase() ?? '';
        const networkFailure = ['fetch', 'network', 'connection', 'load failed', 'offline'].some((term) => message.includes(term));
        setError(
          networkFailure
            ? 'تعذّر الاتصال بالخادم. تحقق من الإنترنت ثم حاول مرة أخرى.'
            : 'لم يتم العثور على بلاغ مطابق. تأكد من صحة رمز التتبع والرمز السري.',
        );
        return;
      }
      setReport(data as TrackedReport);
    } catch {
      setError('تعذّر الاتصال بالخادم. تحقق من الإنترنت ثم حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }

  const statusMeta = STATUSES.find((item) => item.value === report?.status);
  const animal = ANIMAL_TYPES.find((item) => item.value === report?.animal_type);
  const timeline = report ? getReportTimeline(report.status) : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8" dir="rtl">
      <div className="mb-1 flex items-center gap-3">
        <FileSearch className="h-7 w-7 text-teal-700" />
        <h1 className="text-2xl font-extrabold text-slate-900">متابعة بلاغي</h1>
      </div>
      <p className="mb-6 text-sm leading-7 text-slate-500">
        أدخل رمزي التتبع اللذين حصلت عليهما بعد الإرسال لمعرفة حالة البلاغ وآخر تحديث.
      </p>

      <section className="card space-y-4">
        <label className="block">
          <span className="label">رمز التتبع</span>
          <input
            className="input font-mono"
            dir="ltr"
            autoComplete="off"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="XXXXXX-XXXXXX"
          />
        </label>
        <label className="block">
          <span className="label">الرمز السري</span>
          <input
            className="input font-mono"
            type="password"
            dir="ltr"
            autoComplete="off"
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
          />
        </label>
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <button type="button" className="btn-primary w-full" onClick={track} disabled={loading}>
          <Search className="h-5 w-5" />
          {loading ? 'جارٍ البحث...' : 'استعلام عن حالة البلاغ'}
        </button>
        <p className="text-center text-xs leading-6 text-slate-400">لا تشارك الرمز السري مع الآخرين. لن تظهر تفاصيل البلاغ إلا بعد التحقق من الرمزين.</p>
      </section>

      {report && timeline && (
        <section className="card mt-6 border-teal-200">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-400">رقم البلاغ</p>
              <h2 className="font-mono text-lg font-extrabold text-slate-900" dir="ltr">{report.tracking_code}</h2>
            </div>
            {statusMeta && <StatusBadge status={report.status} label={statusMeta.label} color={statusMeta.color} />}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-4 font-extrabold text-slate-900">مراحل متابعة البلاغ</h3>
            <ol className="space-y-4">
              {timeline.steps.map((item, index) => (
                <li key={item.value} className="flex items-start gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                      item.state === 'done'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.state === 'current'
                          ? 'bg-teal-700 text-white'
                          : 'bg-white text-slate-400 ring-1 ring-slate-200'
                    }`}
                  >
                    {item.state === 'done' ? <Check className="h-4 w-4" /> : item.state === 'current' ? <Clock3 className="h-4 w-4" /> : index + 1}
                  </span>
                  <div className="min-w-0 flex-1 border-b border-slate-200 pb-3 last:border-0 last:pb-0">
                    <p className={`text-sm font-extrabold ${item.state === 'current' ? 'text-teal-900' : 'text-slate-800'}`}>{item.label}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.state === 'current' ? 'الحالة الحالية للبلاغ' : item.state === 'done' ? 'تمت هذه المرحلة' : 'في انتظار المرحلة السابقة'}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            {timeline.rejected && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-6 text-rose-800">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <p>لم تتم الموافقة على البلاغ. راجع ملاحظة الإدارة أدناه لمعرفة التفاصيل المتاحة.</p>
              </div>
            )}
            <p className="mt-4 text-[11px] leading-5 text-slate-400">
              يوضح هذا المخطط الحالة الحالية وتسلسل مراحلها، ولا يعرض تاريخاً منفصلاً لكل مرحلة.
            </p>
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">نوع الحيوان</dt>
              <dd className="text-left font-semibold text-slate-800">{report.other_animal_type || animal?.label || 'غير محدد'}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">المنطقة</dt>
              <dd className="text-left font-semibold text-slate-800">{report.place_hint || 'غير محدد'}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">تاريخ التقديم</dt>
              <dd className="text-left font-semibold text-slate-800">{new Date(report.submitted_at).toLocaleString('ar-DZ')}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-slate-500">آخر تحديث</dt>
              <dd className="text-left font-semibold text-slate-800">{new Date(report.updated_at).toLocaleString('ar-DZ')}</dd>
            </div>
            {report.admin_note && (
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="mb-1 text-xs font-extrabold text-slate-500">ملاحظة الإدارة</p>
                <p className="leading-7 text-slate-700">{report.admin_note}</p>
              </div>
            )}
          </dl>
        </section>
      )}

      <div className="mt-6"><SafetyNotice /></div>
    </div>
  );
}
