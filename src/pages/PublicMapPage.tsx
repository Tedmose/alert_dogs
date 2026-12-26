import { useCallback, useEffect, useMemo, useState, lazy, Suspense } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Crosshair,
  FilePlus2,
  FileSearch,
  Flame,
  Layers,
  LocateFixed,
  MapPin,
  PawPrint,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { PublicReport } from '@/lib/types';
import { MapLegend } from '@/components/MapView';
import { Modal, Spinner, StatusBadge, countColor } from '@/components/ui';
import { STATUSES, ANIMAL_TYPES } from '@/lib/constants';

const MapView = lazy(() => import('@/components/MapView'));

type MapPoint = { lat: number; lng: number };

function animalLabel(type: string, other?: string | null): string {
  if (type === 'other') return other || 'حيوان آخر';
  return ANIMAL_TYPES.find((item) => item.value === type)?.label ?? 'غير محدد';
}

export default function PublicMapPage() {
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapKind, setMapKind] = useState<'street' | 'satellite'>('street');
  const [showHeat, setShowHeat] = useState(false);
  const [selected, setSelected] = useState<PublicReport | null>(null);
  const [recenterSignal, setRecenterSignal] = useState<number | null>(null);
  const [mapCenter, setMapCenter] = useState<MapPoint | null>(null);
  const [userLocation, setUserLocation] = useState<MapPoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [animalFilter, setAnimalFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');
  const [search, setSearch] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: loadError } = await supabase
      .from('reports')
      .select('id, tracking_code, animal_type, other_animal_type, estimated_count, danger_level, attack_occurred, bite_occurred, injury_occurred, description, public_location, place_hint, status, submitted_at')
      .order('submitted_at', { ascending: false })
      .limit(500);

    setLoading(false);
    if (loadError) {
      setError('تعذّر تحميل البلاغات. تحقق من الاتصال وحاول مجدداً.');
      return;
    }
    setReports((data ?? []) as PublicReport[]);
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const stats = useMemo(() => {
    const accepted = reports.filter((report) => report.status !== 'rejected');
    const active = accepted.filter((report) => ['new', 'under_review', 'in_progress'].includes(report.status));
    const urgent = accepted.filter((report) => report.danger_level === 'high' || report.bite_occurred || report.injury_occurred);
    return {
      reports: accepted.length,
      animals: accepted.reduce((sum, report) => sum + report.estimated_count, 0),
      active: active.length,
      urgent: urgent.length,
    };
  }, [reports]);

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('ar');
    return reports.filter((report) => {
      if (report.status === 'rejected') return false;
      if (animalFilter !== 'all' && report.animal_type !== animalFilter) return false;
      if (statusFilter === 'active' && !['new', 'under_review', 'in_progress'].includes(report.status)) return false;
      if (query && !`${report.tracking_code} ${report.place_hint ?? ''} ${animalLabel(report.animal_type, report.other_animal_type)}`.toLocaleLowerCase('ar').includes(query)) return false;
      return true;
    });
  }, [reports, animalFilter, statusFilter, search]);

  const recent = visible.slice(0, 5);

  function locateMe() {
    setLocationMessage(null);
    if (!navigator.geolocation) {
      setLocationMessage('خدمة تحديد الموقع غير متاحة في هذا المتصفح.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        setUserLocation(point);
        setMapCenter(point);
        setLocating(false);
        setLocationMessage('تم تحديد موقعك على الخريطة. موقعك لا يُرسل مع البلاغ تلقائياً.');
      },
      () => {
        setLocating(false);
        setLocationMessage('تعذّر تحديد موقعك. تحقق من إذن GPS أو حاول مرة أخرى.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  function openReport(report: PublicReport) {
    setMapCenter(report.public_location ?? null);
    setSelected(report);
  }

  function resetMap() {
    setMapCenter(null);
    setUserLocation(null);
    setLocationMessage(null);
    setRecenterSignal((value) => (value ?? 0) + 1);
  }

  const hasFilters = animalFilter !== 'all' || statusFilter !== 'active' || search.trim() !== '';

  return (
    <div className="app-shell min-h-screen pb-8" dir="rtl">
      <section className="relative overflow-hidden bg-gradient-to-l from-[#073b35] via-[#0b6659] to-[#0d8270] text-white">
        <div className="absolute -left-24 -top-32 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute left-1/4 -bottom-44 h-96 w-96 rounded-full bg-emerald-300/10 blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 pt-8 pb-16 sm:pt-10 sm:pb-20">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-teal-50 mb-4">
                <span className="h-2 w-2 rounded-full bg-emerald-300 animate-pulse" />
                منصة بلدية · خدمة مجانية للمواطنين
              </div>
              <div className="flex items-center gap-2 text-teal-100 text-sm mb-3">
                <MapPin className="w-4 h-4" />
                إقلي · ولاية بني عباس · الجزائر
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">خريطة البلاغات المجتمعية</h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base leading-8 text-teal-50/90">
                تابع البلاغات المسجلة حسب المنطقة، واستكشف مواقع التجمعات بصورة تقريبية، وساهم في حماية محيطك بإرسال بلاغ موثّق.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <a href="#/report" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-teal-900 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-teal-50">
                <FilePlus2 className="w-4 h-4" /> بلّغ الآن
              </a>
              <a href="#/track" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/15">
                <FileSearch className="w-4 h-4" /> متابعة بلاغ
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-10 max-w-7xl mx-auto px-4 -mt-8">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-5">
          <StatCard icon={Activity} label="البلاغات المسجلة" value={stats.reports} hint="باستثناء البلاغات المرفوضة" tone="teal" />
          <StatCard icon={PawPrint} label="الحيوانات المقدّرة" value={stats.animals} hint="وفق تقديرات المبلّغين" tone="amber" />
          <StatCard icon={Clock3} label="بلاغات نشطة" value={stats.active} hint="جديد أو قيد المراجعة والمعالجة" tone="blue" />
          <StatCard icon={AlertTriangle} label="حالات عالية الخطورة" value={stats.urgent} hint="خطورة مرتفعة أو إصابة مُبلغ عنها" tone="rose" />
        </div>

        <div className="grid xl:grid-cols-[minmax(0,1fr)_350px] gap-4 items-start">
          <section className="min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-800"><MapPin className="w-5 h-5" /></span>
                    <div>
                      <h2 className="font-extrabold text-slate-900">الخريطة التفاعلية</h2>
                      <p className="text-xs text-slate-500 mt-0.5">{visible.length.toLocaleString('ar-DZ')} بلاغ ظاهر حسب الفلاتر</p>
                    </div>
                  </div>
                </div>
                <button className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50" onClick={() => void loadReports()} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  تحديث
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button onClick={() => setMapKind('street')} aria-pressed={mapKind === 'street'} className={`map-tool ${mapKind === 'street' ? 'map-tool-active' : ''}`}>
                  <Layers className="h-4 w-4" /> خريطة عادية
                </button>
                <button onClick={() => setMapKind('satellite')} aria-pressed={mapKind === 'satellite'} className={`map-tool ${mapKind === 'satellite' ? 'map-tool-active' : ''}`}>
                  <MapPin className="h-4 w-4" /> صور فضائية
                </button>
                <button onClick={() => setShowHeat((value) => !value)} aria-pressed={showHeat} className={`map-tool ${showHeat ? 'map-tool-active' : ''}`}>
                  <Flame className="h-4 w-4" /> خريطة حرارية
                </button>
                <span className="hidden sm:block h-6 w-px bg-slate-200 mx-1" />
                <button onClick={locateMe} disabled={locating} className="map-tool map-tool-location">
                  <LocateFixed className={`h-4 w-4 ${locating ? 'animate-pulse' : ''}`} />
                  {locating ? 'جارٍ تحديد الموقع...' : 'موقعي الحالي'}
                </button>
                <button onClick={resetMap} className="map-tool">
                  <Crosshair className="h-4 w-4" /> إقلي
                </button>
              </div>
              {locationMessage && (
                <div className="flex items-start gap-2 rounded-xl bg-teal-50 px-3 py-2.5 text-xs leading-6 text-teal-900" role="status">
                  <LocateFixed className="h-4 w-4 shrink-0 mt-1" />
                  <span>{locationMessage}</span>
                  <button onClick={() => setLocationMessage(null)} className="mr-auto text-teal-700" aria-label="إغلاق"><X className="h-4 w-4" /></button>
                </div>
              )}
            </div>

            {error && (
              <div className="mx-4 mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert">{error}</div>
            )}

            <div className="map-shell relative h-[430px] sm:h-[540px] xl:h-[620px] bg-slate-100">
              {loading ? (
                <div className="absolute inset-0 flex items-center justify-center"><Spinner text="جارٍ تحميل الخريطة والبلاغات..." /></div>
              ) : (
                <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center"><Spinner text="جارٍ تجهيز الخريطة..." /></div>}>
                  <MapView
                    reports={visible}
                    mapKind={mapKind}
                    showHeat={showHeat}
                    center={mapCenter}
                    markerLat={userLocation?.lat ?? null}
                    markerLng={userLocation?.lng ?? null}
                    recenterSignal={recenterSignal ?? undefined}
                    onReportClick={openReport}
                  />
                  <MapLegend />
                  {visible.length === 0 && (
                    <div className="pointer-events-none absolute inset-x-4 top-4 z-[500] flex justify-center">
                      <div className="rounded-xl border border-slate-200 bg-white/95 px-4 py-2 text-xs font-bold text-slate-600 shadow-sm">لا توجد بلاغات مطابقة للفلاتر الحالية</div>
                    </div>
                  )}
                </Suspense>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400 sm:px-5">
              <span>المصدر: OpenStreetMap وEsri World Imagery</span>
              <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> تُعرض المواقع بدقة تقريبية لحماية الخصوصية</span>
            </div>
          </section>

          <aside className="space-y-4">
            <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700"><SlidersHorizontal className="h-4 w-4" /></span>
                  <div>
                    <h2 className="font-extrabold text-slate-900">تصفية البلاغات</h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">اعثر على الحالات المطلوبة</p>
                  </div>
                </div>
                {hasFilters && <button className="text-xs font-bold text-teal-700 hover:text-teal-900" onClick={() => { setAnimalFilter('all'); setStatusFilter('active'); setSearch(''); }}>مسح الفلاتر</button>}
              </div>

              <label className="relative block mb-3">
                <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} className="input !min-h-11 !rounded-xl !pr-10 !text-sm" placeholder="بحث بالحي أو رقم البلاغ..." aria-label="بحث بالحي أو رقم البلاغ" />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-slate-600">نوع الحيوان</span>
                  <select className="input !min-h-11 !rounded-xl !py-2 text-sm" value={animalFilter} onChange={(event) => setAnimalFilter(event.target.value)}>
                    <option value="all">جميع الأنواع</option>
                    {ANIMAL_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-slate-600">حالة البلاغ</span>
                  <select className="input !min-h-11 !rounded-xl !py-2 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                    <option value="active">البلاغات النشطة</option>
                    <option value="all">كل الحالات غير المرفوضة</option>
                  </select>
                </label>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs">
                <span className="text-slate-500">نتائج البحث</span>
                <strong className="text-slate-800">{visible.length.toLocaleString('ar-DZ')} بلاغ</strong>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="font-extrabold text-slate-900">أحدث البلاغات</h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">اضغط على البلاغ لعرضه على الخريطة</p>
                </div>
                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800">{recent.length}</span>
              </div>
              {loading ? <Spinner text="جارٍ تحميل القائمة..." /> : recent.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-5 text-center text-xs leading-6 text-slate-500">لا توجد بلاغات لعرضها حالياً.</div>
              ) : (
                <div className="space-y-2">
                  {recent.map((report) => {
                    const status = STATUSES.find((item) => item.value === report.status);
                    const color = countColor(report.estimated_count);
                    return (
                      <button key={report.id} onClick={() => openReport(report)} className="group w-full rounded-2xl border border-slate-100 p-3 text-right transition hover:border-teal-200 hover:bg-teal-50/50">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-800">{animalLabel(report.animal_type, report.other_animal_type)}</span>
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="truncate">{report.place_hint || 'الموقع محدد على الخريطة'}</span>
                          <span className="shrink-0 font-bold" style={{ color }}>{report.estimated_count} حيوان</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono text-[10px] text-slate-400" dir="ltr">{report.tracking_code}</span>
                          {status && <StatusBadge status={status.value} label={status.label} color={status.color} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-3xl bg-gradient-to-br from-[#0b6659] to-[#073b35] p-5 text-white shadow-lg shadow-teal-950/10">
              <div className="flex items-center gap-2 mb-2"><PawPrint className="h-5 w-5 text-teal-100" /><h2 className="font-extrabold">ساهم في سلامة منطقتك</h2></div>
              <p className="text-xs leading-6 text-teal-50/90 mb-4">رصدك يساعد المصالح المختصة على تكوين صورة أوضح عن أماكن تجمع الحيوانات.</p>
              <a href="#/report" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-extrabold text-teal-900 transition hover:bg-teal-50">
                <FilePlus2 className="h-4 w-4" /> إرسال بلاغ جديد
              </a>
              <a href="#/track" className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/10">
                <FileSearch className="h-4 w-4" /> متابعة بلاغ سابق
              </a>
            </section>

            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
              <div className="flex items-center gap-2 mb-1.5"><AlertTriangle className="h-4 w-4 text-amber-700" /><h3 className="text-sm font-extrabold">تنبيه للسلامة</h3></div>
              <p className="text-xs leading-6">لا تقترب من الحيوان ولا تحاول الإمساك به. عند العض أو الخدش اغسل الجرح بالماء والصابون 15 دقيقة وتوجه فوراً إلى مؤسسة صحية.</p>
            </section>
          </aside>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4 text-teal-700" /> {reports.length ? 'الإحصائيات مستمدة من البلاغات المسجلة وليست تعداداً ميدانياً مؤكداً.' : 'ستظهر الإحصائيات هنا بعد تسجيل البلاغات.'}</span>
          <span>لا تشارك المنصة بيانات الاتصال أو الإحداثيات الدقيقة للعامة.</span>
        </div>
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `تفاصيل البلاغ ${selected.tracking_code}` : ''}>
        {selected && <ReportDetails report={selected} />}
      </Modal>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, hint, tone }: { icon: LucideIcon; label: string; value: number; hint: string; tone: 'teal' | 'amber' | 'blue' | 'rose' }) {
  const tones = {
    teal: 'bg-teal-50 text-teal-800',
    amber: 'bg-amber-50 text-amber-800',
    blue: 'bg-blue-50 text-blue-800',
    rose: 'bg-rose-50 text-rose-800',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}><Icon className="h-5 w-5" /></span>
        <span className="text-[10px] font-bold text-slate-400">إقلي</span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">{value.toLocaleString('ar-DZ')}</p>
      <p className="mt-1 text-sm font-bold text-slate-700">{label}</p>
      <p className="mt-1 text-[10px] leading-5 text-slate-400">{hint}</p>
    </div>
  );
}

function ReportDetails({ report }: { report: PublicReport }) {
  const statusMeta = STATUSES.find((item) => item.value === report.status);
  const color = countColor(report.estimated_count);
  return (
    <div className="space-y-4 text-sm" dir="rtl">
      <div className="flex flex-wrap gap-2">
        {statusMeta && <StatusBadge status={report.status} label={statusMeta.label} color={statusMeta.color} />}
        <span className="badge" style={{ backgroundColor: color + '1a', color }}>العدد التقديري: {report.estimated_count}</span>
        {report.danger_level === 'high' && <span className="badge bg-rose-100 text-rose-700">خطورة مرتفعة</span>}
      </div>
      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4">
        <div><p className="text-xs text-slate-400 mb-1">نوع الحيوان</p><p className="font-bold text-slate-800">{animalLabel(report.animal_type, report.other_animal_type)}</p></div>
        <div><p className="text-xs text-slate-400 mb-1">درجة الخطورة</p><p className="font-bold text-slate-800">{report.danger_level === 'high' ? 'مرتفعة' : report.danger_level === 'medium' ? 'متوسطة' : 'منخفضة'}</p></div>
        <div><p className="text-xs text-slate-400 mb-1">المنطقة</p><p className="font-bold text-slate-800">{report.place_hint || 'غير محددة'}</p></div>
        <div><p className="text-xs text-slate-400 mb-1">تاريخ التسجيل</p><p className="font-bold text-slate-800">{new Date(report.submitted_at).toLocaleDateString('ar-DZ')}</p></div>
      </div>
      {report.description && <div><p className="font-bold text-slate-700 mb-1">وصف البلاغ</p><p className="leading-7 text-slate-600">{report.description}</p></div>}
      {(report.attack_occurred || report.bite_occurred || report.injury_occurred) && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800 leading-6">
          <p className="font-extrabold mb-1">تنبيه: حادث أو إصابة مبلغ عنها</p>
          <p>{report.bite_occurred ? 'وردت إفادة بحدوث عض أو خدش. ' : ''}{report.attack_occurred ? 'وردت إفادة بحدوث اعتداء. ' : ''}{report.injury_occurred ? 'وردت إفادة بوجود إصابة.' : ''}</p>
        </div>
      )}
      <p className="text-[11px] text-slate-400">الموقع المعروض تقريبي حفاظاً على خصوصية المواطنين والممتلكات.</p>
    </div>
  );
}
