import { Alert, PermissionsAndroid, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AuthorizationStatus,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
  requestPermission,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import type { RemoteMessage } from '@react-native-firebase/messaging';
import { api } from '../api/client';

const FCM_TOKEN_STORAGE_KEY = 'rpc_orbit_fcm_token';

type OpenTaskHandler = (taskId: string) => void;

function isTaskMessage(remoteMessage: RemoteMessage | null): string | null {
  const data = remoteMessage?.data;
  if (!data) return null;
  const type = typeof data.type === 'string' ? data.type : '';
  const entityId = typeof data.entityId === 'string' ? data.entityId : '';
  if (type === 'TASK' && entityId) {
    return entityId;
  }
  return null;
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      if (Platform.Version >= 33) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
        return result === PermissionsAndroid.RESULTS.GRANTED;
      }
      return true;
    }

    const messaging = getMessaging();
    const authStatus = await requestPermission(messaging);
    return (
      authStatus === AuthorizationStatus.AUTHORIZED ||
      authStatus === AuthorizationStatus.PROVISIONAL
    );
  } catch (err) {
    console.warn('Notification permission request failed:', err);
    return false;
  }
}

export async function registerFcmTokenWithBackend(): Promise<string | null> {
  try {
    const granted = await requestNotificationPermission();
    if (!granted) return null;

    const messaging = getMessaging();
    if (Platform.OS === 'ios') {
      await registerDeviceForRemoteMessages(messaging);
    }

    const fcmToken = await getToken(messaging);
    if (!fcmToken) return null;

    await api.post('/auth/fcm-token', { fcmToken });
    await AsyncStorage.setItem(FCM_TOKEN_STORAGE_KEY, fcmToken);
    return fcmToken;
  } catch (err) {
    // Graceful fallback (e.g. iOS before GoogleService-Info.plist is added or simulator)
    console.warn('FCM token registration skipped:', err);
    return null;
  }
}

export async function unregisterFcmTokenFromBackend(): Promise<void> {
  try {
    const savedToken = await AsyncStorage.getItem(FCM_TOKEN_STORAGE_KEY);
    if (!savedToken) return;
    await api.delete('/auth/fcm-token', { data: { fcmToken: savedToken } });
    await AsyncStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
  } catch (err) {
    console.warn('FCM token removal skipped:', err);
    await AsyncStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
  }
}

export function subscribeToNotificationEvents(onOpenTask: OpenTaskHandler): () => void {
  const unsubscribers: (() => void)[] = [];

  try {
    const messaging = getMessaging();

    const unsubTokenRefresh = onTokenRefresh(messaging, async (newToken) => {
      try {
        await api.post('/auth/fcm-token', { fcmToken: newToken });
        await AsyncStorage.setItem(FCM_TOKEN_STORAGE_KEY, newToken);
      } catch (err) {
        console.warn('Failed to refresh FCM token on backend:', err);
      }
    });
    unsubscribers.push(unsubTokenRefresh);

    const unsubOnMessage = onMessage(messaging, async (remoteMessage) => {
      const title = remoteMessage.notification?.title || 'RPC Orbit';
      const body = remoteMessage.notification?.body || '';
      const taskId = isTaskMessage(remoteMessage);

      if (taskId) {
        Alert.alert(title, body, [
          { text: 'Dismiss', style: 'cancel' },
          { text: 'View Task', onPress: () => onOpenTask(taskId) },
        ]);
      } else if (body) {
        Alert.alert(title, body);
      }
    });
    unsubscribers.push(unsubOnMessage);

    const unsubOpenedApp = onNotificationOpenedApp(messaging, (remoteMessage) => {
      const taskId = isTaskMessage(remoteMessage);
      if (taskId) {
        onOpenTask(taskId);
      }
    });
    unsubscribers.push(unsubOpenedApp);

    getInitialNotification(messaging)
      .then((remoteMessage) => {
        const taskId = isTaskMessage(remoteMessage);
        if (taskId) {
          onOpenTask(taskId);
        }
      })
      .catch((err) => {
        console.warn('Failed to read initial notification:', err);
      });
  } catch (err) {
    console.warn('Notification listeners unavailable:', err);
  }

  return () => {
    unsubscribers.forEach((fn) => fn());
  };
}

export function registerBackgroundMessageHandler(): void {
  try {
    const messaging = getMessaging();
    setBackgroundMessageHandler(messaging, async (_remoteMessage) => {
      // Background notifications with a `notification` payload are displayed automatically by FCM.
    });
  } catch (err) {
    console.warn('Background message handler unavailable:', err);
  }
}
