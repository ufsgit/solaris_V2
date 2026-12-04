import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IntegrationCardSummary } from '../../../../models/integration.model';

export interface IntegrationMetaRow {
  label: string;
  value: string;
}

@Component({
  selector: 'app-integration-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './integration-card.component.html',
  styleUrl: './integration-card.component.scss',
})
export class IntegrationCardComponent {
  @Input({ required: true }) summary!: IntegrationCardSummary;
  @Input() metaRows: IntegrationMetaRow[] = [];

  @Output() readonly configure = new EventEmitter<void>();
  @Output() readonly toggleActive = new EventEmitter<void>();
  @Output() readonly testConnection = new EventEmitter<void>();
  @Output() readonly disconnect = new EventEmitter<void>();
}
