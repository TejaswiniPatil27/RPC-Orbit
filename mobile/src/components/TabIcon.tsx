import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native';

export type TabIconName = 'Home' | 'Leaves' | 'Tasks' | 'Profile';

interface TabIconProps {
  name: TabIconName;
  color: string;
  focused: boolean;
  size?: number;
}

const TAB_ICONS: Record<TabIconName, { active: ImageSourcePropType; inactive: ImageSourcePropType }> = {
  Home: {
    active: require('../assets/tabs/tab-home-active.png'),
    inactive: require('../assets/tabs/tab-home.png'),
  },
  Leaves: {
    active: require('../assets/tabs/tab-leaves-active.png'),
    inactive: require('../assets/tabs/tab-leaves.png'),
  },
  Tasks: {
    active: require('../assets/tabs/tab-tasks-active.png'),
    inactive: require('../assets/tabs/tab-tasks.png'),
  },
  Profile: {
    active: require('../assets/tabs/tab-profile-active.png'),
    inactive: require('../assets/tabs/tab-profile.png'),
  },
};

/**
 * Renders crystal-clear @1x/@2x/@3x PNG tab icons with dynamic tinting.
 */
export const TabIcon: React.FC<TabIconProps> = ({
  name,
  color,
  focused,
  size = 24,
}) => {
  const source = focused ? TAB_ICONS[name].active : TAB_ICONS[name].inactive;

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      <Image
        source={source}
        style={{ width: size, height: size, tintColor: color }}
        resizeMode="contain"
        fadeDuration={0}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
