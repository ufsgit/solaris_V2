import { PaginationMeta } from '../leads/lead.service';

export type ReportPeriod = 'today' | 'this_month' | 'last_month' | 'custom' | 'all';

export interface ReportPeriodOption {
  value: ReportPeriod;
  label: string;
}

export const REPORT_PERIOD_OPTIONS: ReportPeriodOption[] = [
  { value: 'today', label: 'Today' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'custom', label: 'Custom Range' },
];

export const REPORT_CHART_PALETTE = [
  'var(--color-primary)',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#06b6d4',
  '#ec4899',
  '#6366f1',
  '#14b8a6',
  '#f43f5e',
  '#eab308',
];

export const REPORT_HEX_PALETTE = [
  '#ea580c',
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#f59e0b',
  '#06b6d4',
  '#ec4899',
  '#6366f1',
  '#14b8a6',
  '#f43f5e',
];

/* --- Source Report Models --- */
export interface SourceAnalyticsItem {
  sourceKey: string;
  sourceId: number | null;
  sourceName: string;
  isActive: boolean;
  totalLeads: number;
  activeLeads: number;
  wonLeads: number;
  completedLeads: number;
  lostLeads: number;
  sharePct: number;
  winRate: number;
  totalFollowups: number;
  avgFollowups: number;
  topCreatorName: string;
  lastCreatedAt: string | null;
  insightText: string;
}

export interface SourceTimelinePoint {
  date: string;
  label: string;
  total: number;
  channels: Array<{ name: string; count: number }>;
}

export interface SourceAnalyticsResponse {
  kpis: {
    totalLeads: number;
    activeLeads: number;
    wonLeads: number;
    completedLeads: number;
    lostLeads: number;
    winRate: number;
    configuredSources: number;
    activeSourcesCount: number;
    totalFollowups: number;
    avgFollowups: number;
    topSourceName: string;
    topSourceKey: string | null;
    topSourceCount: number;
    topSourceShare: number;
    bestConvertingName: string;
    bestConvertingRate: number;
    bestConvertingCount: number;
  };
  narrative: string;
  topChannelNames: string[];
  chartSources: SourceAnalyticsItem[];
  timeline: SourceTimelinePoint[];
  items: SourceAnalyticsItem[];
  pagination: PaginationMeta;
}

/* --- Lead Creation Report Models --- */
export interface CreatorAnalyticsItem {
  userId: number;
  userName: string;
  branchName: string;
  departmentName: string;
  roleName: string;
  workStatusName: string;
  workStatusColor: string;
  createdCount: number;
  sharePct: number;
  activeCount: number;
  wonCount: number;
  completedCount: number;
  lostCount: number;
  conversionRate: number;
  followupsCount: number;
  avgFollowups: number;
  activeDays: number;
  firstCreatedAt: string | null;
  lastCreatedAt: string | null;
  topSourceName: string;
  topStatusName: string;
  sparkline: number[];
  insightText: string;
}

export interface CreationDatePoint {
  date: string;
  label: string;
  fullLabel: string;
  count: number;
  activeCount: number;
  convertedCount: number;
  lostCount: number;
  creatorsOnDay: number;
  sampleCreator: string;
}

export interface CreationRhythmHeatmap {
  weekdays: string[];
  slots: string[];
  maxCount: number;
  rows: Array<{
    slotIndex: number;
    slotLabel: string;
    days: Array<{
      weekdayIndex: number;
      weekdayLabel: string;
      count: number;
    }>;
  }>;
}

export interface LeadCreationAnalyticsResponse {
  kpis: {
    totalLeadsCreated: number;
    activeCreatorsCount: number;
    totalTeamUsers: number;
    avgLeadsPerCreator: number;
    dailyVelocity: number;
    activeDaysCount: number;
    peakDate: string | null;
    peakDateLabel: string;
    peakDateCount: number;
    topCreatorId: number | null;
    topCreatorName: string;
    topCreatorCount: number;
    topCreatorShare: number;
    activeLeads: number;
    wonLeads: number;
    completedLeads: number;
    lostLeads: number;
    totalFollowups: number;
  };
  narrative: string;
  dateSeries: CreationDatePoint[];
  rhythmHeatmap: CreationRhythmHeatmap;
  topCreatorsOrbit: CreatorAnalyticsItem[];
  items: CreatorAnalyticsItem[];
  pagination: PaginationMeta;
}

/* --- Status Report Models --- */
export interface StatusAnalyticsItem {
  statusKey: string;
  statusId: number;
  statusName: string;
  color: string;
  sequence: number;
  isFollow: boolean;
  isTransfer: boolean;
  transDepartmentName: string | null;
  statusTypeId: number | null;
  statusTypeName: string;
  outcomeBucket: 'open' | 'won' | 'completed' | 'loss';
  viewInId: number;
  viewInName: string;
  isActive: boolean;
  leadCount: number;
  sharePct: number;
  followupCount: number;
  avgFollowups: number;
  overdueCount: number;
  lastLeadAt: string | null;
  topAssigneeName: string;
  insightText: string;
}

export interface StatusTypeBucket {
  key: 'open' | 'won' | 'completed' | 'loss';
  label: string;
  leadCount: number;
  sharePct: number;
}

export interface StatusAnalyticsResponse {
  kpis: {
    totalLeads: number;
    totalStatuses: number;
    populatedStatuses: number;
    followEnabledStatuses: number;
    transferStatuses: number;
    openLeads: number;
    wonLeads: number;
    completedLeads: number;
    lossLeads: number;
    positiveRate: number;
    overdueLeads: number;
    totalFollowups: number;
    avgFollowups: number;
    dominantStatusId: number | null;
    dominantStatusName: string;
    dominantStatusColor: string;
    dominantStatusCount: number;
    dominantStatusShare: number;
  };
  narrative: string;
  typeBreakdown: StatusTypeBucket[];
  viewTypes: Array<{
    viewInId: number;
    viewInName: string;
    statusCount: number;
    leadCount: number;
  }>;
  chartStatuses: StatusAnalyticsItem[];
  items: StatusAnalyticsItem[];
  pagination: PaginationMeta;
}

/* --- Drilldown Lead Explorer Models --- */
export type DrilldownDimension = 'source' | 'creator' | 'creationDate' | 'status' | 'statusType';

export interface DrilldownContext {
  dimension: DrilldownDimension;
  value: string;
  title: string;
  subtitle: string;
  accentColor?: string;
  period: ReportPeriod;
  fromDate?: string;
  toDate?: string;
}

export interface DrilldownLeadCard {
  id: number;
  leadCode: string;
  leadName: string;
  countryCode: string;
  phone: string;
  email: string;
  sourceName: string;
  assignedToName: string;
  branchName: string;
  departmentName: string;
  statusName: string;
  statusTypeName: string;
  color: string;
  priorityName: string;
  followUpCount: number;
  followUpDate: string | null;
  createdByUserId: number;
  createdByUserName: string;
  createdAt: string;
  outcome: 'open' | 'won' | 'completed' | 'loss';
}

export interface DrilldownLeadsResponse {
  summary: {
    total: number;
    activeCount: number;
    wonCount: number;
    completedCount: number;
    lostCount: number;
    avgFollowups: number;
  };
  items: DrilldownLeadCard[];
  pagination: PaginationMeta;
}

/* --- Shared SVG Geometry & Animation Utilities --- */
export function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180.0;
  return {
    x: Number((cx + radius * Math.cos(rad)).toFixed(2)),
    y: Number((cy + radius * Math.sin(rad)).toFixed(2)),
  };
}

export function describeDonutSector(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number
): string {
  const clampedEnd = Math.min(endAngle, startAngle + 359.6);
  const outerStart = polarToCartesian(cx, cy, outerRadius, clampedEnd);
  const outerEnd = polarToCartesian(cx, cy, outerRadius, startAngle);
  const innerStart = polarToCartesian(cx, cy, innerRadius, startAngle);
  const innerEnd = polarToCartesian(cx, cy, innerRadius, clampedEnd);
  const largeArc = clampedEnd - startAngle <= 180 ? '0' : '1';

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 0 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerStart.x} ${innerStart.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 1 ${innerEnd.x} ${innerEnd.y}`,
    'Z',
  ].join(' ');
}

export function describeStrokeArc(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
): string {
  const clampedEnd = Math.min(endAngle, startAngle + 359.8);
  const start = polarToCartesian(cx, cy, radius, clampedEnd);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = clampedEnd - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

export function buildSmoothSpline(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export function buildPaginationItems(currentPage: number, totalPages: number): Array<number | '...'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const current = Math.min(Math.max(1, currentPage), totalPages);
  const pages: Array<number | '...'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) pages.push('...');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push('...');
  pages.push(totalPages);
  return pages;
}
