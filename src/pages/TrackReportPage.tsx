import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { TrackedReport } from '@/lib/types';
import { ANIMAL_TYPES, STATUSES } from '@/lib/constants';
import { SafetyNotice, StatusBadge } from '@/components/ui';
import { Search, FileSearch } from 'lucide-react';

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
    const { data, error: rpcError } = await supabase.rpc('track_report', {
      p_tracking_code: code.trim().toUpperCase(),
      p_secret: secret.trim(),
    });
    setLoading(false);
    if (rpcError || !data || data.error) {
      setError('لم يتم العثور على بلاغ مطابق. تأكد من صحة رمز التتبع والرمز السري.');
      return;
    }
    setReport(data as TrackedReport);
  }

  const statusMeta = STATUSES.find((s) => s.value === report?.status);
  const animal = ANIMAL_TYPES.find((a) => a.value === report?.animal_type);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8" dir="rtl">
      <div className="flex items-center gap-3 mb-1">
        <FileSearch className="w-7 h-7 text-teal-700" />
        <h1 className="text-2xl font-bold text-slate-800">متابعة بلاغي</h1>
      </div>
      <p className="text-sm text-slate-500 mb-6">
        أدخل بيانات التتبع التي حصلت عليها عند تقديم البلاغ لمعرفة حالته وآخر تحديث عليه.
      </p>

      <div className="card space-y-4">
        <div>
          <label className="label" htmlFor="track-code">رمز التتبع</label>
          <input id="track-code" className="input font-mono" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXXXX-XXXXXX" />
        </div>
        <div>
          <label className="label" htmlFor="track-secret">الرمز السري</label>
          <input id="track-secret" className="input font-mono" dir="ltr" value={secret} onChange={(e) => setSecret(e.target.value)} />
        </div>
        {error && <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 p-3 text-sm">{error}</div>}
        <button className="btn-primary w-full" onClick={track} disabled={loading}>
          <Search className="w-5 h-5" />
          {loading ? 'جارٍ البحث...' : 'استعلام عن حالة البلاغ'}
        </button>
      </div>

      {report && (
        <div className="card mt-6 border-teal-200">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
            <h2 className="font-bold text-slate-800">بلاغ رقم {report.tracking_code}</h2>
            {statusMeta && <StatusBadge status={report.status} label={statusMeta.label} color={statusMeta.color} />}
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-500">نوع الحيوان</dt>
              <dd className="font-medium">{report.other_animal_type || animal?.label}</dd>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-500">المنطقة</dt>
              <dd className="font-medium">{report.place_hint || 'غير محدد'}</dd>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-500">تاريخ التقديم</dt>
              <dd className="font-medium">{new Date(report.submitted_at).toLocaleString('ar-DZ')}</dd>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-500">آخر تحديث</dt>
              <dd className="font-medium">{new Date(report.updated_at).toLocaleString('ar-DZ')}</dd>
            </div>
            {report.admin_note && (
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 mt-3">
                <p className="text-xs font-bold text-slate-500 mb-1">ملاحظة الإدارة</p>
                <p className="text-slate-700">{report.admin_note}</p>
              </div>
            )}
          </dl>
        </div>
      )}

      <div className="mt-6"><SafetyNotice /></div>
    </div>
  );
}
