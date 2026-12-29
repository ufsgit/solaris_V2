import { Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, map, tap } from 'rxjs';
import { ApiService } from '../../services/api.service';
import {
  CountryOption,
  DocumentTypeOption,
  Lead,
  LeadDocument,
  LeadPriority,
  LeadStatus,
} from './lead.model';

export interface CreateLeadInput {
  leadName: string;
  countryCode?: string;
  phone: string;
  email?: string;
  address?: string;
  assignedToName?: string;
  userList?: string;
  companyName?: string;
  branchName?: string;
  departmentName?: string;
  enquiryForName?: string;
  statusName?: LeadStatus;
  statusTypeName?: string;
  priorityName?: LeadPriority;
  followUpDate?: string;
  lossReason?: string;
  isFollow?: boolean;
}

export interface LeadOptions {
  statuses: LeadStatus[];
  statusTypes: string[];
  priorities: LeadPriority[];
  assignees: string[];
  countries: CountryOption[];
  companies: string[];
  branches: string[];
  departments: string[];
  enquiries: string[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface LeadListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
}

export interface LeadCalendarQuery {
  year: number;
  month: number;
  search?: string;
  status?: string;
  priority?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: PaginationMeta;
}

@Injectable({ providedIn: 'root' })
export class LeadService {
  private readonly api = inject(ApiService);

  private readonly leadsSignal = signal<Lead[]>([]);
  private readonly calendarLeadsSignal = signal<Lead[]>([]);
  private readonly paginationSignal = signal<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  private readonly loadingSignal = signal(false);
  private readonly calendarLoadingSignal = signal(false);
  private readonly statusOptionsSignal = signal<LeadStatus[]>([]);
  private readonly statusTypeOptionsSignal = signal<string[]>([]);
  private readonly priorityOptionsSignal = signal<LeadPriority[]>([]);
  private readonly assigneeOptionsSignal = signal<string[]>([]);
  private readonly countryOptionsSignal = signal<CountryOption[]>([]);
  private readonly companyOptionsSignal = signal<string[]>([]);
  private readonly branchOptionsSignal = signal<string[]>([]);
  private readonly departmentOptionsSignal = signal<string[]>([]);
  private readonly enquiryOptionsSignal = signal<string[]>([]);

  readonly leads = this.leadsSignal.asReadonly();
  readonly calendarLeads = this.calendarLeadsSignal.asReadonly();
  readonly pagination = this.paginationSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly calendarLoading = this.calendarLoadingSignal.asReadonly();
  readonly statusOptions = this.statusOptionsSignal.asReadonly();
  readonly statusTypeOptions = this.statusTypeOptionsSignal.asReadonly();
  readonly priorityOptions = this.priorityOptionsSignal.asReadonly();
  readonly assigneeOptions = this.assigneeOptionsSignal.asReadonly();
  readonly countryOptions = this.countryOptionsSignal.asReadonly();
  readonly companyOptions = this.companyOptionsSignal.asReadonly();
  readonly branchOptions = this.branchOptionsSignal.asReadonly();
  readonly departmentOptions = this.departmentOptionsSignal.asReadonly();
  readonly enquiryOptions = this.enquiryOptionsSignal.asReadonly();

  loadLeads(query: LeadListQuery = {}): Observable<Lead[]> {
    this.loadingSignal.set(true);

    const params: Record<string, string | number> = {
      page: query.page ?? 1,
      limit: query.limit ?? 10,
    };
    if (query.search?.trim()) params['search'] = query.search.trim();
    if (query.status?.trim()) params['status'] = query.status.trim();
    if (query.priority?.trim()) params['priority'] = query.priority.trim();

    return this.api.get<ApiResponse<Lead[]>>('/web/leads', params).pipe(
      tap((res) => {
        const items = res.data ?? [];
        this.leadsSignal.set(items);
        if (res.pagination) {
          this.paginationSignal.set(res.pagination);
        } else {
          this.paginationSignal.set({
            page: Number(params['page']),
            limit: Number(params['limit']),
            total: items.length,
            totalPages: 1,
          });
        }
      }),
      map((res) => res.data ?? []),
      finalize(() => this.loadingSignal.set(false))
    );
  }

  loadCalendarLeads(query: LeadCalendarQuery): Observable<Lead[]> {
    this.calendarLoadingSignal.set(true);

    const params: Record<string, string | number> = {
      year: query.year,
      month: query.month,
    };
    if (query.search?.trim()) params['search'] = query.search.trim();
    if (query.status?.trim()) params['status'] = query.status.trim();
    if (query.priority?.trim()) params['priority'] = query.priority.trim();

    return this.api.get<ApiResponse<Lead[]>>('/web/leads/calendar', params).pipe(
      tap((res) => {
        this.calendarLeadsSignal.set(res.data ?? []);
      }),
      map((res) => res.data ?? []),
      finalize(() => this.calendarLoadingSignal.set(false))
    );
  }

  loadOptions(): Observable<LeadOptions> {
    return this.api.get<ApiResponse<LeadOptions>>('/shared/leads/options').pipe(
      map(
        (res) =>
          res.data ?? {
            statuses: [],
            statusTypes: [],
            priorities: [],
            assignees: [],
            countries: [],
            companies: [],
            branches: [],
            departments: [],
            enquiries: [],
          }
      ),
      tap((opts) => {
        this.statusOptionsSignal.set(opts.statuses ?? []);
        this.statusTypeOptionsSignal.set(opts.statusTypes ?? []);
        this.priorityOptionsSignal.set(opts.priorities ?? []);
        this.assigneeOptionsSignal.set(opts.assignees ?? []);
        this.countryOptionsSignal.set(opts.countries ?? []);
        this.companyOptionsSignal.set(opts.companies ?? []);
        this.branchOptionsSignal.set(opts.branches ?? []);
        this.departmentOptionsSignal.set(opts.departments ?? []);
        this.enquiryOptionsSignal.set(opts.enquiries ?? []);
      })
    );
  }

  fetchLeadById(id: number): Observable<Lead> {
    return this.api.get<ApiResponse<Lead>>(`/shared/leads/${id}`).pipe(
      map((res) => res.data)
    );
  }

  addLead(input: CreateLeadInput): Observable<Lead> {
    return this.api.post<ApiResponse<Lead>>('/shared/leads', input).pipe(
      map((res) => res.data),
      tap((created) => {
        if (created) {
          this.leadsSignal.update((list) => [created, ...list]);
        }
      })
    );
  }

  updateLead(id: number, input: CreateLeadInput): Observable<Lead> {
    return this.api.put<ApiResponse<Lead>>(`/shared/leads/${id}`, input).pipe(
      map((res) => res.data),
      tap((updated) => {
        if (updated) {
          this.leadsSignal.update((list) =>
            list.map((item) => (item.id === id ? updated : item))
          );
        }
      })
    );
  }

  deleteLead(id: number): Observable<void> {
    return this.api.delete<ApiResponse<unknown>>(`/shared/leads/${id}`).pipe(
      map(() => undefined),
      tap(() => {
        this.leadsSignal.update((list) => list.filter((item) => item.id !== id));
      })
    );
  }

  saveFollowUp(payload: {
    leadId: number;
    statusName?: string;
    followUpDate?: string;
    branchName?: string;
    departmentName?: string;
    assignedToName?: string;
    remark?: string;
  }): Observable<Lead> {
    return this.api.post<ApiResponse<Lead>>('/shared/followup', payload).pipe(map((res) => res.data));
  }

  getDocumentTypes(): Observable<DocumentTypeOption[]> {
    return this.api
      .get<ApiResponse<DocumentTypeOption[]>>('/shared/documents')
      .pipe(map((res) => res.data ?? []));
  }

  getLeadDocuments(leadId: number): Observable<LeadDocument[]> {
    return this.api
      .get<ApiResponse<LeadDocument[]>>(`/shared/lead-document/${leadId}`)
      .pipe(map((res) => res.data ?? []));
  }

  uploadLeadDocument(
    leadId: number,
    file: File,
    documentTypeId?: number | null,
    documentName?: string
  ): Observable<LeadDocument> {
    const formData = new FormData();
    formData.append('file', file);
    if (documentTypeId) {
      formData.append('documentTypeId', String(documentTypeId));
    }
    if (documentName?.trim()) {
      formData.append('documentName', documentName.trim());
    }
    return this.api
      .post<ApiResponse<LeadDocument>>(`/shared/lead-document/${leadId}`, formData)
      .pipe(map((res) => res.data));
  }

  downloadLeadDocument(leadId: number, documentId: number): Observable<Blob> {
    return this.api.getBlob(`/shared/lead-document/${leadId}/${documentId}/download`);
  }

  deleteLeadDocument(leadId: number, documentId: number): Observable<void> {
    return this.api
      .delete<ApiResponse<unknown>>(`/shared/lead-document/${leadId}/${documentId}`)
      .pipe(map(() => undefined));
  }

  getDocumentUrl(documentPath: string): string {
    if (!documentPath) return '';
    if (/^https?:\/\//i.test(documentPath)) return documentPath;
    const normalized = documentPath.startsWith('/') ? documentPath : `/${documentPath}`;
    return `${this.api.getApiOrigin()}${normalized}`;
  }
}
