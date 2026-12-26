import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { supabase, deviceSourceHash } from '@/lib/supabase';
import { ANIMAL_TYPES, DANGER_LEVELS } from '@/lib/constants';
import { SafetyNotice } from '@/components/ui';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crosshair,
  FileText,
  MapPin,
  Printer,
  Save,
  Send,
  AlertTriangle,
  Share2,
  ShieldCheck,
} from 'lucide-react';

const MapView = lazy(() => import('@/components/MapView'));

interface FormState {
  animal_type: 'dogs' | 'boar' | 'wolf_jackal' | 'reptiles' | 'other' | '';
  other_animal_type: string;
  estimated_count: string;
  danger_level: 'low' | 'medium' | 'high' | '';
  attack_occurred: boolean;
  bite_occurred: boolean;
  injury_occurred: boolean;
  description: string;
  place_hint: string;
  phone: string;
  latitude: number | null;
  longitude: number | null;
  images: File[];
}

const initialState: FormState = {
  animal_type: '',
  other_animal_type: '',
  estimated_count: '',
  danger_level: '',
  attack_occurred: false,
  bite_occurred: false,
  injury_occurred: false,
  description: '',
  place_hint: '',
  phone: '',
  latitude: null,
  longitude: null,
  images: [],
};

type SubmissionResult = {
  ok: boolean;
  tracking_code?: string;
  tracking_secret?: string;
  submitted_at?: string;
  error?: string;
};

type DraftPayload = Omit<FormState, 'phone' | 'images'>;

const ERROR_MESSAGES: Record<string, string> = {
  invalid_animal_type: 'نوع الحيوان غير صالح.',
  missing_other_type: 'يرجى كتابة نوع الحيوان عند اختيار "حيوانات أخرى".',
  invalid_count: 'يرجى إدخال عدد تقريبي صحيح للحيوانات (بين 1 و500).',
  invalid_danger_level: 'يرجى اختيار درجة الخطورة.',
  invalid_location: 'يرجى تحديد موقع البلاغ على الخريطة أولاً.',
  rate_limited: 'لقد أرسلت عدداً كبيراً من البلاغات خلال ساعة. يرجى الانتظار قليلاً قبل إعادة المحاولة.',
  network: 'تعذّر الاتصال بالخادم. حُفظت مسودتك على هذا الجهاز. تحقق من الإنترنت ثم أعد الإرسال.',
  server: 'حدث خطأ غير متوقع. حاول مرة أخرى.',
};

const ANIMAL_ICONS: Record<Exclude<FormState['animal_type'], ''>, string> = {
  dogs: '🐕',
  boar: '🐗',
  wolf_jackal: '🐺',
  reptiles: '🦂',
  other: '🐾',
};

const STEP_LABELS = ['نوع الحيوان', 'الموقع', 'تفاصيل البلاغ'];

function toDraftPayload(form: FormState): DraftPayload {
  return {
    animal_type: form.animal_type,
    other_animal_type: form.other_animal_type,
    estimated_count: form.estimated_count,
    danger_level: form.danger_level,
    attack_occurred: form.attack_occurred,
    bite_occurred: form.bite_occurred,
    injury_occurred: form.injury_occurred,
    description: form.description,
    place_hint: form.place_hint,
    latitude: form.latitude,
    longitude: form.longitude,
  };
}

function persistDraft(form: FormState) {
  try {
    localStorage.setItem(
      'iqqli_draft',
      JSON.stringify({ savedAt: new Date().toISOString(), payload: toDraftPayload(form) }),
    );
  } catch {
    // Storage may be disabled or full; submitting the report must still work.
  }
}

async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob && blob.size <= 5 * 1024 * 1024) resolve(blob);
        else reject(new Error('compress_failed'));
      },
      'image/jpeg',
      0.8,
    );
  });
}

export default function ReportSubmissionPage() {
  const [form, setForm] = useState<FormState>(initialState);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [draftReady, setDraftReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [receiptMessage, setReceiptMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mapKindRef = useRef<'street' | 'satellite'>('street');

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    try {
      const raw = localStorage.getItem('iqqli_draft');
      if (raw) {
        const saved = JSON.parse(raw)?.payload as Record<string, unknown> | undefined;
        if (saved && typeof saved === 'object') {
          const animalType = ANIMAL_TYPES.some((animal) => animal.value === saved.animal_type)
            ? (saved.animal_type as FormState['animal_type'])
            : '';
          const dangerLevel = DANGER_LEVELS.some((level) => level.value === saved.danger_level)
            ? (saved.danger_level as FormState['danger_level'])
            : '';
          setForm({
            ...initialState,
            animal_type: animalType,
            other_animal_type: typeof saved.other_animal_type === 'string' ? saved.other_animal_type : '',
            estimated_count:
              typeof saved.estimated_count === 'string'
                ? saved.estimated_count
                : typeof saved.estimated_count === 'number'
                  ? String(saved.estimated_count)
                  : '',
            danger_level: dangerLevel,
            attack_occurred: saved.attack_occurred === true,
            bite_occurred: saved.bite_occurred === true,
            injury_occurred: saved.injury_occurred === true,
            description: typeof saved.description === 'string' ? saved.description : '',
            place_hint: typeof saved.place_hint === 'string' ? saved.place_hint : '',
            latitude: typeof saved.latitude === 'number' && Number.isFinite(saved.latitude) ? saved.latitude : null,
            longitude: typeof saved.longitude === 'number' && Number.isFinite(saved.longitude) ? saved.longitude : null,
            // Contact details and image files are deliberately not restored from local storage.
            phone: '',
            images: [],
          });
          setDraftRestored(true);
        }
      }
    } catch {
      try {
        localStorage.removeItem('iqqli_draft');
      } catch {
        // Ignore unavailable browser storage.
      }
    } finally {
      setDraftReady(true);
    }
  }, []);

  useEffect(() => {
    if (!draftReady || result) return;

    const hasDraft = Boolean(
      form.animal_type ||
      form.other_animal_type.trim() ||
      form.estimated_count.trim() ||
      form.danger_level ||
      form.attack_occurred ||
      form.bite_occurred ||
      form.injury_occurred ||
      form.description.trim() ||
      form.place_hint.trim() ||
      form.latitude !== null ||
      form.longitude !== null,
    );

    if (hasDraft) {
      persistDraft(form);
    } else {
      try {
        localStorage.removeItem('iqqli_draft');
      } catch {
        // Ignore unavailable browser storage.
      }
    }
  }, [form, draftReady, result]);

  function useGps() {
    if (!('geolocation' in navigator)) {
      setFormError('خدمة تحديد الموقع غير متوفرة في هذا الجهاز. حدد الموقع بالضغط على الخريطة.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((current) => ({
          ...current,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }));
        setFormError(null);
        setGpsLoading(false);
      },
      () => {
        setFormError('تعذّر تحديد موقعك. تأكد من تفعيل خدمة GPS أو حدد الموقع بالضغط على الخريطة.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  }

  function onMapClick(latitude: number, longitude: number) {
    setForm((current) => ({ ...current, latitude, longitude }));
    setFormError(null);
  }

  function validateStep(targetStep: 1 | 2 | 3): string | null {
    if (targetStep === 1) {
      if (!form.animal_type) return 'يرجى اختيار نوع الحيوان للمتابعة.';
      if (form.animal_type === 'other' && !form.other_animal_type.trim()) {
        return 'يرجى كتابة نوع الحيوان عند اختيار "حيوانات أخرى".';
      }
    }
    if (targetStep === 2 && (form.latitude === null || form.longitude === null)) {
      return 'حدد مكان مشاهدة الحيوان باستخدام GPS أو بالنقر على الخريطة.';
    }
    if (targetStep === 3) {
      const count = Number(form.estimated_count);
      if (!Number.isInteger(count) || count < 1 || count > 500) {
        return 'أدخل العدد التقريبي للحيوانات، من 1 إلى 500.';
      }
      if (!form.danger_level) return 'اختر درجة الخطورة للمتابعة.';
      if (form.images.length > 3) return 'يمكن إرفاق 3 صور كحد أقصى.';
    }
    return null;
  }

  function goNext() {
    const error = validateStep(step);
    if (error) {
      setFormError(error);
      return;
    }
    setFormError(null);
    if (step === 1) setStep(2);
    if (step === 2) setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBack() {
    setFormError(null);
    if (step === 3) setStep(2);
    if (step === 2) setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function discardDraft() {
    setForm(initialState);
    setStep(1);
    setFormError(null);
    setDraftRestored(false);
    try {
      localStorage.removeItem('iqqli_draft');
    } catch {
      // Ignore unavailable browser storage.
    }
  }

  async function submit() {
    setFormError(null);
    const validationError = validateStep(1) || validateStep(2) || validateStep(3);
    if (validationError) {
      setFormError(validationError);
      if (validateStep(1)) setStep(1);
      else if (validateStep(2)) setStep(2);
      else setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('submit_report', {
        p_animal_type: form.animal_type,
        p_other_animal_type: form.animal_type === 'other' ? form.other_animal_type.trim() : null,
        p_estimated_count: Number(form.estimated_count),
        p_danger_level: form.danger_level,
        p_attack: form.attack_occurred,
        p_bite: form.bite_occurred,
        p_injury: form.injury_occurred,
        p_description: form.description.trim() || null,
        p_latitude: form.latitude,
        p_longitude: form.longitude,
        p_place_hint: form.place_hint.trim() || null,
        p_zone_id: null,
        p_phone: form.phone.trim() || null,
        p_source_hash: deviceSourceHash(),
      });
      if (rpcError || !data || data.error) {
        const message = rpcError?.message?.toLowerCase() ?? '';
        const networkFailure = ['fetch', 'network', 'connection', 'load failed', 'offline'].some((term) => message.includes(term));
        showFailure(data?.error ?? (networkFailure ? 'network' : 'server'));
        return;
      }

      if (form.images.length > 0 && data.tracking_code) {
        try {
          const lookup = await supabase
            .from('reports')
            .select('id')
            .eq('tracking_code', data.tracking_code)
            .maybeSingle();
          if (lookup.data?.id) {
            for (const image of form.images) {
              try {
                const blob = await compressImage(image);
                const path = `${lookup.data.id}/${crypto.randomUUID()}.jpg`;
                const upload = await supabase.storage.from('report-media').upload(path, blob, {
                  contentType: 'image/jpeg',
                  upsert: false,
                });
                if (!upload.error) {
                  await supabase.from('report_media').insert({
                    report_id: lookup.data.id,
                    storage_path: path,
                    mime_type: 'image/jpeg',
                    size_bytes: blob.size,
                  });
                }
              } catch {
                // A failed photo must not block the report itself.
              }
            }
          }
        } catch {
          // The report was already accepted; a media lookup failure must not invite a duplicate submission.
        }
      }

      setResult({
        ok: true,
        tracking_code: data.tracking_code,
        tracking_secret: data.tracking_secret,
        submitted_at: data.submitted_at,
      });
      setForm(initialState);
      setDraftRestored(false);
      try {
        localStorage.removeItem('iqqli_draft');
      } catch {
        // The report has already been accepted; storage cleanup is best effort.
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      showFailure('network');
    } finally {
      setSubmitting(false);
    }
  }

  function showFailure(key: string) {
    setFormError(ERROR_MESSAGES[key] ?? ERROR_MESSAGES.server);
    if (key === 'network') persistDraft(form);
  }

  async function copyReceipt() {
    const receipt = `رمز التتبع: ${result?.tracking_code ?? ''}\nالرمز السري: ${result?.tracking_secret ?? ''}`;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard_unavailable');
      await navigator.clipboard.writeText(receipt);
      setReceiptMessage('تم نسخ بيانات المتابعة. احتفظ بها في مكان آمن.');
    } catch {
      setReceiptMessage('تعذّر النسخ تلقائياً. يمكنك تحديد الرمزين ونسخهما يدوياً.');
    }
  }

  async function shareReceipt() {
    const receipt = `رمز التتبع: ${result?.tracking_code ?? ''}\nالرمز السري: ${result?.tracking_secret ?? ''}`;
    if (typeof navigator.share !== 'function') {
      await copyReceipt();
      return;
    }
    try {
      await navigator.share({ title: 'بيانات متابعة البلاغ', text: receipt });
      setReceiptMessage('تم فتح نافذة المشاركة. أرسل البيانات لنفسك أو احتفظ بها في مكان آمن.');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setReceiptMessage('تعذرت المشاركة من هذا المتصفح. استخدم زر نسخ البيانات.');
    }
  }

  if (result?.ok) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8" dir="rtl">
        <section className="rounded-2xl border border-teal-200 bg-teal-50 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Check className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-teal-950">تم استلام بلاغك بنجاح</h1>
              <p className="mt-1 text-sm leading-6 text-teal-900">
                شكراً لمساهمتك في سلامة أحياء إقلي. تاريخ التسجيل: {new Date(result.submitted_at ?? Date.now()).toLocaleString('ar-DZ')}
              </p>
            </div>
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-extrabold text-slate-900">احتفظ ببيانات متابعة البلاغ</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            تحتاج إلى الرمزين معاً للاستعلام عن البلاغ. الرمز السري يظهر الآن فقط؛ لا تغلق هذه الصفحة قبل حفظه، ولا تشاركه إلا مع من تثق به.
          </p>
          <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono" dir="ltr">
            <div>
              <p className="mb-1 text-xs text-slate-500">Tracking code</p>
              <p className="break-all text-lg font-extrabold text-slate-900">{result.tracking_code}</p>
            </div>
            <div className="border-t border-slate-200 pt-3">
              <p className="mb-1 text-xs text-slate-500">Secret key</p>
              <p className="break-all text-lg font-extrabold text-slate-900">{result.tracking_secret}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 no-print">
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> طباعة الإيصال
            </button>
            <button type="button" className="btn-secondary" onClick={copyReceipt}>
              <Save className="h-4 w-4" /> نسخ البيانات
            </button>
            <button type="button" className="btn-secondary" onClick={shareReceipt}>
              <Share2 className="h-4 w-4" /> مشاركة
            </button>
          </div>
          {receiptMessage && <p role="status" className="mt-3 text-sm font-semibold text-teal-800">{receiptMessage}</p>}
          <a href="#/track" className="mt-4 inline-flex items-center gap-2 text-sm font-extrabold text-teal-800 hover:text-teal-950">
            انتقل إلى صفحة متابعة البلاغ <ArrowLeft className="h-4 w-4" />
          </a>
        </section>

        <div className="mt-4"><SafetyNotice /></div>

        <button
          type="button"
          className="btn-secondary mt-4 w-full"
          onClick={() => {
            setResult(null);
            setStep(1);
            setReceiptMessage(null);
            setForm(initialState);
          }}
        >
          تقديم بلاغ جديد
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8" dir="rtl">
      <header className="mb-5">
        <div className="flex items-center gap-2 text-teal-800">
          <FileText className="h-6 w-6" />
          <span className="text-sm font-bold">خدمة التبليغ · بلدية إقلي</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900">تقديم بلاغ جديد</h1>
        <p className="mt-1 text-sm leading-7 text-slate-500">
          أكمل ثلاث خطوات بسيطة. لا تحتاج إلى إنشاء حساب، ورقم الهاتف اختياري.
        </p>
      </header>

      <div className="mb-4"><SafetyNotice compact /></div>

      {draftRestored && (
        <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950">
          <p className="leading-6">استعدنا مسودتك السابقة على هذا الجهاز. يمكنك متابعة التبليغ من حيث توقفت.</p>
          <button type="button" className="shrink-0 font-bold underline underline-offset-2" onClick={discardDraft}>حذف المسودة</button>
        </div>
      )}

      {formError && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <section className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-label="خطوات التبليغ">
        <div className="grid grid-cols-3 gap-2">
          {STEP_LABELS.map((label, index) => {
            const number = index + 1;
            const completed = number < step;
            const active = number === step;
            return (
              <div key={label} className="flex min-w-0 flex-col items-center gap-2 text-center">
                <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold ${
                  completed ? 'bg-teal-700 text-white' : active ? 'border-2 border-teal-700 bg-teal-50 text-teal-800' : 'bg-slate-100 text-slate-400'
                }`}>
                  {completed ? <Check className="h-4 w-4" /> : number}
                </span>
                <span className={`text-[11px] font-bold sm:text-xs ${active ? 'text-teal-800' : completed ? 'text-slate-700' : 'text-slate-400'}`}>{label}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-teal-700 transition-all" style={{ width: `${(step / 3) * 100}%` }} />
        </div>
        <p className="mt-2 text-center text-[11px] font-semibold text-slate-400">الخطوة {step} من 3</p>
      </section>

      <section className="card space-y-5">
        {step === 1 && (
          <fieldset>
            <legend className="mb-3 text-base font-extrabold text-slate-900">ما نوع الحيوان الذي شاهدته؟ *</legend>
            <p className="mb-3 text-xs leading-6 text-slate-500">اختر النوع الأقرب. إذا لم تجده، اختر «حيوانات أخرى» واكتب النوع.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {ANIMAL_TYPES.map((animal) => {
                const selected = form.animal_type === animal.value;
                return (
                  <button
                    key={animal.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      set('animal_type', animal.value);
                      setFormError(null);
                    }}
                    className={`flex min-h-28 flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 ${
                      selected ? 'border-teal-600 bg-teal-50 text-teal-900 shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/50'
                    }`}
                  >
                    <span className="text-3xl" aria-hidden="true">{ANIMAL_ICONS[animal.value]}</span>
                    <span className="text-sm font-extrabold">{animal.label}</span>
                    {selected && <span className="text-[11px] font-bold text-teal-700">تم الاختيار</span>}
                  </button>
                );
              })}
            </div>
            {form.animal_type === 'other' && (
              <label className="mt-4 block">
                <span className="mb-1.5 block text-sm font-bold text-slate-700">اكتب نوع الحيوان *</span>
                <input
                  className="input"
                  placeholder="مثلاً: ثعلب..."
                  value={form.other_animal_type}
                  onChange={(event) => set('other_animal_type', event.target.value)}
                  maxLength={100}
                />
              </label>
            )}
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-6 text-slate-500">
              لا تقترب من الحيوان من أجل تصويره أو التأكد من نوعه. اختر أقرب وصف تعرفه.
            </div>
          </fieldset>
        )}

        {step === 2 && (
          <fieldset>
            <legend className="mb-2 text-base font-extrabold text-slate-900">أين شاهدت الحيوان؟ *</legend>
            <p className="mb-3 text-sm leading-6 text-slate-500">اضغط على مكان المشاهدة في الخريطة، أو استخدم GPS لتحديد موقعك الحالي.</p>
            <div className="relative h-72 overflow-hidden rounded-2xl border border-slate-200 sm:h-80">
              <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-slate-400">جارٍ تحميل الخريطة...</div>}>
                <MapView
                  reports={[]}
                  mapKind={mapKindRef.current}
                  showHeat={false}
                  markerLat={form.latitude}
                  markerLng={form.longitude}
                  onMapClick={onMapClick}
                  onMarkerDrag={(latitude, longitude) => setForm((current) => ({ ...current, latitude, longitude }))}
                  interactiveMarker
                  recenterSignal={recenterSignal}
                />
              </Suspense>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-primary !min-h-11 !px-4 text-sm" onClick={useGps} disabled={gpsLoading}>
                <Crosshair className="h-4 w-4" />
                {gpsLoading ? 'جارٍ تحديد الموقع...' : 'استخدم موقعي الحالي'}
              </button>
              <button type="button" className="btn-secondary !min-h-11 !px-4 text-sm" onClick={() => setRecenterSignal(Date.now())}>
                <MapPin className="h-4 w-4" /> إعادة التمركز على إقلي
              </button>
            </div>
            {form.latitude !== null && form.longitude !== null && (
              <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                <Check className="ml-1 inline h-4 w-4" /> تم تحديد الموقع. يمكنك تحريك المؤشر أو النقر لتعديله.
              </p>
            )}
            <label className="mt-4 block">
              <span className="mb-1.5 block text-sm font-bold text-slate-700">اسم الحي أو المكان القريب (يساعدنا في الوصول)</span>
              <input
                className="input"
                placeholder="مثلاً: حي النخيل، قرب المدرسة..."
                value={form.place_hint}
                onChange={(event) => set('place_hint', event.target.value)}
                maxLength={300}
              />
            </label>
            <p className="mt-2 text-xs leading-6 text-slate-400">لا يتم عرض إحداثياتك الدقيقة للعامة. لا يُرسل موقعك إلا عند إرسال البلاغ.</p>
          </fieldset>
        )}

        {step === 3 && (
          <>
            <fieldset className="space-y-4">
              <legend className="mb-1 text-base font-extrabold text-slate-900">تفاصيل الحالة</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label>
                  <span className="label">العدد التقريبي *</span>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    max={500}
                    inputMode="numeric"
                    value={form.estimated_count}
                    onChange={(event) => set('estimated_count', event.target.value)}
                    placeholder="مثلاً: 3"
                  />
                </label>
                <label>
                  <span className="label">درجة الخطورة *</span>
                  <select
                    className="input"
                    value={form.danger_level}
                    onChange={(event) => set('danger_level', event.target.value as FormState['danger_level'])}
                  >
                    <option value="" disabled>اختر درجة الخطورة</option>
                    {DANGER_LEVELS.map((level) => (
                      <option key={level.value} value={level.value}>{level.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 p-3">
                <p className="mb-3 text-sm font-extrabold text-slate-800">هل وقع اعتداء أو إصابة؟</p>
                <div className="space-y-3">
                  <label className="flex min-h-8 items-center gap-3 text-sm font-medium text-slate-700">
                    <input type="checkbox" className="h-5 w-5 accent-teal-700" checked={form.attack_occurred} onChange={(event) => set('attack_occurred', event.target.checked)} />
                    وقع اعتداء على مواطن
                  </label>
                  <label className="flex min-h-8 items-center gap-3 text-sm font-medium text-slate-700">
                    <input type="checkbox" className="h-5 w-5 accent-teal-700" checked={form.bite_occurred} onChange={(event) => set('bite_occurred', event.target.checked)} />
                    حدث عض أو خدش
                  </label>
                  <label className="flex min-h-8 items-center gap-3 text-sm font-medium text-slate-700">
                    <input type="checkbox" className="h-5 w-5 accent-teal-700" checked={form.injury_occurred} onChange={(event) => set('injury_occurred', event.target.checked)} />
                    توجد إصابات
                  </label>
                </div>
              </div>

              <label className="block">
                <span className="label">معلومات إضافية (اختياري)</span>
                <textarea
                  className="input min-h-24"
                  maxLength={2000}
                  value={form.description}
                  onChange={(event) => set('description', event.target.value)}
                  placeholder="صف ما شاهدته باختصار، مثل وقت المشاهدة أو سلوك الحيوان..."
                />
              </label>

              <div>
                <label className="label" htmlFor="photos">إرفاق صور (اختياري، حتى 3 صور)</label>
                <input
                  id="photos"
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="input !py-2"
                  onChange={(event) => {
                    const selectedFiles = Array.from(event.target.files ?? []);
                    if (selectedFiles.length > 3) setFormError('يمكن إرفاق 3 صور فقط. تم اختيار أول 3 صور.');
                    else setFormError(null);
                    set('images', selectedFiles.slice(0, 3));
                  }}
                />
                {form.images.length > 0 && <p className="mt-1 text-xs font-semibold text-teal-800">تم اختيار {form.images.length} صورة.</p>}
                <p className="mt-1 text-xs leading-6 text-slate-400">تُضغط الصور لتقليل حجمها. الصور لا تُحفظ ضمن المسودة؛ أعد اختيارها عند العودة إليها.</p>
              </div>
            </fieldset>

            <fieldset className="border-t border-slate-100 pt-4">
              <legend className="mb-3 text-base font-extrabold text-slate-900">معلومات الاتصال (اختياري)</legend>
              <label className="block">
                <span className="label" htmlFor="phone">رقم الهاتف</span>
                <input
                  id="phone"
                  className="input"
                  type="tel"
                  dir="ltr"
                  inputMode="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(event) => set('phone', event.target.value)}
                  placeholder="05xxxxxxxx"
                  maxLength={20}
                />
              </label>
              <p className="mt-1 text-xs leading-6 text-slate-400">يمكن للبلدية استخدامه للتواصل عند الحاجة. لا يظهر رقمك في الخريطة العامة، ولا يُحفظ ضمن المسودة على هذا الجهاز.</p>
            </fieldset>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-6 text-slate-600">
              بالإرسال، تؤكد أن المعلومات المقدمة صحيحة. هذه المنصة ليست بديلاً عن خدمات الطوارئ. في حالة العض أو الخدش، اتبع إرشادات السلامة وتوجه إلى أقرب مؤسسة صحية.
            </div>
          </>
        )}

        <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
          {step > 1 ? (
            <button type="button" className="btn-secondary flex-1" onClick={goBack} disabled={submitting}>
              <ArrowRight className="h-4 w-4" /> السابق
            </button>
          ) : (
            <a href="#/" className="btn-secondary flex-1 justify-center">
              العودة للرئيسية
            </a>
          )}
          {step < 3 ? (
            <button type="button" className="btn-primary flex-1" onClick={goNext}>
              متابعة <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <button type="button" className="btn-primary flex-1" onClick={submit} disabled={submitting}>
              <Send className="h-5 w-5" />
              {submitting ? 'جارٍ الإرسال...' : 'إرسال البلاغ'}
            </button>
          )}
        </div>
        <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          يُحفظ تقدمك تلقائياً على هذا الجهاز، دون رقم الهاتف أو الصور.
        </p>
      </section>
    </div>
  );
}
