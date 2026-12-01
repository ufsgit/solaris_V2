import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from './api.service';

export interface DashboardPeriodOption {
  key: string;
  label: string;
}

export interface DashboardNavItem {
  id: string;
  label: string;
  group: string;
}

export interface KpiPillItem {
  id: string;
  value: string;
  label: string;
}

export interface HorizontalBarItem {
  id: string;
  label: string;
  chips: { text: string; color: string }[];
}

export interface ChartSeries {
  name: string;
  color: string;
  points: number[];
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export interface MiniTileItem {
  id: string;
  label: string;
  value: string;
  color: string;
}

export interface MiniWidgetItem {
  id: string;
  title: string;
  value: string;
  delta: string;
  type: 'sparkline' | 'bars' | 'columns';
  color: string;
  points: number[];
}

export interface ActivityListItem {
  id: string;
  label: string;
  status: string;
  color: string;
}

export interface DashboardData {
  greeting: string;
  userName: string;
  companyName: string;
  activePeriod: string;
  periodOptions: DashboardPeriodOption[];
  navItems: DashboardNavItem[];
  topTabs: string[];
  cloudHeroCard: {
    title: string;
    status: string;
    metricValue: string;
    metricLabel: string;
    subLabel: string;
  };
  kpiPillsCard: {
    title: string;
    badgeText: string;
    pills: KpiPillItem[];
    highlightCount: string;
    highlightLabel: string;
  };
  horizontalBars: HorizontalBarItem[];
  multiLineChartCard: {
    title: string;
    rangeLabel: string;
    statusBadge: string;
    series: ChartSeries[];
    xLabels: string[];
  };
  donutCard: {
    title: string;
    filterLabel: string;
    centerPercentage: number;
    primaryStat: string;
    primaryStatLabel: string;
    secondaryStat: string;
    secondaryStatLabel: string;
    segments: DonutSegment[];
  };
  miniTilesCard: {
    title: string;
    tiles: MiniTileItem[];
  };
  stackedAreaCard: {
    title: string;
    subtitle: string;
    primarySeries: ChartSeries;
    secondarySeries: ChartSeries;
    legendItems: { label: string; value: string; color: string }[];
  };
  miniWidgets: MiniWidgetItem[];
  bottomTrendCard: {
    title: string;
    primarySeries: ChartSeries;
    secondarySeries: ChartSeries;
  };
  activityListCard: {
    title: string;
    items: ActivityListItem[];
  };
}

interface DashboardApiResponse {
  success: boolean;
  data: DashboardData;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiService);

  getDashboard(params?: {
    username?: string;
    companyCode?: string;
    period?: string;
  }): Observable<DashboardData> {
    const query: Record<string, string> = {};
    if (params?.username) query['username'] = params.username;
    if (params?.companyCode) query['companyCode'] = params.companyCode;
    if (params?.period) query['period'] = params.period;

    return this.api
      .get<DashboardApiResponse>('/dashboard', query)
      .pipe(map((res) => res.data));
  }
}
