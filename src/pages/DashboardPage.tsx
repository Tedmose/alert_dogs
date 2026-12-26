import { useEffect, useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut } from 'react-chartjs-2';
import { supabase } from '@/lib/supabase';
import { ANIMAL_TYPES, DANGER_LEVELS, STATUSES } from '@/lib/constants';
import { useAuth } from '@/lib/auth';
import AdminLoginPage from '@/pages/AdminLoginPage';
import { Spinner } from '@/components/ui';
import { LogOut, FileDown, ShieldAlert, Syringe, Layers3, Activity } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler);

interface AdminReport {
  id: string;
  tracking_code: string;
  animal_type: string;
  other_animal_type: string | null;
  estimated_count: number;
  danger_level: string;
  attack_occurred: boolean;
  bite_occurred: boolean;
  injury_occurred: boolean;
  description: string | null;
  latitude: number;
  longitude: number;
  place_hint: string | null;
  status: string;
  citizen_phone: string | null;
  submitted_at: string;
  admin_note: string | null;
}

export default function DashboardPage() {
  const { session, loading: authLoading, signOut } = useAuth();
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [animalFilter, setAnimalFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dangerFilter, setDangerFilter] = useState('all');
  const [attackOnly, setAttackOnly] = useState(false);

  useEffect(() => {
    if (!session) return;
    load();
  }, [session]);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from('reports')
      .select('*')
      .order('submitted_at', { ascending: false })
      .limit(1000);
    setLoading(false);
    if (error) return;
    setReports((data ?? []) as AdminReport[]);
  }

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (dateFrom && new Date(r.submitted_at) < new Date(dateFrom)) return false;
      if (dateTo && new Date(r.submitted_at) > new Date(dateTo + 'T23:59:59')) return false;
      if (animalFilter !== 'all' && r.animal_type !== animalFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (dangerFilter !== 'all' && r.danger_level !== dangerFilter) return false;
      if (attackOnly && !(r.attack_occurred || r.bite_occurred)) return false;
      return true;
    });
  }, [reports, dateFrom, dateTo, animalFilter, statusFilter, dangerFilter, attackOnly]);

  const stats = useMemo(() => {
    const total = filtered.length;
    const totalAnimals = filtered.reduce((sum, r) => sum + (r.status === 'rejected' ? 0 : r.estimated_count), 0);
    const byStatus = Object.fromEntries(STATUSES.map((s) => [s.value, filtered.filter((r) => r.status === s.value).length])) as Record<string, number>;
    const bites = filtered.filter((r) => r.bite_occurred).length;
    const highDanger = filtered.filter((r) => r.danger_level === 'high').length;
    const attacks = filtered.filter((r) => r.attack_occurred).length;
    return { total, totalAnimals, byStatus, bites, highDanger, attacks };
  }, [filtered]);

  const prevPeriodStats = useMemo(() => {
    const now = Date.now();
    const periodMs = 30 * 24 * 60 * 60 * 1000;
    const prev = reports.filter((r) => {
      const t = new Date(r.submitted_at).getTime();
      return t >= now - 2 * periodMs && t < now - periodMs;
    });
    return { total: prev.length, bites: prev.filter((r) => r.bite_occurred).length };
  }, [reports]);

  const zoneTable = useMemo(() => {
    const zones = new Map<string, { reports: number; animals: number; dangerous: number; bites: number; lastAt: string }>();
    filtered.filter((r) => r.status !== 'rejected').forEach((r) => {
      const zone = r.place_hint?.split(' ').slice(0, 2).join(' ').trim() || 'غير محدد';
      const entry = zones.get(zone) ?? { reports: 0, animals: 0, dangerous: 0, bites: 0, lastAt: r.submitted_at };
      entry.reports += 1;
      entry.animals += r.estimated_count;
      if (r.danger_level === 'high') entry.dangerous += 1;
      if (r.bite_occurred) entry.bites += 1;
      if (new Date(r.submitted_at) > new Date(entry.lastAt)) entry.lastAt = r.submitted_at;
      zones.set(zone, entry);
    });
    return [...zones.entries()]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.bites * 10 + b.dangerous * 5 + b.reports - (a.bites * 10 + a.dangerous * 5 + a.reports))
      .slice(0, 10);
  }, [filtered]);

  if (authLoading) return <Spinner text="جارٍ التحقق من الجلسة..." />;
  if (!session) return <AdminLoginPage />;

  const animalLabels = ANIMAL_TYPES.map((a) => a.label);
  const animalCounts = ANIMAL_TYPES.map((a) => filtered.filter((r) => r.animal_type === a.value).length);

  const dailyData = useMemo(() => {
    const days: string[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      days.push(d);
    }
    const newPerDay = days.map((d) => filtered.filter((r) => r.submitted_at.slice(0, 10) === d && r.status === 'new').length);
    const resolvedPerDay = days.map((d) => filtered.filter((r) => r.submitted_at.slice(0, 10) === d && (r.status === 'resolved' || r.status === 'in_progress')).length);
    return { days, newPerDay, resolvedPerDay };
  }, [filtered]);

  const chartFont = { family: 'Cairo, sans-serif' };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">لوحة تحكم بلدية إقلي</h1>
          <p className="text-sm text-slate-500">مرحباً، {session.user.email}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary !min-h-[40px] text-sm" onClick={() => window.print()}>
            <FileDown className="w-4 h-4" /> طباعة / PDF
          </button>
          <button className="btn-secondary !min-h-[40px] text-sm" onClick={signOut}>
            <LogOut className="w-4 h-4" /> خروج
          </button>
        </div>
      </div>

      {/* filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="label text-xs">من تاريخ</label>
            <input type="date" className="input !min-h-[40px] text-sm" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div>
            <label className="label text-xs">إلى تاريخ</label>
            <input type="date" className="input !min-h-[40px] text-sm" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div>
            <label className="label text-xs">نوع الحيوان</label>
            <select className="input !min-h-[40px] text-sm" value={animalFilter} onChange={(e) => setAnimalFilter(e.target.value)}>
              <option value="all">الكل</option>
              {ANIMAL_TYPES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-xs">الحالة</label>
            <select className="input !min-h-[40px] text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">الكل</option>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-xs">الخطورة</label>
            <select className="input !min-h-[40px] text-sm" value={dangerFilter} onChange={(e) => setDangerFilter(e.target.value)}>
              <option value="all">الكل</option>
              {DANGER_LEVELS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm self-end pb-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-teal-700" checked={attackOnly} onChange={(e) => setAttackOnly(e.target.checked)} />
            بلاغات مع اعتداء / عض
          </label>
        </div>
      </div>

      {loading ? (
        <Spinner text="جارٍ تحميل البيانات..." />
      ) : (
        <>
          {/* stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <StatCard icon={Activity} label="إجمالي البلاغات" value={stats.total} sub={`الفترة السابقة: ${prevPeriodStats.total}`} />
            <StatCard icon={Layers3} label="الحيوانات المقدرة" value={stats.totalAnimals} accent="text-orange-600" />
            <StatCard icon={Syringe} label="حالات العض والخدش" value={stats.bites} accent="text-red-600" sub={`الفترة السابقة: ${prevPeriodStats.bites}`} />
            <StatCard icon={ShieldAlert} label="خطورة مرتفعة" value={stats.highDanger} accent="text-red-700" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
            {STATUSES.map((s) => (
              <div key={s.value} className="card !p-4 text-center">
                <p className="text-2xl font-extrabold" style={{ color: s.color }}>{stats.byStatus[s.value] ?? 0}</p>
                <p className="text-xs text-slate-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>

          {/* charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            <div className="card">
              <h3 className="font-bold text-slate-700 mb-3">توزيع البلاغات حسب نوع الحيوان</h3>
              <Bar
                data={{
                  labels: animalLabels,
                  datasets: [{ label: 'عدد البلاغات', data: animalCounts, backgroundColor: '#0f766e' }],
                }}
                options={{ responsive: true, plugins: { legend: { display: false }, tooltip: { titleFont: chartFont, bodyFont: chartFont } }, scales: { x: { ticks: { font: chartFont } }, y: { ticks: { font: chartFont, precision: 0 } } } }}
              />
            </div>
            <div className="card">
              <h3 className="font-bold text-slate-700 mb-3">تطور البلاغات اليومية (14 يوماً)</h3>
              <Line
                data={{
                  labels: dailyData.days.map((d) => d.slice(5)),
                  datasets: [
                    { label: 'جديد', data: dailyData.newPerDay, borderColor: '#2563eb', backgroundColor: '#2563eb22', fill: true, tension: 0.3 },
                    { label: 'قيد المعالجة / معالج', data: dailyData.resolvedPerDay, borderColor: '#16a34a', backgroundColor: '#16a34a22', fill: true, tension: 0.3 },
                  ],
                }}
                options={{ responsive: true, plugins: { legend: { labels: { font: chartFont } } }, scales: { y: { ticks: { precision: 0, font: chartFont } }, x: { ticks: { font: chartFont } } } }}
              />
            </div>
            <div className="card">
              <h3 className="font-bold text-slate-700 mb-3">توزيع الحالات حسب درجة الخطورة</h3>
              <Doughnut
                data={{
                  labels: DANGER_LEVELS.map((d) => d.label),
                  datasets: [{ data: DANGER_LEVELS.map((d) => filtered.filter((r) => r.danger_level === d.value).length), backgroundColor: DANGER_LEVELS.map((d) => d.color) }],
                }}
                options={{ responsive: true, plugins: { legend: { position: 'bottom', labels: { font: chartFont } } } }}
              />
            </div>
            <div className="card">
              <h3 className="font-bold text-slate-700 mb-3">تطور حالات العض والاعتداء</h3>
              <Line
                data={{
                  labels: dailyData.days.map((d) => d.slice(5)),
                  datasets: [
                    { label: 'عض / خدش', data: dailyData.days.map((d) => filtered.filter((r) => r.bite_occurred && r.submitted_at.slice(0, 10) === d).length), borderColor: '#dc2626', backgroundColor: '#dc262622', fill: true, tension: 0.3 },
                    { label: 'اعتداء', data: dailyData.days.map((d) => filtered.filter((r) => r.attack_occurred && r.submitted_at.slice(0, 10) === d).length), borderColor: '#ea580c', backgroundColor: '#ea580c22', fill: true, tension: 0.3 },
                  ],
                }}
                options={{ responsive: true, plugins: { legend: { labels: { font: chartFont } } }, scales: { y: { ticks: { precision: 0, font: chartFont } }, x: { ticks: { font: chartFont } } } }}
              />
            </div>
          </div>

          {/* dangerous zones table */}
          <div className="card mb-6 overflow-x-auto">
            <h3 className="font-bold text-slate-700 mb-3">المناطق الأكثر خطورة</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-500 border-b border-slate-200 text-xs">
                  <th className="text-right pb-2 px-2">المنطقة</th>
                  <th className="text-right pb-2 px-2">البلاغات</th>
                  <th className="text-right pb-2 px-2">الحيوانات المقدرة</th>
                  <th className="text-right pb-2 px-2">حالات خطيرة</th>
                  <th className="text-right pb-2 px-2">حالات عض</th>
                  <th className="text-right pb-2 px-2">آخر بلاغ</th>
                  <th className="text-right pb-2 px-2">مستوى الخطورة</th>
                </tr>
              </thead>
              <tbody>
                {zoneTable.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-6 text-slate-400">لا توجد بيانات في الفترة المحددة</td></tr>
                )}
                {zoneTable.map((z, i) => {
                  const level = z.bites > 0 || z.dangerous > 1 ? 'مرتفع' : z.reports >= 3 ? 'متوسط' : 'منخفض';
                  const levelColor = level === 'مرتفع' ? '#dc2626' : level === 'متوسط' ? '#ea580c' : '#16a34a';
                  return (
                    <tr key={z.name} className={`border-b border-slate-50 ${i % 2 ? 'bg-slate-50/50' : ''}`}>
                      <td className="py-2 px-2 font-medium">{z.name}</td>
                      <td className="py-2 px-2">{z.reports}</td>
                      <td className="py-2 px-2">{z.animals}</td>
                      <td className="py-2 px-2">{z.dangerous}</td>
                      <td className="py-2 px-2">{z.bites}</td>
                      <td className="py-2 px-2 text-xs text-slate-500">{new Date(z.lastAt).toLocaleDateString('ar-DZ')}</td>
                      <td className="py-2 px-2"><span className="badge" style={{ backgroundColor: levelColor + '1a', color: levelColor }}>{level}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* reports management table */}
          <ReportsAdminTable reports={filtered} onChanged={load} />
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, accent = 'text-teal-700' }: { icon: typeof Activity; label: string; value: number; sub?: string; accent?: string }) {
  return (
    <div className="card !p-4 flex items-center gap-3">
      <div className={`w-11 h-11 rounded-lg bg-slate-50 flex items-center justify-center ${accent}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-2xl font-extrabold text-slate-800">{value.toLocaleString('ar-DZ')}</p>
        <p className="text-xs text-slate-500">{label}{sub ? ` · ${sub}` : ''}</p>
      </div>
    </div>
  );
}

function ReportsAdminTable({ reports, onChanged }: { reports: AdminReport[]; onChanged: () => void }) {
  const [selectedReport, setSelectedReport] = useState<AdminReport | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 15;

  const visible = useMemo(() => {
    const s = search.trim().toLowerCase();
    const base = s
      ? reports.filter((r) => r.tracking_code.toLowerCase().includes(s) || (r.place_hint ?? '').toLowerCase().includes(s) || (r.description ?? '').toLowerCase().includes(s))
      : reports;
    return base.slice(page * pageSize, (page + 1) * pageSize);
  }, [reports, search, page]);

  useEffect(() => setPage(0), [search]);

  const statusMeta = (s: string) => STATUSES.find((x) => x.value === s);

  return (
    <div className="card">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h3 className="font-bold text-slate-700">إدارة البلاغات ({reports.length})</h3>
        <input className="input !min-h-[40px] !w-64 text-sm" placeholder="بحث برقم البلاغ أو المكان..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-slate-500 border-b border-slate-200 text-xs">
              <th className="text-right pb-2 px-2">الرقم</th>
              <th className="text-right pb-2 px-2">الحيوان</th>
              <th className="text-right pb-2 px-2">العدد</th>
              <th className="text-right pb-2 px-2">الخطورة</th>
              <th className="text-right pb-2 px-2">الحالة</th>
              <th className="text-right pb-2 px-2">المكان</th>
              <th className="text-right pb-2 px-2">التاريخ</th>
              <th className="text-right pb-2 px-2"></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const sm = statusMeta(r.status);
              const animal = ANIMAL_TYPES.find((a) => a.value === r.animal_type);
              return (
                <tr key={r.id} className="border-b border-slate-50 hover:bg-slate-50/60">
                  <td className="py-2 px-2 font-mono text-xs" dir="ltr">{r.tracking_code}</td>
                  <td className="py-2 px-2">{r.other_animal_type || animal?.label}</td>
                  <td className="py-2 px-2">{r.estimated_count}</td>
                  <td className="py-2 px-2">
                    <span className="badge" style={{
                      backgroundColor: (DANGER_LEVELS.find((d) => d.value === r.danger_level)?.color ?? '#6b7280') + '1a',
                      color: DANGER_LEVELS.find((d) => d.value === r.danger_level)?.color ?? '#6b7280',
                    }}>
                      {DANGER_LEVELS.find((d) => d.value === r.danger_level)?.label}
                    </span>
                  </td>
                  <td className="py-2 px-2">{sm && <span className="badge" style={{ backgroundColor: sm.color + '1a', color: sm.color }}>{sm.label}</span>}</td>
                  <td className="py-2 px-2 text-xs text-slate-500 max-w-[140px] truncate">{r.place_hint}</td>
                  <td className="py-2 px-2 text-xs text-slate-500">{new Date(r.submitted_at).toLocaleDateString('ar-DZ')}</td>
                  <td className="py-2 px-2">
                    <button className="text-teal-700 font-semibold text-xs hover:underline" onClick={() => setSelectedReport(r)}>إدارة</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between mt-3 text-sm">
        <button className="btn-secondary !min-h-[36px] !px-3 text-xs" disabled={page === 0} onClick={() => setPage(page - 1)}>السابق</button>
        <span className="text-slate-400 text-xs">صفحة {page + 1}</span>
        <button className="btn-secondary !min-h-[36px] !px-3 text-xs" disabled={(page + 1) * pageSize >= reports.length} onClick={() => setPage(page + 1)}>التالي</button>
      </div>

      {selectedReport && (
        <ReportManageModal report={selectedReport} onClose={() => setSelectedReport(null)} onChanged={onChanged} />
      )}
    </div>
  );
}

function ReportManageModal({ report, onClose, onChanged }: { report: AdminReport; onClose: () => void; onChanged: () => void }) {
  const [status, setStatus] = useState(report.status);
  const [adminNote, setAdminNote] = useState(report.admin_note ?? '');
  const [rejectionReason, setRejectionReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (status === 'rejected' && !rejectionReason.trim()) {
      setError('يرجى كتابة سبب الرفض.');
      return;
    }
    setSaving(true);
    setError(null);
    const patch: Record<string, unknown> = {
      status,
      admin_note: adminNote.trim() || null,
      updated_at: new Date().toISOString(),
    };
    if (status === 'rejected') patch.rejection_reason = rejectionReason.trim();
    if (status === 'resolved') patch.resolved_at = new Date().toISOString();
    if (report.status === 'new' && status !== 'new') patch.reviewed_at = new Date().toISOString();

    const { error: updError } = await supabase.from('reports').update(patch).eq('id', report.id);
    if (updError) {
      setError('تعذّر حفظ التغييرات. تحقق من صلاحياتك وأعد المحاولة.');
      setSaving(false);
      return;
    }
    await supabase.from('report_events').insert({
      report_id: report.id,
      event_type: `status_${status}`,
      details: { from: report.status, to: status, note: adminNote.trim() || null },
    });
    setSaving(false);
    onChanged();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-xl" dir="rtl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-800">إدارة البلاغ <span dir="ltr" className="font-mono text-sm">{report.tracking_code}</span></h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-500">✕</button>
        </div>

        <div className="space-y-2 text-sm mb-4 rounded-lg bg-slate-50 p-3">
          <p><span className="text-slate-500">الحيوان:</span> {report.other_animal_type || ANIMAL_TYPES.find((a) => a.value === report.animal_type)?.label}</p>
          <p><span className="text-slate-500">العدد:</span> {report.estimated_count} · <span className="text-slate-500">الخطورة:</span> {DANGER_LEVELS.find((d) => d.value === report.danger_level)?.label}</p>
          {report.place_hint && <p><span className="text-slate-500">المكان:</span> {report.place_hint}</p>}
          {report.description && <p className="text-slate-600">{report.description}</p>}
          <p dir="ltr" className="text-xs text-slate-400">{report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}</p>
          {report.citizen_phone && <p><span className="text-slate-500">هاتف المبلّغ:</span> <span dir="ltr">{report.citizen_phone}</span></p>}
        </div>

        <div className="space-y-3">
          <div>
            <label className="label">الحالة</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          {status === 'rejected' && (
            <div>
              <label className="label">سبب الرفض *</label>
              <textarea className="input min-h-[70px]" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} />
            </div>
          )}
          <div>
            <label className="label">ملاحظة إدارية (تظهر للمواطن في المتابعة)</label>
            <textarea className="input min-h-[70px]" value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
          </div>
          {error && <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 p-3 text-sm">{error}</div>}
          <button className="btn-primary w-full" onClick={save} disabled={saving}>
            {saving ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
          </button>
        </div>
      </div>
    </div>
  );
}
