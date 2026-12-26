import { useRef, useState, lazy, Suspense } from 'react';
import { supabase, deviceSourceHash } from '@/lib/supabase';
import { ANIMAL_TYPES, DANGER_LEVELS, SAFETY_MESSAGE } from '@/lib/constants';
import { SafetyNotice } from '@/components/ui';
import { Crosshair, MapPin, Printer, Save, Send, AlertTriangle } from 'lucide-react';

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

const ERROR_MESSAGES: Record<string, string> = {
  invalid_animal_type: 'نوع الحيوان غير صالح.',
  missing_other_type: 'يرجى كتابة نوع الحيوان عند اختيار "حيوانات أخرى".',
  invalid_count: 'يرجى إدخال عدد تقريبي صحيح للحيوانات (بين 1 و500).',
  invalid_danger_level: 'يرجى اختيار درجة الخطورة.',
  invalid_location: 'يرجى تحديد موقع البلاغ على الخريطة أولاً.',
  rate_limited: 'لقد أرسلت عدداً كبيراً من البلاغات خلال ساعة. يرجى الانتظار قليلاً قبل إعادة المحاولة.',
  network: 'تعذّر الاتصال بالخادم. حُفظ بلاغك مؤقتاً في جهازك ويمكنك إعادة الإرسال عند عودة الاتصال.',
  server: 'حدث خطأ غير متوقع. حاول مرة أخرى.',
};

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
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mapKindRef = useRef<'street' | 'satellite'>('street');

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  function useGps() {
    if (!('geolocation' in navigator)) {
      setFormError('خدمة تحديد الموقع غير متوفرة في هذا الجهاز. حدد الموقع بالضغط على الخريطة.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({ ...f, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
        setGpsLoading(false);
      },
      () => {
        setFormError('تعذّر تحديد موقعك. تأكد من تفعيل خدمة GPS أو حدد الموقع بالضغط على الخريطة.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  }

  function onMapClick(lat: number, lng: number) {
    setForm((f) => ({ ...f, latitude: lat, longitude: lng }));
    setFormError(null);
  }

  function validate(): string | null {
    if (!form.animal_type) return 'يرجى اختيار نوع الحيوان.';
    if (form.animal_type === 'other' && !form.other_animal_type.trim()) return 'يرجى كتابة نوع الحيوان.';
    const count = Number(form.estimated_count);
    if (!Number.isInteger(count) || count < 1 || count > 500) return 'يرجى إدخال عدد تقريبي صحيح (بين 1 و500).';
    if (!form.danger_level) return 'يرجى اختيار درجة الخطورة.';
    if (form.latitude == null || form.longitude == null) return 'يرجى تحديد موقع البلاغ على الخريطة أو باستخدام GPS.';
    if (form.images.length > 3) return 'الحد الأقصى 3 صور.';
    return null;
  }

  async function submit() {
    setFormError(null);
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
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
        const errKey = data?.error ?? 'server';
        showFailure(errKey);
        return;
      }
      // upload photos if any
      if (form.images.length > 0 && data.tracking_code) {
        // the RPC returns a temporary report reference through tracking lookup;
        // media upload is bound to the report id fetched by tracking code.
        const lookup = await supabase
          .from('reports')
          .select('id')
          .eq('tracking_code', data.tracking_code)
          .maybeSingle();
        if (lookup.data?.id) {
          for (const img of form.images) {
            try {
              const blob = await compressImage(img);
              const path = `${lookup.data.id}/${crypto.randomUUID()}.jpg`;
              const up = await supabase.storage.from('report-media').upload(path, blob, {
                contentType: 'image/jpeg',
                upsert: false,
              });
              if (!up.error) {
                await supabase.from('report_media').insert({
                  report_id: lookup.data.id,
                  storage_path: path,
                  mime_type: 'image/jpeg',
                  size_bytes: blob.size,
                });
              }
            } catch {
              // a failed photo must not block the report itself
            }
          }
        }
      }
      setResult({
        ok: true,
        tracking_code: data.tracking_code,
        tracking_secret: data.tracking_secret,
        submitted_at: data.submitted_at,
      });
      setForm(initialState);
      localStorage.removeItem('iqqli_draft');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      showFailure('network');
    } finally {
      setSubmitting(false);
    }
  }

  function showFailure(key: string) {
    const msg = ERROR_MESSAGES[key] ?? ERROR_MESSAGES.server;
    setFormError(msg);
    if (key === 'network') {
      localStorage.setItem(
        'iqqli_draft',
        JSON.stringify({ savedAt: new Date().toISOString(), payload: { ...form, images: [] } }),
      );
    }
    setSubmitting(false);
  }

  if (result?.ok) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8" dir="rtl">
        <div className="card border-teal-200 bg-teal-50">
          <div className="flex items-start gap-3">
            <Send className="w-8 h-8 text-teal-700 shrink-0" />
            <div>
              <h1 className="text-xl font-bold text-teal-900">تم إرسال البلاغ بنجاح</h1>
              <p className="text-sm text-teal-800 mt-1">
                تاريخ التسجيل: {new Date(result.submitted_at ?? Date.now()).toLocaleString('ar-DZ')}
              </p>
            </div>
          </div>
        </div>

        <div className="card mt-4">
          <h2 className="font-bold text-slate-800 mb-2">بيانات المتابعة (احتفظ بها)</h2>
          <p className="text-sm text-slate-600 mb-3">
            استخدم رمز التتبع والرمز السري لمتابعة حالة البلاغ من صفحة «متابعة بلاغي». الرمز السري يُعرض مرة واحدة فقط ولا يمكن استعادته.
          </p>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2 font-mono text-base" dir="ltr">
            <div><span className="text-slate-500 text-sm">Tracking code:</span> <strong>{result.tracking_code}</strong></div>
            <div><span className="text-slate-500 text-sm">Secret:</span> <strong>{result.tracking_secret}</strong></div>
          </div>
          <div className="flex flex-wrap gap-3 mt-4 no-print">
            <button className="btn-primary" onClick={() => window.print()}>
              <Printer className="w-4 h-4" /> طباعة البيانات
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                navigator.clipboard?.writeText(`رمز التتبع: ${result.tracking_code}\nالرمز السري: ${result.tracking_secret}`);
              }}
            >
              <Save className="w-4 h-4" /> نسخ البيانات
            </button>
          </div>
        </div>

        <div className="mt-4"><SafetyNotice /></div>

        <button className="btn-secondary w-full mt-4" onClick={() => setResult(null)}>
          تقديم بلاغ جديد
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6" dir="rtl">
      <h1 className="text-2xl font-bold text-slate-800 mb-1">تقديم بلاغ جديد</h1>
      <p className="text-sm text-slate-500 mb-4">ساعدنا في رصد الحيوانات الضالة والخطرة في بلدية إقلي. الحقول المعلّمة بـ * إلزامية.</p>

      <div className="mb-4"><SafetyNotice compact /></div>

      {formError && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 text-red-700 p-3 text-sm flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="card space-y-5">
        <fieldset>
          <legend className="label">أولاً: نوع الحيوان *</legend>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ANIMAL_TYPES.map((t) => (
              <label
                key={t.value}
                className={`flex items-center justify-center rounded-lg border px-3 py-2.5 text-sm font-medium cursor-pointer transition ${
                  form.animal_type === t.value
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-300 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="animal_type"
                  className="sr-only"
                  checked={form.animal_type === t.value}
                  onChange={() => set('animal_type', t.value)}
                />
                {t.label}
              </label>
            ))}
          </div>
          {form.animal_type === 'other' && (
            <input className="input mt-2" placeholder="اكتب نوع الحيوان..." value={form.other_animal_type} onChange={(e) => set('other_animal_type', e.target.value)} />
          )}
        </fieldset>

        <fieldset>
          <legend className="label">ثانياً: الموقع الجغرافي *</legend>
          <div className="rounded-lg overflow-hidden border border-slate-200 h-72 relative">
            <Suspense fallback={<div className="flex h-full items-center justify-center text-slate-400">جارٍ تحميل الخريطة...</div>}>
              <MapView
                reports={[]}
                mapKind={mapKindRef.current}
                showHeat={false}
                markerLat={form.latitude}
                markerLng={form.longitude}
                onMapClick={onMapClick}
                onMarkerDrag={(lat, lng) => setForm((f) => ({ ...f, latitude: lat, longitude: lng }))}
                interactiveMarker
                recenterSignal={recenterSignal}
              />
            </Suspense>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            <button type="button" className="btn-secondary !min-h-[40px] !px-3 text-sm" onClick={useGps} disabled={gpsLoading}>
              <Crosshair className="w-4 h-4" />
              {gpsLoading ? 'جارٍ تحديد الموقع...' : 'تحديد موقعي (GPS)'}
            </button>
            <button type="button" className="btn-secondary !min-h-[40px] !px-3 text-sm" onClick={() => setRecenterSignal(Date.now())}>
              <MapPin className="w-4 h-4" /> إعادة التمركز على إقلي
            </button>
          </div>
          {form.latitude != null && form.longitude != null && (
            <p className="text-xs text-slate-500 mt-2" dir="ltr">
              ✓ Location selected ({form.latitude.toFixed(5)}, {form.longitude.toFixed(5)})
            </p>
          )}
          <input className="input mt-2" placeholder="وصف المكان: الحي، الشارع، علامة مميزة..." value={form.place_hint} onChange={(e) => set('place_hint', e.target.value)} maxLength={300} />
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="label">ثالثاً: تفاصيل الحالة</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="est-count">العدد التقريبي للحيوانات *</label>
              <input id="est-count" className="input" type="number" min={1} max={500} value={form.estimated_count} onChange={(e) => set('estimated_count', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="danger">درجة الخطورة *</label>
              <select id="danger" className="input" value={form.danger_level} onChange={(e) => set('danger_level', e.target.value as FormState['danger_level'])}>
                <option value="" disabled>اختر درجة الخطورة</option>
                {DANGER_LEVELS.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" className="w-5 h-5 accent-teal-700" checked={form.attack_occurred} onChange={(e) => set('attack_occurred', e.target.checked)} />
              وقع اعتداء على مواطن
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" className="w-5 h-5 accent-teal-700" checked={form.bite_occurred} onChange={(e) => set('bite_occurred', e.target.checked)} />
              حدث عض أو خدش
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" className="w-5 h-5 accent-teal-700" checked={form.injury_occurred} onChange={(e) => set('injury_occurred', e.target.checked)} />
              توجد إصابات
            </label>
          </div>
          <div>
            <label className="label" htmlFor="desc">وصف مختصر للحالة</label>
            <textarea id="desc" className="input min-h-[90px]" maxLength={2000} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="مثال: توجد مجموعة كلاب قرب المدرسة..." />
          </div>
          <div>
            <label className="label" htmlFor="photos">صور (اختياري، حتى 3 صور)</label>
            <input
              id="photos"
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="input !py-2"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []).slice(0, 3);
                set('images', files);
              }}
            />
            <p className="text-xs text-slate-400 mt-1">تُضغط الصور تلقائياً قبل الإرسال لتوفير الإنترنت.</p>
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">رابعاً: معلومات الاتصال (اختياري)</legend>
          <label className="label" htmlFor="phone">رقم الهاتف</label>
          <input id="phone" className="input" type="tel" dir="ltr" inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="05xxxxxxxx" maxLength={20} />
          <p className="text-xs text-slate-400 mt-1">رقمك لا يظهر أبداً في الخريطة العامة أو التقارير العامة. يُستخدم فقط من طرف البلدية للتواصل عند الحاجة.</p>
        </fieldset>

        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-500 leading-relaxed">
          بالإرسال، تؤكد أن المعلومات المقدمة صحيحة. تقديم بلاغات وهمية يُعرّضك للمساءلة القانونية. هذه المنصة ليست بديلاً عن خدمات الطوارئ: في الحالات الخطرة اتصل بالإسعاف أو الدرك على الرقم 14.
        </div>

        <button className="btn-primary w-full text-lg" onClick={submit} disabled={submitting}>
          <Send className="w-5 h-5" />
          {submitting ? 'جارٍ الإرسال...' : 'إرسال البلاغ'}
        </button>
      </div>
    </div>
  );
}
