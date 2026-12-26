import { useEffect, useState } from 'react';
import { MapPin, FilePlus2, FileSearch, ShieldCheck, Menu, X, PawPrint, PhoneCall, ArrowUpLeft, CheckCircle2, Home } from 'lucide-react';
import { SAFETY_MESSAGE } from '@/lib/constants';

const NAV = [
  { hash: '#/', label: 'الرئيسية', icon: Home },
  { hash: '#/map', label: 'الخريطة التفاعلية', icon: MapPin },
  { hash: '#/about', label: 'عن المنصة', icon: ShieldCheck },
  { hash: '#/report', label: 'تقديم بلاغ', icon: FilePlus2 },
  { hash: '#/track', label: 'متابعة بلاغي', icon: FileSearch },
  { hash: '#/admin', label: 'دخول المصالح', icon: ShieldCheck },
];

export function HomePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12" dir="rtl">
      <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-l from-[#073b35] via-[#0b6659] to-[#0d8270] text-white p-7 sm:p-12 mb-8 shadow-xl shadow-teal-950/10">
        <div className="absolute -left-16 -top-20 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -left-5 -top-8 h-52 w-52 rounded-full border border-white/10" />
        <div className="absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-white/5 blur-3xl" />
        <div className="relative max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50 mb-5">
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            خدمة رقمية للمواطن · بلدية إقلي
          </div>
          <div className="flex items-center gap-3 mb-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
              <PawPrint className="w-7 h-7" />
            </span>
            <span className="text-sm font-medium text-teal-100">ولاية بني عباس · الجزائر</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight mb-4">معاً من أجل أحياء أكثر أماناً</h1>
          <p className="text-teal-50/90 max-w-2xl leading-8 text-sm sm:text-base">
            منصة بلدية لاستقبال بلاغات الحيوانات الضالة والخطرة، وتحديد مواقعها على الخريطة، ومتابعة تدخل المصالح المختصة بشفافية.
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <a href="#/report" className="inline-flex items-center gap-2 rounded-xl bg-white text-teal-900 font-bold px-5 py-3.5 hover:bg-teal-50 transition shadow-lg shadow-black/10">
              <FilePlus2 className="w-5 h-5" /> تقديم بلاغ جديد
              <ArrowUpLeft className="w-4 h-4" />
            </a>
            <a href="#/map" className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/5 px-5 py-3.5 font-bold hover:bg-white/10 transition">
              <MapPin className="w-5 h-5" /> استعراض الخريطة
            </a>
          </div>
        </div>
      </section>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
        <FeatureCard icon={MapPin} title="تحديد الموقع" text="حدد موقع مشاهدة الحيوانات بالضغط على الخريطة أو باستخدام GPS هاتفك." />
        <FeatureCard icon={FileSearch} title="متابعة البلاغ" text="احتفظ برمز التتبع والرمز السري لمعرفة آخر تحديث على بلاغك." />
        <FeatureCard icon={ShieldCheck} title="خصوصية المواطن" text="رقم الهاتف اختياري، ولا تظهر معلومات الاتصال أو المواقع الدقيقة للعامة." />
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-5 items-stretch">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm">
          <div className="flex items-center gap-2 text-teal-800 mb-4">
            <CheckCircle2 className="w-5 h-5" />
            <h2 className="text-lg font-extrabold text-slate-800">كيف تعمل المنصة؟</h2>
          </div>
          <ol className="grid sm:grid-cols-2 gap-5 text-sm text-slate-600">
            <li className="flex gap-3"><Step n={1} /> <span>اختر نوع الحيوان وحدد مكانه بدقة على الخريطة.</span></li>
            <li className="flex gap-3"><Step n={2} /> <span>أضف العدد التقريبي ودرجة الخطورة والتفاصيل المتاحة.</span></li>
            <li className="flex gap-3"><Step n={3} /> <span>أرسل البلاغ واحتفظ ببيانات التتبع السرية.</span></li>
            <li className="flex gap-3"><Step n={4} /> <span>تراجع المصالح المختصة البلاغ وتوثق إجراءات المعالجة.</span></li>
          </ol>
        </section>
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
          <h2 className="font-extrabold mb-3 flex items-center gap-2">
            <PhoneCall className="w-5 h-5 text-amber-700" /> رسالة سلامة مهمة
          </h2>
          <p className="text-sm leading-7">{SAFETY_MESSAGE}</p>
          <p className="text-xs font-bold mt-3 text-amber-800">في حالات الخطر المباشر، اتصل بالجهات المختصة فوراً.</p>
        </section>
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, text }: { icon: typeof MapPin; title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md">
      <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
        <Icon className="w-5 h-5" />
      </span>
      <h3 className="font-extrabold text-slate-800 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 leading-7">{text}</p>
    </div>
  );
}

function Step({ n }: { n: number }) {
  return <span className="shrink-0 w-7 h-7 rounded-full bg-teal-100 text-teal-800 font-extrabold text-xs flex items-center justify-center">{n}</span>;
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [currentHash, setCurrentHash] = useState(window.location.hash || '#/');

  useEffect(() => {
    const syncRoute = () => {
      setCurrentHash(window.location.hash || '#/');
      setOpen(false);
    };
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  return (
    <header className="sticky top-0 z-[1000] border-b border-slate-200/80 bg-white/90 backdrop-blur-xl no-print">
      <div className="max-w-7xl mx-auto px-4 h-[76px] flex items-center justify-between gap-4">
        <a href="#/" className="flex items-center gap-3 min-w-0">
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-600 text-white shadow-lg shadow-teal-900/15">
            <PawPrint className="w-6 h-6" />
          </span>
          <span className="min-w-0">
            <span className="block font-extrabold text-slate-900 text-sm sm:text-base leading-5">بلاغات إقلي</span>
            <span className="block text-[11px] text-slate-500 mt-0.5">بلدية إقلي · ولاية بني عباس</span>
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-1">
          {NAV.map((item) => {
            const active = currentHash === item.hash;
            return (
              <a
                key={item.hash}
                href={item.hash}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${active ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            خدمة التبليغ متاحة
          </span>
        </div>

        <button className="lg:hidden flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50" onClick={() => setOpen(!open)} aria-label="القائمة" aria-expanded={open}>
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <nav className="lg:hidden border-t border-slate-100 bg-white px-4 py-3 shadow-lg">
          {NAV.map((item) => {
            const active = currentHash === item.hash || (currentHash === '#/map' && item.hash === '#/');
            return (
              <a key={item.hash} href={item.hash} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition ${active ? 'bg-teal-50 text-teal-800' : 'text-slate-700 hover:bg-slate-50'}`}>
                <item.icon className="w-4 h-4" />
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-10 no-print">
      <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400" dir="rtl">
        <p>منصة التبليغ عن الحيوانات الضالة والخطرة · بلدية إقلي · ولاية بني عباس</p>
        <p>هذه المنصة ليست بديلاً عن خدمات الطوارئ. مصادر الخرائط: OpenStreetMap، Esri.</p>
      </div>
    </footer>
  );
}
