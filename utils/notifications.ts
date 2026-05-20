import { Platform } from 'react-native';

// Lazily required so expo-notifications' auto push-token registration
// side-effect doesn't run at module load time (throws in Expo Go SDK 53+).
function getNotifications() {
  return require('expo-notifications') as typeof import('expo-notifications');
}

export async function setupNotifications(): Promise<boolean> {
  try {
    const Notifications = getNotifications();

    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return false;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Finance Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function scheduleReminder(
  title: string,
  body: string,
  date: Date,
  recurring: boolean,
  frequency?: string
): Promise<string> {
  try {
    const Notifications = getNotifications();
    let trigger: any;

    if (recurring && frequency === 'monthly') {
      trigger = { day: date.getDate(), hour: date.getHours() || 9, minute: date.getMinutes() || 0, repeats: true };
    } else if (recurring && frequency === 'weekly') {
      trigger = { weekday: date.getDay() + 1, hour: date.getHours() || 9, minute: date.getMinutes() || 0, repeats: true };
    } else if (recurring && frequency === 'daily') {
      trigger = { hour: date.getHours() || 9, minute: date.getMinutes() || 0, repeats: true };
    } else {
      trigger = { date };
    }

    return await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger,
    });
  } catch {
    return '';
  }
}

export async function cancelNotification(notificationId: string): Promise<void> {
  try {
    const Notifications = getNotifications();
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {}
}

export async function cancelAllNotifications(): Promise<void> {
  try {
    const Notifications = getNotifications();
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}
}

export async function scheduleEMIReminder(
  loanName: string,
  emiAmount: number,
  dueDate: Date,
  currency = 'AED'
): Promise<string> {
  const reminderDate = new Date(dueDate);
  reminderDate.setDate(reminderDate.getDate() - 3);
  if (reminderDate < new Date()) reminderDate.setMonth(reminderDate.getMonth() + 1);

  return scheduleReminder(
    `EMI Due: ${loanName}`,
    `Your EMI of ${currency} ${emiAmount.toFixed(2)} is due in 3 days`,
    reminderDate,
    true,
    'monthly'
  );
}
