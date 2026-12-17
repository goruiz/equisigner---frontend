import { Injectable, inject } from '@angular/core';
import { MessageService } from 'primeng/api';

export type ToastSeverity = 'success' | 'info' | 'warn' | 'error';

/** Clave del `p-toast` global del shell (ver `ShellComponent`). */
export const TOAST_KEY = 'alert';
const TOAST_LIFE_MS = 5000;

/** Helper único de notificaciones: un solo toast visible a la vez, 5 s de duración. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly messages = inject(MessageService);

  show(severity: ToastSeverity, summary: string, detail: string): void {
    this.messages.clear();
    this.messages.add({ key: TOAST_KEY, severity, summary, detail, life: TOAST_LIFE_MS });
  }

  success(summary: string, detail: string): void {
    this.show('success', summary, detail);
  }
  info(summary: string, detail: string): void {
    this.show('info', summary, detail);
  }
  warn(summary: string, detail: string): void {
    this.show('warn', summary, detail);
  }
  error(summary: string, detail: string): void {
    this.show('error', summary, detail);
  }
}
