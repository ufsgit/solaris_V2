import { CommonModule } from '@angular/common';
import { ApiService } from '../../../services/api.service';
import {
  DropdownOption,
  DropdownSelectComponent,
} from '../../../shared/components/dropdown-select/dropdown-select.component';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { AlertService } from '../../../services/alert.service';
import { LeadPriority, LeadStatus } from '../lead.model';
import { LeadService } from '../lead.service';

@Component({
  selector: 'app-add-lead',
  standalone: true,
  imports: [CommonModule, FormsModule, AppNavbarComponent, DropdownSelectComponent],
  template: `
    <app-navbar activeId="leads" />
    <div class="lead-editor-page">
      <header class="top-bar">
        <div class="identity-group">
          <div class="lead-badge-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="9" cy="10" r="2" />
              <path d="M15 9h3" />
              <path d="M15 13h3" />
              <path d="M6 16c1-2 5-2 6 0" />
            </svg>
          </div>
          <h1>{{ isEditMode() ? 'Edit Lead' : 'Add New Lead' }}</h1>
        </div>

        <button
          type="button"
          class="close-btn"
          [disabled]="saving()"
          (click)="onCancel()"
          aria-label="Close and return to Lead List"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </header>

      <form (ngSubmit)="onSubmit()" novalidate class="lead-form">
        <div class="sections-wrap">
          <section class="section-card">
            <div
              class="section-banner"
              style="cursor: pointer;"
              (click)="basicDetailsOpen.set(!basicDetailsOpen())"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-3.33 0-8 1.67-8 5v1h16v-1c0-3.33-4.67-5-8-5Z" />
              </svg>
              <h2>Basic Details</h2>
              <span style="margin-left: auto;">{{ basicDetailsOpen() ? '▾' : '▸' }}</span>
            </div>

            @if (basicDetailsOpen()) {
              <div class="fields-grid">
              <div class="field-item">
                <label for="lead_name">LEAD NAME <span class="req">*</span></label>
                <input
                  id="lead_name"
                  name="lead_name"
                  type="text"
                  [class.has-error]="submitted() && !leadName.trim()"
                  placeholder="Enter lead name"
                  [(ngModel)]="leadName"
                  required
                />
                @if (submitted() && !leadName.trim()) {
                  <span class="error-text">Lead name is required</span>
                }
              </div>

              <div class="field-item">
                <label for="country_code">COUNTRY CODE</label>
                <input
                  id="country_code"
                  name="country_code"
                  type="text"
                  list="countryCodeOptions"
                  placeholder="e.g. +91"
                  [(ngModel)]="countryCode"
                />
                <datalist id="countryCodeOptions">
                  @for (c of countryOptions(); track c.name + c.phoneCode) {
                    <option [value]="c.phoneCode">{{ c.name }} ({{ c.phoneCode }})</option>
                  }
                </datalist>
              </div>

              <div class="field-item">
                <label for="phone">PHONE NUMBER <span class="req">*</span></label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  [class.has-error]="submitted() && !phone.trim()"
                  placeholder="Enter phone number"
                  [(ngModel)]="phone"
                  required
                />
                @if (submitted() && !phone.trim()) {
                  <span class="error-text">Phone number is required</span>
                }
              </div>

              <div class="field-item">
                <label for="email">EMAIL ADDRESS</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="email@example.com"
                  [(ngModel)]="email"
                />
              </div>

              <div class="field-item">
                <label for="status_name">STATUS</label>
                <select id="status_name" name="status_name" [(ngModel)]="statusName">
                  <option value="">-- Select Status --</option>
                  @for (status of statusOptions(); track status) {
                    <option [value]="status">{{ status }}</option>
                  }
                </select>
              </div>

              <div class="field-item">
                <label for="source">SOURCE</label>
                <input id="source" name="source" type="text" [(ngModel)]="sourceName" placeholder="e.g. Website, Referral" />
              </div>

              <div class="field-item" style="grid-column: 1 / -1;">
                <label>ENQUIRY FOR</label>
                <app-dropdown-select
                  type="enquiry_for"
                  [multiSelect]="true"
                  placeholder="-- Select Enquiry For --"
                  [selectedItems]="selectedEnquiryItems"
                  (selectionChange)="onEnquirySelectionChange($event)"
                  (dropdownClose)="loadCustomFieldsForEnquiries($event)"
                />
              </div>
            </div>
            }
          </section>

          <section class="section-card">
            <div
              class="section-banner"
              style="cursor: pointer;"
              (click)="addressOpen.set(!addressOpen())"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <h2>Address</h2>
              <span style="margin-left: auto;">{{ addressOpen() ? '▾' : '▸' }}</span>
            </div>

            @if (addressOpen()) {
              <div class="fields-grid">
              <div class="field-item full-span">
                <label for="address">ADDRESS</label>
                <textarea
                  id="address"
                  name="address"
                  rows="3"
                  placeholder="Enter address..."
                  [(ngModel)]="address"
                ></textarea>
              </div>
            </div>
            }
          </section>

          @if (customFieldSections().length > 0) {
            <section class="section-card">
              <div
                class="section-banner"
                style="cursor: pointer; display: flex; justify-content: space-between; align-items: center;"
                (click)="customFieldsOpen.set(!customFieldsOpen())"
              >
                <span>Custom Fields</span>
                <span>{{ customFieldsOpen() ? '▾' : '▸' }}</span>
              </div>

              @if (customFieldsOpen()) {
                <div style="display: flex; flex-direction: column; gap: 12px; padding: 14px;">
                  @for (sec of customFieldSections(); track sec.sectionId) {
                    <div
                      style="border: 1px solid var(--color-border, #e2e8f0); border-radius: 10px; padding: 12px;"
                    >
                      <div
                        style="cursor: pointer; display: flex; justify-content: space-between; align-items: center; font-weight: 600;"
                        (click)="toggleSection(sec.sectionId)"
                      >
                        <span>{{ sec.sectionName }}</span>
                        <span>{{ isSectionOpen(sec.sectionId) ? '▾' : '▸' }}</span>
                      </div>

                      @if (isSectionOpen(sec.sectionId)) {
                        <div class="fields-grid" style="margin-top: 12px;">
                          @for (cf of sec.fields; track cf.fieldId) {
                            <div class="field-item">
                              <label>
                                {{ cf.fieldLabel }}
                                @if (cf.isRequired) { <span style="color: #dc2626;">*</span> }
                              </label>
                              @switch (cf.fieldType) {
                                @case ('textarea') {
                                  <textarea
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                    rows="2"
                                  ></textarea>
                                }
                                @case ('number') {
                                  <input
                                    type="number"
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  />
                                }
                                @case ('date') {
                                  <input
                                    type="date"
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  />
                                }
                                @case ('dropdown') {
                                  <select
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  >
                                    <option value="">-- Select --</option>
                                    @for (opt of cf.options; track opt.optionId) {
                                      <option [value]="opt.optionLabel">{{ opt.optionLabel }}</option>
                                    }
                                  </select>
                                }
                                @case ('multiselect') {
                                  <div style="display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px;">
                                    @for (opt of cf.options; track opt.optionId) {
                                      <label style="display: inline-flex; align-items: center; gap: 6px; font-weight: 400;">
                                        <input
                                          type="checkbox"
                                          [checked]="isMultiOptionSelected(cf.fieldName, opt.optionLabel)"
                                          (change)="toggleMultiOption(cf.fieldName, opt.optionLabel)"
                                        />
                                        {{ opt.optionLabel }}
                                      </label>
                                    }
                                  </div>
                                }
                                @case ('checkbox') {
                                  <div style="display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px;">
                                    @for (opt of cf.options; track opt.optionId) {
                                      <label style="display: inline-flex; align-items: center; gap: 6px; font-weight: 400;">
                                        <input
                                          type="checkbox"
                                          [checked]="isMultiOptionSelected(cf.fieldName, opt.optionLabel)"
                                          (change)="toggleMultiOption(cf.fieldName, opt.optionLabel)"
                                        />
                                        {{ opt.optionLabel }}
                                      </label>
                                    }
                                  </div>
                                }
                                @case ('radio') {
                                  <div style="display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px;">
                                    @for (opt of cf.options; track opt.optionId) {
                                      <label style="display: inline-flex; align-items: center; gap: 6px; font-weight: 400;">
                                        <input
                                          type="radio"
                                          [name]="'cf_' + cf.fieldName"
                                          [value]="opt.optionLabel"
                                          [(ngModel)]="customFieldValues[cf.fieldName]"
                                        />
                                        {{ opt.optionLabel }}
                                      </label>
                                    }
                                  </div>
                                }
                                @default {
                                  <input
                                    type="text"
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  />
                                }
                              }
                            </div>
                          }
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </section>
          }

          <section class="section-card">
            <div class="section-banner">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M7 8h10" />
                <path d="M7 12h10" />
                <path d="M7 16h6" />
              </svg>
              <h2>Additional Details</h2>
            </div>

            @if (basicDetailsOpen()) {
              <div class="fields-grid">
              <div class="field-item">
                <label for="company_name">COMPANY NAME</label>
                <input
                  id="company_name"
                  name="company_name"
                  type="text"
                  list="companyOptionsList"
                  placeholder="Enter or select company"
                  [(ngModel)]="companyName"
                />
                <datalist id="companyOptionsList">
                  @for (comp of companyOptions(); track comp) {
                    <option [value]="comp">{{ comp }}</option>
                  }
                </datalist>
              </div>

              <div class="field-item">
                <label for="assigned_to_name">ASSIGNED TO</label>
                <select id="assigned_to_name" name="assigned_to_name" [(ngModel)]="assignedToName">
                  <option value="">-- Select Assignee --</option>
                  @for (person of assigneeOptions(); track person) {
                    <option [value]="person">{{ person }}</option>
                  }
                </select>
              </div>

              <div class="field-item">
                <label for="branch_name">BRANCH NAME</label>
                <select id="branch_name" name="branch_name" [(ngModel)]="branchName">
                  <option value="">-- Select Branch --</option>
                  @for (b of branchOptions(); track b) {
                    <option [value]="b">{{ b }}</option>
                  }
                </select>
              </div>

              <div class="field-item">
                <label for="department_name">DEPARTMENT NAME</label>
                <select id="department_name" name="department_name" [(ngModel)]="departmentName">
                  <option value="">-- Select Department --</option>
                  @for (d of departmentOptions(); track d) {
                    <option [value]="d">{{ d }}</option>
                  }
                </select>
              </div>

              <div class="field-item">
                <label for="follow_up_date">FOLLOW-UP DATE</label>
                <input
                  id="follow_up_date"
                  name="follow_up_date"
                  type="datetime-local"
                  [(ngModel)]="followUpDate"
                />
              </div>

              <div class="field-item full-span">
                <label for="loss_reason">LOSS REASON / REMARKS</label>
                <textarea
                  id="loss_reason"
                  name="loss_reason"
                  rows="3"
                  placeholder="Enter remarks or loss reason..."
                  [(ngModel)]="lossReason"
                ></textarea>
              </div>
            </div>
            }
          </section>

          @if (customFieldSections().length > 0) {
            <section class="section-card">
              <div
                class="section-banner"
                style="cursor: pointer; display: flex; justify-content: space-between; align-items: center;"
                (click)="customFieldsOpen.set(!customFieldsOpen())"
              >
                <span>Custom Fields</span>
                <span>{{ customFieldsOpen() ? '▾' : '▸' }}</span>
              </div>

              @if (customFieldsOpen()) {
                <div style="display: flex; flex-direction: column; gap: 12px; padding: 14px;">
                  @for (sec of customFieldSections(); track sec.sectionId) {
                    <div
                      style="border: 1px solid var(--color-border, #e2e8f0); border-radius: 10px; padding: 12px;"
                    >
                      <div
                        style="cursor: pointer; display: flex; justify-content: space-between; align-items: center; font-weight: 600;"
                        (click)="toggleSection(sec.sectionId)"
                      >
                        <span>{{ sec.sectionName }}</span>
                        <span>{{ isSectionOpen(sec.sectionId) ? '▾' : '▸' }}</span>
                      </div>

                      @if (isSectionOpen(sec.sectionId)) {
                        <div class="fields-grid" style="margin-top: 12px;">
                          @for (cf of sec.fields; track cf.fieldId) {
                            <div class="field-item">
                              <label>
                                {{ cf.fieldLabel }}
                                @if (cf.isRequired) { <span style="color: #dc2626;">*</span> }
                              </label>
                              @switch (cf.fieldType) {
                                @case ('textarea') {
                                  <textarea
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                    rows="2"
                                  ></textarea>
                                }
                                @case ('number') {
                                  <input
                                    type="number"
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  />
                                }
                                @case ('date') {
                                  <input
                                    type="date"
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  />
                                }
                                @case ('dropdown') {
                                  <select
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  >
                                    <option value="">-- Select --</option>
                                    @for (opt of cf.options; track opt.optionId) {
                                      <option [value]="opt.optionLabel">{{ opt.optionLabel }}</option>
                                    }
                                  </select>
                                }
                                @case ('multiselect') {
                                  <div style="display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px;">
                                    @for (opt of cf.options; track opt.optionId) {
                                      <label style="display: inline-flex; align-items: center; gap: 6px; font-weight: 400;">
                                        <input
                                          type="checkbox"
                                          [checked]="isMultiOptionSelected(cf.fieldName, opt.optionLabel)"
                                          (change)="toggleMultiOption(cf.fieldName, opt.optionLabel)"
                                        />
                                        {{ opt.optionLabel }}
                                      </label>
                                    }
                                  </div>
                                }
                                @case ('checkbox') {
                                  <div style="display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px;">
                                    @for (opt of cf.options; track opt.optionId) {
                                      <label style="display: inline-flex; align-items: center; gap: 6px; font-weight: 400;">
                                        <input
                                          type="checkbox"
                                          [checked]="isMultiOptionSelected(cf.fieldName, opt.optionLabel)"
                                          (change)="toggleMultiOption(cf.fieldName, opt.optionLabel)"
                                        />
                                        {{ opt.optionLabel }}
                                      </label>
                                    }
                                  </div>
                                }
                                @case ('radio') {
                                  <div style="display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px;">
                                    @for (opt of cf.options; track opt.optionId) {
                                      <label style="display: inline-flex; align-items: center; gap: 6px; font-weight: 400;">
                                        <input
                                          type="radio"
                                          [name]="'cf_' + cf.fieldName"
                                          [value]="opt.optionLabel"
                                          [(ngModel)]="customFieldValues[cf.fieldName]"
                                        />
                                        {{ opt.optionLabel }}
                                      </label>
                                    }
                                  </div>
                                }
                                @default {
                                  <input
                                    type="text"
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  />
                                }
                              }
                            </div>
                          }
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </section>
          }

          <section class="section-card">
            <div class="section-banner">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              <h2>Follow-up Required</h2>
            </div>

            <label class="checkbox-label">
              <input
                type="checkbox"
                name="is_follow"
                [(ngModel)]="isFollow"
              />
              <span>Follow-up Required</span>
            </label>
          </section>
        </div>

        <footer class="bottom-bar">
          <button
            type="button"
            class="btn-cancel"
            [disabled]="saving()"
            (click)="onCancel()"
          >
            Cancel
          </button>

          <button
            type="submit"
            class="btn-save"
            [disabled]="saving() || loadingLead()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>{{ saving() ? 'Saving...' : isEditMode() ? 'Update Lead' : 'Save Lead' }}</span>
          </button>
        </footer>
      </form>
    </div>
  `,
  styles: [
    `
      .lead-editor-page {
        min-height: 100vh;
        background: #f8fafc;
        color: #0f172a;
        display: flex;
        flex-direction: column;
      }
      .top-bar {
        background: #ffffff;
        border-bottom: 1px solid #e2e8f0;
        padding: 0.7rem 1.5rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
      }
      .identity-group {
        display: flex;
        align-items: center;
        gap: 0.7rem;
      }
      .lead-badge-icon {
        width: 34px;
        height: 34px;
        border-radius: 9px;
        background: #10b981;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .lead-badge-icon svg {
        width: 18px;
        height: 18px;
      }
      .identity-group h1 {
        margin: 0;
        font-size: 0.96rem;
        font-weight: 700;
      }
      .close-btn {
        width: 30px;
        height: 30px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: #64748b;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .close-btn:hover:not(:disabled) {
        background: #f1f5f9;
        color: #0f172a;
      }
      .close-btn svg {
        width: 16px;
        height: 16px;
      }
      .lead-form {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      .sections-wrap {
        padding: 1rem 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }
      .section-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 0.85rem 1rem 1rem;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
      }
      .section-banner {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        background: #f8faff;
        border: 1px dashed #dbeafe;
        border-radius: 8px;
        padding: 0.42rem 0.75rem;
        margin-bottom: 0.85rem;
        color: #4f46e5;
      }
      .section-banner svg {
        width: 13px;
        height: 13px;
        flex-shrink: 0;
      }
      .section-banner h2 {
        margin: 0;
        font-size: 0.74rem;
        font-weight: 700;
        color: #1e293b;
      }
      .fields-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.75rem 1rem;
      }
      .field-item {
        display: flex;
        flex-direction: column;
        gap: 0.28rem;
      }
      .full-span {
        grid-column: 1 / -1;
      }
      label {
        font-size: 0.66rem;
        font-weight: 700;
        letter-spacing: 0.03em;
        color: #64748b;
      }
      .req {
        color: #dc2626;
      }
      input:not([type='checkbox']),
      select,
      textarea {
        width: 100%;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        font-size: 0.78rem;
        font-family: inherit;
        color: #0f172a;
        background: #ffffff;
        outline: none;
      }
      input:not([type='checkbox']),
      select {
        height: 34px;
        padding: 0 0.7rem;
      }
      textarea {
        padding: 0.5rem 0.7rem;
        resize: vertical;
        min-height: 68px;
      }
      input:not([type='checkbox']):focus,
      select:focus,
      textarea:focus {
        border-color: #4f46e5;
        box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.12);
      }
      input.has-error {
        border-color: #dc2626;
      }
      .error-text {
        font-size: 0.68rem;
        color: #dc2626;
      }
      .checkbox-label {
        display: inline-flex;
        align-items: center;
        gap: 0.48rem;
        font-size: 0.78rem;
        font-weight: 600;
        letter-spacing: 0;
        color: #334155;
        cursor: pointer;
      }
      .checkbox-label input[type='checkbox'] {
        width: 14px;
        height: 14px;
        accent-color: #10b981;
        cursor: pointer;
      }
      .bottom-bar {
        margin-top: auto;
        background: #ffffff;
        border-top: 1px solid #e2e8f0;
        padding: 0.75rem 1.5rem;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 0.6rem;
      }
      .btn-save,
      .btn-cancel {
        height: 34px;
        padding: 0 1.05rem;
        border-radius: 8px;
        font-size: 0.78rem;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        cursor: pointer;
      }
      .btn-save svg {
        width: 14px;
        height: 14px;
      }
      .btn-save {
        border: none;
        background: #10b981;
        color: #ffffff;
      }
      .btn-save:hover:not(:disabled) {
        background: #059669;
      }
      .btn-cancel {
        border: 1px solid #e2e8f0;
        background: #ffffff;
        color: #475569;
      }
      .btn-cancel:hover:not(:disabled) {
        background: #f8fafc;
      }
      .btn-save:disabled,
      .btn-cancel:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      @media (max-width: 960px) {
        .fields-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 640px) {
        .top-bar,
        .sections-wrap,
        .bottom-bar {
          padding-left: 1rem;
          padding-right: 1rem;
        }
        .fields-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class AddLeadComponent implements OnInit {
  private readonly leadService = inject(LeadService);
  private readonly alertService = inject(AlertService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly statusOptions = this.leadService.statusOptions;
  readonly assigneeOptions = this.leadService.assigneeOptions;
  readonly countryOptions = this.leadService.countryOptions;
  readonly companyOptions = this.leadService.companyOptions;
  readonly branchOptions = this.leadService.branchOptions;
  readonly departmentOptions = this.leadService.departmentOptions;
  readonly enquiryOptions = this.leadService.enquiryOptions;

  readonly submitted = signal(false);
  readonly isEditMode = signal(false);
  readonly loadingLead = signal(false);
  readonly saving = signal(false);

  private editingId: number | null = null;
  private preservedPriority: LeadPriority = '';
  private preservedStatusType = '';
  private preservedUserList = '';

  leadName = '';
  countryCode = '';
  phone = '';
  email = '';
  address = '';
  assignedToName = '';
  companyName = '';
  branchName = '';
  private readonly api = inject(ApiService);
  departmentName = '';
  sourceName = '';
  enquiryForName = '';
  selectedEnquiryItems: DropdownOption[] = [];
  readonly customFieldSections = signal<any[]>([]);
  readonly customFieldsOpen = signal(true);
  readonly basicDetailsOpen = signal(true);
  readonly addressOpen = signal(true);
  readonly additionalDetailsOpen = signal(true);
  readonly collapsedSections = signal<Set<number>>(new Set());
  customFieldValues: Record<string, any> = {};

  toggleSection(sectionId: number): void {
    const next = new Set(this.collapsedSections());
    if (next.has(sectionId)) {
      next.delete(sectionId);
    } else {
      next.add(sectionId);
    }
    this.collapsedSections.set(next);
  }

  isSectionOpen(sectionId: number): boolean {
    return !this.collapsedSections().has(sectionId);
  }

  isMultiOptionSelected(fieldName: string, optionLabel: string): boolean {
    const raw = this.customFieldValues[fieldName];
    const arr = Array.isArray(raw)
      ? raw
      : typeof raw === 'string' && raw
        ? raw.split(',').map((s) => s.trim())
        : [];
    return arr.includes(optionLabel);
  }

  toggleMultiOption(fieldName: string, optionLabel: string): void {
    const raw = this.customFieldValues[fieldName];
    const arr: string[] = Array.isArray(raw)
      ? [...raw]
      : typeof raw === 'string' && raw
        ? raw.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
    const idx = arr.indexOf(optionLabel);
    if (idx >= 0) {
      arr.splice(idx, 1);
    } else {
      arr.push(optionLabel);
    }
    this.customFieldValues[fieldName] = arr.join(', ');
  }

  onEnquirySelectionChange(items: DropdownOption[]): void {
    this.selectedEnquiryItems = items;
    this.enquiryForName = items.map((i) => i.label).join(', ');
  }

  loadCustomFieldsForEnquiries(items: DropdownOption[]): void {
    const ids = items.map((i) => i.id).filter(Boolean);
    if (ids.length === 0) {
      this.customFieldSections.set([]);
      return;
    }
    const isCreate = !this.isEditMode();
    this.api
      .get<{ success: boolean; data: any[] }>(
        `/shared/leads/custom-fields?efIds=${ids.join(',')}&isCreate=${isCreate ? 1 : 0}`
      )
      .subscribe({
        next: (res) => this.customFieldSections.set(res?.data ?? []),
      });
  }
  statusName: LeadStatus = '';
  followUpDate = '';
  lossReason = '';
  isFollow = false;

  ngOnInit(): void {
    this.leadService.loadOptions().subscribe({ error: () => {} });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) return;

    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) {
      void this.router.navigate(['/leads']);
      return;
    }

    this.isEditMode.set(true);
    this.editingId = id;
    this.loadingLead.set(true);

    this.leadService
      .fetchLeadById(id)
      .pipe(finalize(() => this.loadingLead.set(false)))
      .subscribe({
        next: (existing) => {
          this.leadName = existing.leadName;
          this.countryCode = existing.countryCode;
          this.phone = existing.phone || existing.phoneNumber;
          this.email = existing.email;
          this.address = existing.address;
          this.assignedToName = existing.assignedToName || existing.assignedTo;
          this.companyName = existing.companyName;
          this.branchName = existing.branchName;
          this.departmentName = existing.departmentName;
          this.enquiryForName = existing.enquiryForName || existing.enquiryFor;
          this.statusName = existing.statusName;
          this.followUpDate = existing.followUpDate;
          this.lossReason = existing.lossReason;
          this.isFollow = existing.isFollow;
          this.preservedPriority = existing.priorityName || existing.priority;
          this.preservedStatusType = existing.statusTypeName;
          this.preservedUserList = existing.userList;
        },
        error: () => {
          void this.router.navigate(['/leads']);
        },
      });
  }

  onSubmit(): void {
    if (this.saving() || this.loadingLead()) {
      return;
    }

    this.submitted.set(true);
    if (!this.leadName.trim() || !this.phone.trim()) {
      return;
    }

    const payload = {
      leadName: this.leadName,
      countryCode: this.countryCode,
      phone: this.phone,
      email: this.email,
      address: this.address,
      assignedToName: this.assignedToName,
      userList: this.preservedUserList,
      companyName: this.companyName,
      branchName: this.branchName,
      departmentName: this.departmentName,
      enquiryForName: this.enquiryForName,
      statusName: this.statusName,
      statusTypeName: this.preservedStatusType,
      priorityName: this.preservedPriority,
      followUpDate: this.followUpDate,
      lossReason: this.lossReason,
      isFollow: this.isFollow,
    };

    this.saving.set(true);

    if (this.isEditMode() && this.editingId !== null) {
      this.leadService
        .updateLead(this.editingId, payload)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: (updated) => {
            void this.alertService
              .success(`Lead "${updated.leadName}" has been updated.`, 'Lead Updated')
              .then(() => {
                void this.router.navigate(['/leads']);
              });
          },
          error: () => {
            // Error alert handled by ApiService
          },
        });
      return;
    }

    this.leadService
      .addLead(payload)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (created) => {
          void this.alertService
            .success(`Lead "${created.leadName}" has been saved.`, 'Lead Saved')
            .then(() => {
              void this.router.navigate(['/leads']);
            });
        },
        error: () => {
          // Error alert handled by ApiService
        },
      });
  }

  onCancel(): void {
    void this.router.navigate(['/leads']);
  }
}
