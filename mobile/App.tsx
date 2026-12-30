import React, { useCallback, useEffect, useRef } from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { LoginScreen } from './src/screens/LoginScreen';
import { SetPasswordScreen } from './src/screens/SetPasswordScreen';
import { ChangePasswordScreen } from './src/screens/ChangePasswordScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { AttendanceScreen } from './src/screens/AttendanceScreen';
import { LeaveScreen } from './src/screens/LeaveScreen';
import { TasksScreen } from './src/screens/TasksScreen';
import { TaskDetailsScreen } from './src/screens/TaskDetailsScreen';
import { CreateEditTaskScreen } from './src/screens/CreateEditTaskScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { QueriesScreen } from './src/screens/QueriesScreen';
import { RaiseQueryScreen } from './src/screens/RaiseQueryScreen';
import { AnnouncementsScreen } from './src/screens/AnnouncementsScreen';
import { TabIcon, TabIconName } from './src/components/TabIcon';
import {
  registerFcmTokenWithBackend,
  subscribeToNotificationEvents,
} from './src/services/notifications';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const navigationRef = createNavigationContainerRef<Record<string, object | undefined>>();

const MainTabs = () => {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: '#0B3B75' },
        headerTintColor: '#fff',
        tabBarActiveTintColor: '#0B3B75',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E2E8F0',
          borderTopWidth: 1,
          height: 54 + bottomPadding,
          paddingTop: 6,
          paddingBottom: bottomPadding,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarIcon: ({ focused, color, size }) => (
          <TabIcon
            name={route.name as TabIconName}
            focused={focused}
            color={color}
            size={size}
          />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Leaves" component={LeaveScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Tasks" component={TasksScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
    </Tab.Navigator>
  );
};

const AppStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <Stack.Screen name="MainTabs" component={MainTabs} />
    <Stack.Screen name="Attendance" component={AttendanceScreen} />
    <Stack.Screen name="TaskDetails" component={TaskDetailsScreen} />
    <Stack.Screen name="CreateEditTask" component={CreateEditTaskScreen} />
    <Stack.Screen name="Queries" component={QueriesScreen} />
    <Stack.Screen name="RaiseQuery" component={RaiseQueryScreen} />
    <Stack.Screen name="Announcements" component={AnnouncementsScreen} />
    <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
  </Stack.Navigator>
);

const RootNavigator = () => {
  const { token, user, loading } = useAuth();
  const pendingTaskIdRef = useRef<string | null>(null);

  const openTask = useCallback((taskId: string) => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('TaskDetails', { taskId });
      pendingTaskIdRef.current = null;
    } else {
      pendingTaskIdRef.current = taskId;
    }
  }, []);

  useEffect(() => {
    if (!token || user?.mustChangePassword) return;

    registerFcmTokenWithBackend();
    const unsubscribe = subscribeToNotificationEvents(openTask);

    if (pendingTaskIdRef.current && navigationRef.isReady()) {
      openTask(pendingTaskIdRef.current);
    }

    return unsubscribe;
  }, [token, user?.mustChangePassword, openTask]);

  if (loading) return null;
  if (!token) return <LoginScreen />;
  if (user?.mustChangePassword) return <SetPasswordScreen />;
  return <AppStack />;
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer ref={navigationRef}>
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
