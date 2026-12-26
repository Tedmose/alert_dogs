import type { ReportStatus } from './types';

export type ReportTimelineStepState = 'done' | 'current' | 'upcoming';

export interface ReportTimelineStep {
  value: Exclude<ReportStatus, 'rejected'>;
  label: string;
  state: ReportTimelineStepState;
}

export interface ReportTimeline {
  rejected: boolean;
  steps: ReportTimelineStep[];
}

export function getReportTimeline(status: ReportStatus): ReportTimeline;
