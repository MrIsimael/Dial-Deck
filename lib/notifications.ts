import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Watch } from './db';
import { parseDateString } from './parse';

const BATTERY_CHANNEL_ID = 'battery-reminders';
const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_BEFORE_EXPIRY = 30;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function scheduleBatteryReminder(
  watch: Pick<Watch, 'brand' | 'model_name' | 'battery_type' | 'last_battery_change' | 'estimated_battery_years'>,
): Promise<string | null> {
  if (!watch.last_battery_change || !watch.estimated_battery_years || watch.estimated_battery_years <= 0) {
    return null;
  }

  const lastBatteryChange = parseDateString(watch.last_battery_change);
  if (!lastBatteryChange) return null;

  const expirationDate = new Date(
    lastBatteryChange.getTime() + watch.estimated_battery_years * 365.25 * DAY_MS,
  );
  const reminderDate = new Date(expirationDate.getTime() - DAYS_BEFORE_EXPIRY * DAY_MS);

  if (reminderDate.getTime() <= Date.now()) return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(BATTERY_CHANNEL_ID, {
      name: 'Battery reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: null,
    });
  }

  const permissions = await Notifications.getPermissionsAsync();
  const finalPermissions = permissions.granted
    ? permissions
    : await Notifications.requestPermissionsAsync();

  if (!finalPermissions.granted) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Battery Check',
      body: `Battery Check: Your ${watch.brand} ${watch.model_name} will need a new ${watch.battery_type || 'watch'} battery soon!`,
      data: { type: 'battery-reminder', brand: watch.brand, model: watch.model_name },
      ...(Platform.OS === 'android' ? { channelId: BATTERY_CHANNEL_ID } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: reminderDate,
    },
  });
}
