import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AlertService } from '../../../../services/alert.service';
import { ChatbotSelectComponent, ChatbotSelectOption } from '../../components/chatbot-select/chatbot-select.component';
import { ActionButtonComponent } from '../../../../shared/components/action-button/action-button.component';
import { ChatbotApiService } from '../../services/chatbot-api.service';
import { Chatbot, FlowNode, FlowNodeType } from '../../services/chatbot.models';

@Component({
  selector: 'app-flow-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ChatbotSelectComponent, ActionButtonComponent],
  templateUrl: './flow-editor.component.html',
  styleUrl: './flow-editor.component.scss',
})
export class FlowEditorComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly chatbotApi = inject(ChatbotApiService);
  private readonly alertService = inject(AlertService);

  readonly nodeTypes: Array<{ type: FlowNodeType; label: string }> = [
    { type: 'message', label: 'Message' },
    { type: 'interactive', label: 'Buttons (Interactive)' },
    { type: 'collect_input', label: 'Collect Input' },
    { type: 'condition', label: 'Condition' },
    { type: 'transfer', label: 'Transfer to Agent' },
    { type: 'end', label: 'End' },
  ];

  readonly nodeTypeOptions: ChatbotSelectOption[] = this.nodeTypes.map((nt) => ({
    label: nt.label,
    value: nt.type,
  }));

  getStepTargetOptions(emptyLabel: string, excludeNodeId?: string, includeType = false): ChatbotSelectOption[] {
    const list = this.nodes()
      .filter((t) => !excludeNodeId || t.id !== excludeNodeId)
      .map((t) => ({
        label: includeType ? `→ ${t.id} (${t.type})` : `→ ${t.id}`,
        value: t.id,
      }));
    return [{ label: emptyLabel, value: null }, ...list];
  }

  readonly bot = signal<Chatbot | null>(null);
  readonly nodes = signal<FlowNode[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);

  // Delete-reference warning modal
  readonly pendingDeleteNode = signal<{ node: FlowNode; refs: string[] } | null>(null);

  readonly validation = computed(() => {
    const list = this.nodes();
    const botChannel = this.bot()?.channel || 'whatsapp';
    const errors: string[] = [];
    const warnings: string[] = [];
    const ids = new Set<string>();

    for (const node of list) {
      const id = (node.id || '').trim();
      if (!id) {
        errors.push('Every step must have a non-empty Step ID.');
      } else if (ids.has(id)) {
        errors.push(`Duplicate Step ID "${id}".`);
      } else {
        ids.add(id);
      }
    }

    for (const node of list) {
      if (node.next && !ids.has(node.next)) {
        errors.push(`Step "${node.id}" links to missing next step "${node.next}".`);
      }

      if (node.type === 'interactive') {
        const btns = node.buttons || [];
        if (btns.length === 0) {
          warnings.push(`Interactive step "${node.id}" has no buttons yet.`);
        }
        if (btns.length > 3) {
          errors.push(`Step "${node.id}" exceeds the maximum of 3 buttons.`);
        }
        btns.forEach((btn, idx) => {
          if (!btn.title?.trim()) {
            errors.push(`Step "${node.id}" button #${idx + 1} needs a title.`);
          }
          if (btn.next && !ids.has(btn.next)) {
            errors.push(
              `Step "${node.id}" button "${btn.title || idx + 1}" links to missing step "${btn.next}".`
            );
          }
          if (botChannel === 'whatsapp' && btn.title && btn.title.trim().length > 20) {
            warnings.push(
              `Step "${node.id}" button "${btn.title}" is ${btn.title.trim().length} chars (WhatsApp limit is 20 chars).`
            );
          }
        });
      }

      if (node.type === 'condition') {
        (node.rules || []).forEach((rule, idx) => {
          if (!rule.match?.trim()) {
            errors.push(`Condition "${node.id}" rule #${idx + 1} needs a match keyword.`);
          }
          if (rule.next && !ids.has(rule.next)) {
            errors.push(`Condition "${node.id}" rule #${idx + 1} links to missing step "${rule.next}".`);
          }
        });
        if (node.default && !ids.has(node.default)) {
          errors.push(`Condition "${node.id}" default links to missing step "${node.default}".`);
        }
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.loading.set(false);
      return;
    }
    this.loadBot(id);
  }

  loadBot(id: number): void {
    this.loading.set(true);
    this.chatbotApi
      .getChatbot(id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.bot.set(res.data);
          const loadedNodes = (res.data.flow?.nodes || []).map((n) => ({
            ...n,
            buttons: n.buttons ? n.buttons.map((b) => ({ ...b })) : [],
            rules: n.rules ? n.rules.map((r) => ({ ...r })) : [],
          }));
          this.nodes.set(loadedNodes);
        },
        error: () => {},
      });
  }

  addStep(type: FlowNodeType): void {
    const existing = this.nodes();
    let idx = existing.length + 1;
    let newId = `step_${idx}`;
    const used = new Set(existing.map((n) => n.id));
    while (used.has(newId)) {
      idx += 1;
      newId = `step_${idx}`;
    }

    const step: FlowNode = {
      id: newId,
      type,
      content: this.defaultContentFor(type),
      next: null,
      buttons:
        type === 'interactive'
          ? [{ id: `${newId}_btn_1`, title: 'Option 1', next: null }]
          : [],
      rules: type === 'condition' ? [{ match: 'yes', next: null }] : [],
      default: null,
      variable: type === 'collect_input' ? `input_${idx}` : null,
    };

    this.nodes.set([...existing, step]);
  }

  private defaultContentFor(type: FlowNodeType): string {
    switch (type) {
      case 'interactive':
        return 'Please choose an option:';
      case 'collect_input':
        return 'Please share your details:';
      case 'condition':
        return '';
      case 'transfer':
        return 'Connecting you to our team. An agent will assist you shortly.';
      case 'end':
        return 'Thank you for contacting Solaris! Have a great day.';
      case 'message':
      default:
        return 'Hello! Welcome to Solaris.';
    }
  }

  onNodeTypeChange(node: FlowNode): void {
    if (node.type === 'interactive' && (!node.buttons || node.buttons.length === 0)) {
      node.buttons = [{ id: `${node.id}_btn_1`, title: 'Option 1', next: null }];
    }
    if (node.type === 'condition' && (!node.rules || node.rules.length === 0)) {
      node.rules = [{ match: 'yes', next: null }];
    }
    if (node.type === 'transfer' || node.type === 'end') {
      node.next = null;
    }
    this.touchNodes();
  }

  moveStep(index: number, delta: -1 | 1): void {
    const list = [...this.nodes()];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    this.nodes.set(list);
  }

  duplicateStep(index: number): void {
    const existing = this.nodes();
    const source = existing[index];
    if (!source) return;

    const used = new Set(existing.map((n) => n.id));
    let n = existing.length + 1;
    let newId = `step_${n}`;
    while (used.has(newId)) {
      n += 1;
      newId = `step_${n}`;
    }

    const clone: FlowNode = {
      ...source,
      id: newId,
      buttons: (source.buttons || []).map((b, i) => ({
        ...b,
        id: `${newId}_btn_${i + 1}`,
      })),
      rules: (source.rules || []).map((r) => ({ ...r })),
    };

    const nextList = [...existing];
    nextList.splice(index + 1, 0, clone);
    this.nodes.set(nextList);
  }

  outgoingTargets(node: FlowNode): string[] {
    const set = new Set<string>();
    if (node.next) set.add(node.next);
    if (node.default) set.add(node.default);
    for (const b of node.buttons || []) {
      if (b.next) set.add(b.next);
    }
    for (const r of node.rules || []) {
      if (r.next) set.add(r.next);
    }
    return Array.from(set);
  }

  addButton(node: FlowNode): void {
    const btns = node.buttons || [];
    if (btns.length >= 3) {
      void this.alertService.warning('Maximum 3 buttons are allowed on an interactive step.');
      return;
    }
    const num = btns.length + 1;
    btns.push({ id: `${node.id}_btn_${num}`, title: `Option ${num}`, next: null });
    node.buttons = btns;
    this.touchNodes();
  }

  removeButton(node: FlowNode, btnIndex: number): void {
    node.buttons = (node.buttons || []).filter((_, i) => i !== btnIndex);
    this.touchNodes();
  }

  addRule(node: FlowNode): void {
    const rules = node.rules || [];
    rules.push({ match: '', next: null });
    node.rules = rules;
    this.touchNodes();
  }

  removeRule(node: FlowNode, ruleIndex: number): void {
    node.rules = (node.rules || []).filter((_, i) => i !== ruleIndex);
    this.touchNodes();
  }

  requestDeleteStep(node: FlowNode): void {
    const refs = this.findIncomingRefs(node.id);
    if (refs.length > 0) {
      this.pendingDeleteNode.set({ node, refs });
    } else {
      this.executeDeleteStep(node.id);
    }
  }

  cancelDeleteStep(): void {
    this.pendingDeleteNode.set(null);
  }

  confirmDeleteStep(): void {
    const pending = this.pendingDeleteNode();
    if (!pending) return;
    this.executeDeleteStep(pending.node.id);
    this.pendingDeleteNode.set(null);
  }

  private executeDeleteStep(targetId: string): void {
    const updated = this.nodes()
      .filter((n) => n.id !== targetId)
      .map((n) => ({
        ...n,
        next: n.next === targetId ? null : n.next,
        default: n.default === targetId ? null : n.default,
        buttons: (n.buttons || []).map((b) => (b.next === targetId ? { ...b, next: null } : b)),
        rules: (n.rules || []).map((r) => (r.next === targetId ? { ...r, next: null } : r)),
      }));
    this.nodes.set(updated);
  }

  private findIncomingRefs(targetId: string): string[] {
    const refs: string[] = [];
    for (const node of this.nodes()) {
      if (node.id === targetId) continue;
      const linked =
        node.next === targetId ||
        node.default === targetId ||
        (node.buttons || []).some((b) => b.next === targetId) ||
        (node.rules || []).some((r) => r.next === targetId);
      if (linked) refs.push(node.id);
    }
    return refs;
  }

  touchNodes(): void {
    this.nodes.set([...this.nodes()]);
  }

  saveFlow(): void {
    const currentBot = this.bot();
    if (!currentBot) return;

    const check = this.validation();
    if (!check.valid) {
      void this.alertService.error(check.errors[0]);
      return;
    }

    const cleanNodes: FlowNode[] = this.nodes().map((n) => {
      const base: FlowNode = {
        id: n.id.trim(),
        type: n.type,
        content: n.content || '',
        next: n.next || null,
      };
      if (n.type === 'interactive') {
        base.buttons = (n.buttons || []).slice(0, 3).map((b, idx) => ({
          id: b.id?.trim() || `${base.id}_btn_${idx + 1}`,
          title: b.title.trim(),
          next: b.next || null,
        }));
      }
      if (n.type === 'collect_input' && n.variable?.trim()) {
        base.variable = n.variable.trim();
      }
      if (n.type === 'condition') {
        base.rules = (n.rules || []).map((r) => ({
          match: r.match.trim(),
          next: r.next || null,
        }));
        base.default = n.default || null;
      }
      return base;
    });

    this.saving.set(true);
    this.chatbotApi
      .updateChatbot(currentBot.chatbotId, {
        flow: { nodes: cleanNodes, edges: [] },
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.bot.set(res.data);
          void this.alertService.success(
            res.warnings && res.warnings.length > 0
              ? `Flow saved with ${res.warnings.length} warning(s). Changes apply immediately.`
              : 'Flow saved! Changes apply instantly to incoming messages.'
          );
          void this.router.navigate(['/chatbot']);
        },
        error: () => {},
      });
  }
}
