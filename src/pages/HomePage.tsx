import { useState } from 'react';
import { MapPin, FilePlus2, FileSearch, ShieldCheck, Menu, X, PawPrint, PhoneCall } from 'lucide-react';
import { SAFETY_MESSAGE } from '@/lib/constants';

const NAV = [
  { hash: '#/', label: 'الخريطة', icon: MapPin },
  { hash: '#/report', label: 'تقديم بلاغ', icon: FilePlus2 },
  { hash: '#/track', label: 'متابعة بلاغي', icon: FileSearch },
  { hash: '#/admin', label: 'دخول المشرفين', icon: ShieldCheck },
];

export function HomePage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8" dir="rtl">
      <div className="rounded-2xl bg-gradient-to-l from-teal-800 to-teal-600 text-white p-8 sm:p-12 mb-8">
        <div className="flex items-center gap-3 mb-4">
          <PawPrint className="w-10 h-10" />
          <span className="text-sm font-medium opacity-80">بلدية إقلي · ولاية بني عباس · الجزائر</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold leading-snug mb-3">منصة التبليغ عن الحيوانات الضالة والخطرة</h1>
        <p className="text-teal-50 max-w-2xl leading-relaxed">
          بلّغ عن أماكن وجود الحيوانات الضالة أو الخطرة، وحدد موقعها على الخريطة بدقة، وساعد مصالح البلدية على التدخل السريع. الخدمة مجانية ولا تتطلب إنشاء حساب.
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <a href="#/report" className="inline-flex items-center gap-2 rounded-lg bg-white text-teal-800 font-bold px-6 py-3 hover:bg-teal-50 transition">
            <FilePlus2 className="w-5 h-5" /> تقديم بلاغ جديد
          </a>
          <a href="#/" className="inline-flex items-center gap-2 rounded-lg border border-white/40 px-6 py-3 font-bold hover:bg-white/10 transition">
            <MapPin className="w-5 h-5" /> استعراض الخريطة
          </a>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <FeatureCard icon={MapPin} title="تحديد دقيق للموقع" text="حدد موقع الحيوانات بضغطة واحدة على الخريطة أو عبر GPS هاتفك مباشرة." />
        <FeatureCard icon={FileSearch} title="متابعة شفافة" text="تابع حالة بلاغك برمز تتبع سري حتى معالجته من طرف مصالح البلدية." />
        <FeatureCard icon={ShieldCheck} title="حماية الخصوصية" text="لا نطلب حساباً ولا بيانات شخصية. رقم الهاتف اختياري ولا يُعرض للعامة أبداً." />
      </div>

      <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-900 leading-relaxed mb-8">
        <h2 className="font-bold mb-2 flex items-center gap-2">
          <PhoneCall className="w-5 h-5" /> رسالة سلامة مهمة
        </h2>
        <p className="text-sm">{SAFETY_MESSAGE}</p>
        <p className="text-sm font-bold mt-2">في حالات الخطر المباشر، اتصل بوحدات الدرك أو الحماية المدنية فوراً.</p>
      </div>

      <h2 className="text-xl font-bold text-slate-800 mb-4">كيف تبلغ؟</h2>
      <ol className="space-y-3 text-sm text-slate-600 mb-8">
        <li className="flex gap-3"><Step n={1} /> اختر نوع الحيوان وحدد الموقع على الخريطة أو عبر GPS.</li>
        <li className="flex gap-3"><Step n={2} /> أضف التفاصيل: العدد التقريبي، درجة الخطورة، وأي صورة إن أمكن.</li>
        <li className="flex gap-3"><Step n={3} /> أرسل البلاغ واحتفظ برمز التتبع السري لمتابعته لاحقاً.</li>
        <li className="flex gap-3"><Step n={4} /> تتولى مصالح البلدية مراجعة البلاغ وتنظيم التدخل المناسب.</li>
      </ol>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, text }: { icon: typeof MapPin; title: string; text: string }) {
  return (
    <div className="card">
      <Icon className="w-8 h-8 text-teal-700 mb-2" />
      <h3 className="font-bold text-slate-800 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed">{text}</p>
    </div>
  );
}

function Step({ n }: { n: number }) {
  return <span className="shrink-0 w-6 h-6 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center mt-0.5">{n}</span>;
}

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-[1000] bg-white/95 backdrop-blur border-b border-slate-200 no-print">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <a href="#/" className="flex items-center gap-2 font-extrabold text-slate-800">
          <span className="w-9 h-9 rounded-lg bg-teal-700 text-white flex items-center justify-center">
            <PawPrint className="w-5 h-5" />
          </span>
          <span className="text-sm sm:text-base">تبليغ الحيوانات الضالة · إقلي</span>
        </a>
        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((item) => (
            <a key={item.hash} href={item.hash} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-teal-800 transition">
              <item.icon className="w-4 h-4" />
              {item.label}
            </a>
          ))}
        </nav>
        <button className="md:hidden p-2 text-slate-600" onClick={() => setOpen(!open)} aria-label="القائمة" aria-expanded={open}>
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>
      {open && (
        <nav className="md:hidden border-t border-slate-100 bg-white px-4 py-2">
          {NAV.map((item) => (
            <a key={item.hash} href={item.hash} onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">
              <item.icon className="w-4 h-4 text-teal-700" />
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-8 no-print">
      <div className="max-w-6xl mx-auto px-4 py-6 text-center text-xs text-slate-400" dir="rtl">
        <p>منصة التبليغ عن الحيوانات الضالة والخطرة · بلدية إقلي · ولاية بني عباس</p>
        <p className="mt-1">هذه المنصة ليست بديلاً عن خدمات الطوارئ. مصادر الخرائط: OpenStreetMap، Esri.</p>
      </div>
    </footer>
  );
}
