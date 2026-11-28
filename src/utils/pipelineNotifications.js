import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const CHANNEL_ID = 'pipelines';

export async function ensureNotificationPermission() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Pipeline Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 250, 250],
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

/**
 * Computes the trigger Date for a pipeline reminder:
 * - 9:00 AM local time on the pipeline date
 * - If the pipeline date is today and 9:00 AM already passed, triggers 10 seconds from now
 * - Returns null if the pipeline date is strictly in the past (before today)
 */
function getReminderDate(dateStr) {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;

  const target = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
    9,
    0,
    0,
    0
  );

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  if (target < startOfToday) {
    return null; // Past date
  }

  if (target <= now) {
    // Same day after 9 AM -> remind shortly
    return new Date(now.getTime() + 10 * 1000);
  }

  return target;
}

export async function schedulePipelineReminder({ date, occasion }) {
  try {
    const granted = await ensureNotificationPermission();
    if (!granted) return '';

    const triggerDate = getReminderDate(date);
    if (!triggerDate) return '';

    const text = String(occasion || '').trim();
    if (!text) return '';

    const body = /^today\b/i.test(text) ? text : `Today ${text}`;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Today's Pipeline Reminder",
        body,
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
      },
    });

    return id || '';
  } catch {
    return '';
  }
}

export async function cancelPipelineReminder(notificationId) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // ignore if already fired or missing
  }
}
