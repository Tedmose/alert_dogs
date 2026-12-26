const STATUS_STEPS = [
  { value: 'new', label: 'تم استلام البلاغ' },
  { value: 'under_review', label: 'قيد مراجعة المصالح' },
  { value: 'in_progress', label: 'قيد المعالجة الميدانية' },
  { value: 'resolved', label: 'تمت المعالجة' },
];

export function getReportTimeline(status) {
  if (status === 'rejected') {
    return {
      rejected: true,
      steps: [{ ...STATUS_STEPS[0], state: 'done' }],
    };
  }

  const currentStatus = STATUS_STEPS.some((step) => step.value === status)
    ? status
    : 'new';
  const currentIndex = STATUS_STEPS.findIndex((step) => step.value === currentStatus);

  return {
    rejected: false,
    steps: STATUS_STEPS.map((step, index) => ({
      ...step,
      state: index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'upcoming',
    })),
  };
}
