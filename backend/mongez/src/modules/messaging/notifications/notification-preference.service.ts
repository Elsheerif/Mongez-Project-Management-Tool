import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

type Channel = 'inApp' | 'email' | 'push' | 'whatsapp' | 'telegram';

interface ChannelPrefs {
  inApp?: boolean;
  email?: boolean;
  push?: boolean;
  whatsapp?: boolean;
  telegram?: boolean;
}

interface QuietHoursConfig {
  enabled?: boolean;
  // Settings-API field names
  startTime?: string;
  endTime?: string;
  weekendNotifications?: boolean;
  // Legacy field names (back-compat)
  start?: string;
  end?: string;
  timezone?: string;
}

/**
 * NotificationPreferenceService — Per-user, per-event notification routing.
 *
 * This service:
 * - Resolves whether a channel is enabled for a specific event type
 * - Respects per-user NotificationPreference.settings
 * - Enforces quiet hours (suppresses non-critical events outside working hours)
 * - Provides sensible defaults when no user preference exists
 */
@Injectable()
export class NotificationPreferenceService {
  /**
   * Default channel preferences per event type.
   * These are used when the user hasn't customized their settings.
   */
  private readonly DEFAULT_PREFS: Record<string, ChannelPrefs> = {
    TASK_ASSIGNED: {
      inApp: true,
      email: true,
      push: true,
      whatsapp: true,
      telegram: true,
    },
    TASK_DUE: {
      inApp: true,
      email: true,
      push: true,
      whatsapp: true,
      telegram: true,
    },
    TASK_UPDATED: {
      inApp: true,
      email: false,
      push: true,
      whatsapp: false,
      telegram: false,
    },
    APPROVAL_REQUESTED: {
      inApp: true,
      email: true,
      push: true,
      whatsapp: true,
      telegram: true,
    },
    APPROVAL_RESOLVED: {
      inApp: true,
      email: true,
      push: true,
      whatsapp: true,
      telegram: true,
    },
    COMMENT_MENTION: {
      inApp: true,
      email: false,
      push: true,
      whatsapp: false,
      telegram: false,
    },
    FILE_UPLOADED: {
      inApp: true,
      email: false,
      push: false,
      whatsapp: false,
      telegram: false,
    },
    AI_INSIGHT: {
      inApp: true,
      email: false,
      push: false,
      whatsapp: false,
      telegram: false,
    },
    WORKFLOW_APPROVAL_REQUEST: {
      inApp: true,
      email: true,
      push: true,
      whatsapp: true,
      telegram: true,
    },
    SYSTEM: {
      inApp: true,
      email: true,
      push: false,
      whatsapp: false,
      telegram: false,
    },
  };

  /**
   * Critical event types that bypass quiet hours.
   */
  private readonly CRITICAL_EVENTS = new Set([
    'APPROVAL_REQUESTED',
    'WORKFLOW_APPROVAL_REQUEST',
    'SYSTEM',
  ]);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Check if a channel is enabled for a given user and event type.
   *
   * @param userId User ID
   * @param eventType Notification event type (e.g. TASK_ASSIGNED)
   * @param channel Channel to check
   * @param priority Event priority (optional, defaults to NORMAL)
   * @returns true if the channel should be used for this notification
   */
  async isChannelEnabled(
    userId: string,
    eventType: string,
    channel: Channel,
    priority: 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL' = 'NORMAL',
  ): Promise<boolean> {
    // Get user preference (if exists)
    const pref = await this.prisma.notificationPreference.findUnique({
      where: { userId },
      select: { preferences: true, quietHours: true },
    });

    // Resolve enabled channels from user prefs or defaults
    const userPrefs = (pref?.preferences as Record<string, ChannelPrefs> | undefined) ?? {};
    const eventPrefs = userPrefs[eventType] ?? this.DEFAULT_PREFS[eventType];
    const enabled = eventPrefs?.[channel] ?? this.DEFAULT_PREFS[eventType]?.[channel] ?? false;

    if (!enabled) return false;

    // Check quiet hours (skip for critical events and in-app channel)
    if (channel !== 'inApp' && !this.CRITICAL_EVENTS.has(eventType) && priority !== 'CRITICAL') {
      if (this.isSuppressedByQuietHours(pref?.quietHours as QuietHoursConfig | null)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Decide whether the current moment is suppressed by the user's quiet-hours
   * configuration. Tolerant of both the settings-API field names
   * (`startTime`/`endTime`/`enabled`/`weekendNotifications`) and any legacy
   * `start`/`end` shape. Returns false (not suppressed) on missing/malformed data
   * so a bad record can never throw and fail the notification job.
   */
  private isSuppressedByQuietHours(quietHours: QuietHoursConfig | null | undefined): boolean {
    if (!quietHours || typeof quietHours !== 'object') {
      return false;
    }

    // Master switch — nothing is suppressed unless quiet hours are enabled.
    if (quietHours.enabled === false) {
      return false;
    }

    const timezone = quietHours.timezone || 'UTC';
    const now = new Date();

    // Weekend suppression: if weekend notifications are disabled and today is a
    // weekend (in the user's timezone), suppress the whole day.
    if (quietHours.weekendNotifications === false && this.isWeekend(now, timezone)) {
      return true;
    }

    const start = quietHours.startTime ?? quietHours.start;
    const end = quietHours.endTime ?? quietHours.end;

    // Without a valid time window we only apply weekend logic (handled above).
    if (!this.isValidTime(start) || !this.isValidTime(end)) {
      return false;
    }

    // If quiet hours were never explicitly enabled AND no weekend rule matched,
    // treat a stored window with enabled===undefined as active (back-compat).
    const currentMinutes = this.minutesOfDay(now, timezone);
    if (currentMinutes === null) {
      return false;
    }

    const startMinutes = this.timeToMinutes(start as string);
    const endMinutes = this.timeToMinutes(end as string);

    if (startMinutes > endMinutes) {
      // Overnight window (e.g. 22:00 - 07:00)
      return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
    }

    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  }

  private isValidTime(value: unknown): value is string {
    return typeof value === 'string' && /^\d{1,2}:\d{2}$/.test(value);
  }

  private timeToMinutes(value: string): number {
    const [h, m] = value.split(':').map(Number);
    return h * 60 + m;
  }

  private minutesOfDay(now: Date, timezone: string): number | null {
    try {
      const timeStr = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(now);
      const [hour, minute] = timeStr.split(':').map(Number);
      if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
        return null;
      }
      return hour * 60 + minute;
    } catch {
      return null;
    }
  }

  private isWeekend(now: Date, timezone: string): boolean {
    try {
      const weekday = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        weekday: 'short',
      }).format(now);
      return weekday === 'Sat' || weekday === 'Sun';
    } catch {
      const day = now.getUTCDay();
      return day === 0 || day === 6;
    }
  }

  /**
   * Get all enabled channels for a user and event type.
   *
   * @param userId User ID
   * @param eventType Notification event type
   * @param priority Event priority (optional)
   * @returns Array of enabled channel names
   */
  async getEnabledChannels(
    userId: string,
    eventType: string,
    priority: 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL' = 'NORMAL',
  ): Promise<Channel[]> {
    const channels: Channel[] = ['inApp', 'email', 'push', 'whatsapp', 'telegram'];
    const enabled: Channel[] = [];

    for (const channel of channels) {
      if (await this.isChannelEnabled(userId, eventType, channel, priority)) {
        enabled.push(channel);
      }
    }

    return enabled;
  }
}
