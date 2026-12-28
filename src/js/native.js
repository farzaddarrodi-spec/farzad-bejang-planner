// ==========================================================================
// Capacitor Native Bridge (Android APK Local Notifications, Haptics, StatusBar)
// Safely degrades to Web Notifications & visual toasts in standard browsers
// ==========================================================================

import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

export function isNativeAndroid() {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function syncNativeStatusBar(theme = 'dark') {
  if (!isNativeAndroid()) return;
  try {
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
    await StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#000000' : '#eef2f8' });
  } catch (e) {
    console.warn('StatusBar sync skipped:', e);
  }
}

export async function hapticTap(level = 'light') {
  if (!isNativeAndroid()) return;
  try {
    const map = { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy };
    await Haptics.impact({ style: map[level] || ImpactStyle.Light });
  } catch {}
}

function stableNotifId(idStr, index) {
  let hash = 100 + index * 31;
  for (let i = 0; i < idStr.length; i++) {
    hash = ((hash << 5) - hash + idStr.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 200000) + 1000;
}

export async function scheduleAllLocalNotifications(notificationsList) {
  if (isNativeAndroid()) {
    try {
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') {
        return { ok: false, mode: 'android', message: 'اجازه نوتیفیکیشن در تنظیمات گوشی داده نشده است.' };
      }
      await LocalNotifications.createChannel({
        id: 'bejang_reminders',
        name: 'یادآورهای روزانه بجنگ',
        description: 'یادآوری ثبت وقایع روز و عادت‌های فرزاد',
        importance: 4,
        visibility: 1,
        vibration: true,
      });

      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({ notifications: pending.notifications });
      }

      const active = (notificationsList || []).filter((n) => n.enabled);
      if (active.length > 0) {
        await LocalNotifications.schedule({
          notifications: active.map((n, idx) => ({
            id: stableNotifId(n.id, idx),
            title: n.title || 'یادآوری بجنگ',
            body: n.body || 'بیا بنویس درباره امروز',
            channelId: 'bejang_reminders',
            schedule: {
              on: { hour: Number(n.hour), minute: Number(n.minute) },
              repeats: true,
              allowWhileIdle: true,
            },
            smallIcon: 'ic_stat_bejang',
            iconColor: '#053699',
          })),
        });
      }
      return { ok: true, mode: 'android', count: active.length };
    } catch (err) {
      return { ok: false, mode: 'android', message: String(err) };
    }
  }

  // Browser fallback: request Web Notification permission if supported
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    try { await Notification.requestPermission(); } catch {}
  }
  return { ok: true, mode: 'web', count: (notificationsList || []).filter((n) => n.enabled).length };
}

export async function sendTestNotification(title = 'ثبت وقایع روز', body = 'بیا بنویس درباره امروز — یادآور آفلاین بجنگ فعال است!') {
  if (isNativeAndroid()) {
    try {
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') return { ok: false, message: 'دسترسی نوتیفیکیشن رد شد.' };
      await LocalNotifications.schedule({
        notifications: [{
          id: Math.floor(Math.random() * 90000) + 500000,
          title,
          body,
          channelId: 'bejang_reminders',
          schedule: { at: new Date(Date.now() + 1500) },
          smallIcon: 'ic_stat_bejang',
          iconColor: '#053699',
        }],
      });
      return { ok: true, message: 'نوتیفیکیشن تستی تا ۲ ثانیه دیگر نمایش داده می‌شود.' };
    } catch (e) {
      return { ok: false, message: String(e) };
    }
  }

  if (typeof Notification !== 'undefined') {
    if (Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    if (Notification.permission === 'granted') {
      new Notification(title, { body, icon: './icon-192.png' });
      return { ok: true, message: 'نوتیفیکیشن مرورگر ارسال شد.' };
    }
  }
  return { ok: true, message: `${title}: ${body}` };
}

export async function hideNativeSplash() {
  if (!isNativeAndroid()) return;
  try { await SplashScreen.hide({ fadeOutDuration: 350 }); } catch {}
}
