import type { LucideIcon } from 'lucide-react';
import { AlertTriangle } from 'lucide-react';

export function SafetyNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`rounded-lg border border-amber-300 bg-amber-50 text-amber-900 ${compact ? 'p-3 text-sm' : 'p-4 text-base'} leading-relaxed`}>
      <div className="flex items-start gap-2">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" aria-hidden />
        <p>
          <strong className="font-bold">تحذير سلامة: </strong>
          لا تقترب من الحيوان ولا تحاول الإمساك به أو صيده. في حالة العض أو الخدش، اغسل الجرح فوراً بالماء والصابون لمدة 15 دقيقة على الأقل، وتوجه دون تأخير إلى أقرب مؤسسة صحية لتقييم الحاجة إلى الوقاية من داء الكلب.
        </p>
      </div>
    </div>
  );
}

export function StatusBadge({ status, label, color }: { status: string; label: string; color: string }) {
  return (
    <span className="badge" style={{ backgroundColor: color + '1a', color }} data-status={status}>
      {label}
    </span>
  );
}

export function Spinner({ text = 'جارٍ التحميل...' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-slate-500">
      <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" aria-hidden />
      <span>{text}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, subtitle }: { icon: LucideIcon; title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
      <Icon className="w-12 h-12 mb-3" aria-hidden />
      <p className="font-semibold text-slate-600">{title}</p>
      {subtitle && <p className="text-sm mt-1">{subtitle}</p>}
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800">{title}</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-500" aria-label="إغلاق">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function countColor(count: number): string {
  if (count <= 3) return '#16a34a';
  if (count <= 9) return '#ea580c';
  return '#dc2626';
}
