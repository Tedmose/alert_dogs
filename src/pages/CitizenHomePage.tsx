import {
  ArrowLeft,
  FilePlus2,
  FileSearch,
  MapPinned,
  PawPrint,
  ShieldCheck,
  Crosshair,
} from 'lucide-react';
import { SAFETY_MESSAGE } from '@/lib/constants';

const SERVICES = [
  {
    href: '#/report',
    title: 'تقديم بلاغ جديد',
    description: 'أخبرنا بنوع الحيوان ومكان مشاهدته، مع إمكانية إرفاق صورة.',
    action: 'ابدأ التبليغ',
    icon: FilePlus2,
    primary: true,
  },
  {
    href: '#/track',
    title: 'متابعة بلاغي',
    description: 'استخدم رمز التتبع والرمز السري لمعرفة آخر حالة لبلاغك.',
    action: 'متابعة الحالة',
    icon: FileSearch,
  },
  {
    href: '#/map',
    title: 'مشاهدة الخريطة',
    description: 'اطلع على البلاغات المنشورة في مختلف مناطق بلدية إقلي.',
    action: 'فتح الخريطة',
    icon: MapPinned,
  },
];

const HOW_IT_WORKS = [
  { icon: PawPrint, title: 'اختر الحيوان', description: 'حدد نوع الحيوان الذي شاهدته.' },
  { icon: Crosshair, title: 'حدد المكان', description: 'استعمل GPS أو اختر المكان على الخريطة.' },
  { icon: FilePlus2, title: 'أرسل البلاغ', description: 'أضف التفاصيل المتوفرة واحتفظ برمز المتابعة.' },
];

export default function CitizenHomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:py-12" dir="rtl">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-l from-[#073b35] via-[#0b6659] to-[#0d8270] px-6 py-8 text-white shadow-xl shadow-teal-950/10 sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -left-14 -top-16 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-white/5 blur-3xl" />
        <div className="relative max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-teal-50">
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            خدمة بلدية إقلي · ولاية بني عباس
          </div>
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
            <PawPrint className="h-8 w-8" />
          </div>
          <h1 className="mb-4 text-3xl font-extrabold leading-tight sm:text-5xl">
            شاهدت حيواناً ضالاً أو خطراً؟
            <span className="mt-2 block text-teal-100">أبلغنا لنصل إلى المكان.</span>
          </h1>
          <p className="max-w-2xl text-sm leading-8 text-teal-50/90 sm:text-base">
            ساعد مصالح البلدية على تحديد أماكن وجود الحيوانات والتعامل مع البلاغات. إرسال البلاغ مجاني ولا يتطلب إنشاء حساب.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a href="#/report" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-6 py-3 font-extrabold text-teal-900 shadow-lg transition hover:bg-teal-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <FilePlus2 className="h-5 w-5" />
              أبلغ الآن
              <ArrowLeft className="h-4 w-4" />
            </a>
            <a href="#/track" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/30 bg-white/5 px-5 py-3 font-bold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <FileSearch className="h-5 w-5" />
              لديّ بلاغ سابق
            </a>
          </div>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-teal-100">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> لا يلزم إنشاء حساب</span>
            <span>رقم الهاتف اختياري</span>
            <span>يمكنك حفظ التقدم والعودة لاحقاً</span>
          </div>
        </div>
      </section>

      <section className="mt-9" aria-labelledby="services-title">
        <div className="mb-4">
          <h2 id="services-title" className="text-xl font-extrabold text-slate-900">ماذا تريد أن تفعل؟</h2>
          <p className="mt-1 text-sm text-slate-500">اختر الخدمة المطلوبة مباشرة.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {SERVICES.map(({ href, title, description, action, icon: Icon, primary }) => (
            <a
              key={href}
              href={href}
              className={`group flex min-h-52 flex-col rounded-2xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 ${
                primary ? 'border-teal-300 bg-teal-50/70' : 'border-slate-200 bg-white'
              }`}
            >
              <span className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
                primary ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-700'
              }`}>
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-7 text-slate-500">{description}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-extrabold text-teal-800">
                {action}
                <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" />
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="mt-9 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="steps-title">
        <div className="mb-5">
          <h2 id="steps-title" className="text-lg font-extrabold text-slate-900">التبليغ سهل في ثلاث خطوات</h2>
          <p className="mt-1 text-sm text-slate-500">أدخل المعلومات المتوفرة لديك فقط، ولا تقترب من الحيوان لالتقاط صورة.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {HOW_IT_WORKS.map(({ icon: Icon, title, description }, index) => (
            <div key={title} className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-teal-700">الخطوة {index + 1}</p>
                <h3 className="mt-1 font-extrabold text-slate-800">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950" aria-labelledby="safety-title">
        <h2 id="safety-title" className="mb-2 flex items-center gap-2 font-extrabold">
          <ShieldCheck className="h-5 w-5 text-amber-700" />
          تنبيه للسلامة
        </h2>
        <p className="text-sm leading-7">{SAFETY_MESSAGE}</p>
        <p className="mt-2 text-xs font-bold text-amber-800">لا تحاول الإمساك بالحيوان أو ملاحقته من أجل تحديد موقعه أو تصويره.</p>
      </section>
    </div>
  );
}
