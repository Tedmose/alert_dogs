import { useEffect, useMemo, useState, lazy, Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import type { PublicReport } from '@/lib/types';
import { MapLegend } from '@/components/MapView';
import { Modal, Spinner, StatusBadge, countColor } from '@/components/ui';
import { STATUSES, ANIMAL_TYPES } from '@/lib/constants';
import { Layers, Flame, MapPin, RotateCcw } from 'lucide-react';

const MapView = lazy(() => import('@/components/MapView'));

export default function PublicMapPage() {
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapKind, setMapKind] = useState<'street' | 'satellite'>('street');
  const [showHeat, setShowHeat] = useState(false);
  const [selected, setSelected] = useState<PublicReport | null>(null);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [animalFilter, setAnimalFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('reports')
      .select('id, tracking_code, animal_type, other_animal_type, estimated_count, danger_level, attack_occurred, bite_occurred, injury_occurred, description, public_location, place_hint, status, submitted_at')
      .order('submitted_at', { ascending: false })
      .limit(500);
    setLoading(false);
    if (err) {
      setError('تعذّر تحميل البلاغات. تحقق من الاتصال وحاول مجدداً.');
      return;
    }
    setReports((data ?? []) as PublicReport[]);
  }

  const visible = useMemo(() => {
    return reports.filter((r) => {
      if (r.status === 'rejected') return false;
      if (animalFilter !== 'all' && r.animal_type !== animalFilter) return false;
      if (statusFilter === 'active' && r.status === 'resolved') return false;
      return true;
    });
  }, [reports, animalFilter, statusFilter]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">خريطة البلاغات</h1>
          <p className="text-sm text-slate-500 mt-1">مواقع تقريبية لبلاغات الحيوانات الضالة والخطرة في بلدية إقلي</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-secondary !min-h-[40px] !px-3 text-sm"
            onClick={() => setMapKind(mapKind === 'street' ? 'satellite' : 'street')}
            aria-label="تبديل نوع الخريطة"
          >
            <Layers className="w-4 h-4" />
            {mapKind === 'street' ? 'صور فضائية' : 'خريطة عادية'}
          </button>
          <button
            className={`btn-secondary !min-h-[40px] !px-3 text-sm ${showHeat ? '!bg-teal-50 !border-teal-500 text-teal-700' : ''}`}
            onClick={() => setShowHeat(!showHeat)}
            aria-pressed={showHeat}
          >
            <Flame className="w-4 h-4" />
            الخريطة الحرارية
          </button>
          <button className="btn-secondary !min-h-[40px] !px-3 text-sm" onClick={() => setRecenterSignal(Date.now())}>
            <MapPin className="w-4 h-4" />
            إعادة التمركز على إقلي
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <select className="input !min-h-[40px] !w-auto text-sm" value={animalFilter} onChange={(e) => setAnimalFilter(e.target.value)} aria-label="تصفية حسب نوع الحيوان">
          <option value="all">كل الأنواع</option>
          {ANIMAL_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <select className="input !min-h-[40px] !w-auto text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="تصفية حسب الحالة">
          <option value="active">البلاغات النشطة</option>
          <option value="all_active_statuses">كل الحالات</option>
        </select>
        <button className="btn-secondary !min-h-[40px] !px-3 text-sm" onClick={loadReports}>
          <RotateCcw className="w-4 h-4" />
          تحديث
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 text-red-700 p-3 text-sm">{error}</div>
      )}

      <div className="relative rounded-xl overflow-hidden border border-slate-200 shadow-sm h-[65vh] min-h-[400px] bg-slate-100">
        {loading ? (
          <Spinner text="جارٍ تحميل الخريطة والبلاغات..." />
        ) : (
          <>
            <Suspense fallback={<Spinner text="جارٍ تحميل الخريطة..." />}>
              <MapView
                reports={visible}
                mapKind={mapKind}
                showHeat={showHeat}
                recenterSignal={recenterSignal}
                onReportClick={setSelected}
              />
            </Suspense>
            <MapLegend />
          </>
        )}
      </div>

      <p className="text-xs text-slate-400 mt-2">
        مصدر الخريطة: OpenStreetMap / Esri World Imagery. المواقع تُعرض بدقة تقريبية (داخل نطاق ~1 كم) حمايةً لخصوصية المواطنين والممتلكات.
      </p>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `تفاصيل البلاغ ${selected.tracking_code}` : ''}>
        {selected && <ReportDetails report={selected} />}
      </Modal>
    </div>
  );
}

function ReportDetails({ report }: { report: PublicReport }) {
  const statusMeta = STATUSES.find((s) => s.value === report.status);
  const animal = ANIMAL_TYPES.find((a) => a.value === report.animal_type);
  const color = countColor(report.estimated_count);
  return (
    <div className="space-y-3 text-sm" dir="rtl">
      <div className="flex flex-wrap gap-2">
        {statusMeta && <StatusBadge status={report.status} label={statusMeta.label} color={statusMeta.color} />}
        <span className="badge" style={{ backgroundColor: color + '1a', color }}>
          العدد التقديري: {report.estimated_count}
        </span>
        {report.danger_level === 'high' && (
          <span className="badge bg-red-100 text-red-700">خطورة مرتفعة</span>
        )}
      </div>
      <div><span className="font-semibold">نوع الحيوان: </span>{report.other_animal_type || animal?.label}</div>
      {report.place_hint && <div><span className="font-semibold">المكان: </span>{report.place_hint}</div>}
      {report.description && <div><span className="font-semibold">الوصف: </span>{report.description}</div>}
      {(report.attack_occurred || report.bite_occurred) && (
        <div className="rounded-lg bg-red-50 border border-red-200 text-red-800 p-3">
          ورد في البلاغ وقوع {report.bite_occurred ? 'عض أو خدش' : 'اعتداء'} — يُنصح بضرورة التدخل العاجل.
        </div>
      )}
      <div className="text-slate-400 text-xs">
        تاريخ التسجيل: {new Date(report.submitted_at).toLocaleString('ar-DZ')}
      </div>
    </div>
  );
}
