import { Injectable, signal } from '@angular/core';

export type NotificationTone = 'success' | 'info' | 'error';

export interface NotificationItem {
  id: number;
  message: string;
  tone: NotificationTone;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly notificationsSignal = signal<NotificationItem[]>([]);
  private nextId = 1;

  readonly notifications = this.notificationsSignal.asReadonly();

  show(message: string, tone: NotificationTone = 'info', durationMs = 3500): void {
    const id = this.nextId++;

    this.notificationsSignal.update((currentNotifications) => [
      ...currentNotifications,
      { id, message, tone },
    ]);

    window.setTimeout(() => {
      this.dismiss(id);
    }, durationMs);
  }

  dismiss(id: number): void {
    this.notificationsSignal.update((currentNotifications) =>
      currentNotifications.filter((notification) => notification.id !== id),
    );
  }
}
