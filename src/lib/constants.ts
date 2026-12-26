export const CENTER = { lat: 30.45, lng: -2.3092 };
export const ZOOM = 14;

export const ANIMAL_TYPES = [
  { value: 'dogs', label: 'كلاب ضالة' },
  { value: 'boar', label: 'خنزير بري' },
  { value: 'wolf_jackal', label: 'ذئب أو ابن آوى' },
  { value: 'reptiles', label: 'زواحف وعقارب' },
  { value: 'other', label: 'حيوانات أخرى' },
] as const;

export const DANGER_LEVELS = [
  { value: 'low', label: 'منخفضة', color: '#16a34a' },
  { value: 'medium', label: 'متوسطة', color: '#ea580c' },
  { value: 'high', label: 'مرتفعة', color: '#dc2626' },
] as const;

export const STATUSES = [
  { value: 'new', label: 'جديد', color: '#2563eb' },
  { value: 'under_review', label: 'قيد المراجعة', color: '#7c3aed' },
  { value: 'in_progress', label: 'قيد المعالجة', color: '#ea580c' },
  { value: 'selected', label: 'تمت المعالجة', color: '#16a34a' },
  { value: 'rejected', label: 'مرفوض', color: '#6b7280' },
] as const;

export const SAFETY_MESSAGE = 'لا تقترب من الحيوان ولا تحاول الإمساك به أو صيده. في حالة العض أو الخدش، اغسل الجرح فوراً بالماء والصابون لمدة 15 دقيقة على الأقل، وتوجه دون تأخير إلى أقرب مؤسسة صحية لتقييم الحاجة إلى الوقاية من داء الكلب.';
