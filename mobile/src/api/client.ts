import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PRODUCTION_API_URL = 'https://api.rpcorbit.com/api/v1';

function getDefaultApiUrl(): string {
  if (!__DEV__) {
    return PRODUCTION_API_URL;
  }

  // In Expo Go / dev builds on a physical device, derive the host machine's LAN IP from Metro's hostUri.
  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.manifest2?.extra?.expoGo?.debuggerHost ??
    (Constants as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:3000/api/v1`;
    }
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:3000/api/v1'
    : 'http://localhost:3000/api/v1';
}

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || process.env.API_BASE_URL || getDefaultApiUrl();

export const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(async (config) => {
  config.headers['x-client-platform'] = 'mobile';
  const token = await AsyncStorage.getItem('rpc_orbit_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
