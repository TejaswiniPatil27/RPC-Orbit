import React from 'react';
import { StyleSheet, View } from 'react-native';

export type TabIconName = 'Home' | 'Leaves' | 'Tasks' | 'Profile';

interface TabIconProps {
  name: TabIconName;
  color: string;
  focused: boolean;
  size?: number;
}

/**
 * Resolution-independent, pixel-sharp geometric icons rendered with native View primitives.
 * Requires no external font or SVG native modules.
 */
export const TabIcon: React.FC<TabIconProps> = ({
  name,
  color,
  focused,
  size = 24,
}) => {
  const stroke = focused ? 2.2 : 1.85;
  const scale = size / 24;

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          transform: [{ scale }],
        },
      ]}
    >
      {name === 'Home' && <HomeIcon color={color} stroke={stroke} focused={focused} />}
      {name === 'Leaves' && <CalendarIcon color={color} stroke={stroke} focused={focused} />}
      {name === 'Tasks' && <TasksIcon color={color} stroke={stroke} focused={focused} />}
      {name === 'Profile' && <ProfileIcon color={color} stroke={stroke} focused={focused} />}
    </View>
  );
};

interface IconPartProps {
  color: string;
  stroke: number;
  focused: boolean;
}

const HomeIcon: React.FC<IconPartProps> = ({ color, stroke, focused }) => (
  <View style={styles.canvas24}>
    {/* Pitched roof */}
    <View
      style={{
        position: 'absolute',
        top: 4,
        width: 13,
        height: 13,
        borderTopWidth: stroke,
        borderLeftWidth: stroke,
        borderColor: color,
        borderTopLeftRadius: 2,
        transform: [{ rotate: '45deg' }],
      }}
    />
    {/* House body */}
    <View
      style={{
        position: 'absolute',
        bottom: 2.5,
        width: 15,
        height: 10.5,
        borderLeftWidth: stroke,
        borderRightWidth: stroke,
        borderBottomWidth: stroke,
        borderColor: color,
        borderBottomLeftRadius: 2.5,
        borderBottomRightRadius: 2.5,
        backgroundColor: focused ? `${color}1A` : 'transparent',
        alignItems: 'center',
        justifyContent: 'flex-end',
      }}
    >
      {/* Door */}
      <View
        style={{
          width: 4.5,
          height: 5.5,
          borderTopLeftRadius: 1.5,
          borderTopRightRadius: 1.5,
          borderTopWidth: stroke * 0.85,
          borderLeftWidth: stroke * 0.85,
          borderRightWidth: stroke * 0.85,
          borderColor: color,
          backgroundColor: focused ? color : 'transparent',
        }}
      />
    </View>
  </View>
);

const CalendarIcon: React.FC<IconPartProps> = ({ color, stroke, focused }) => (
  <View style={styles.canvas24}>
    {/* Top binding rings */}
    <View
      style={{
        position: 'absolute',
        top: 2,
        flexDirection: 'row',
        width: 11,
        justifyContent: 'space-between',
      }}
    >
      <View style={{ width: stroke, height: 4, backgroundColor: color, borderRadius: 1 }} />
      <View style={{ width: stroke, height: 4, backgroundColor: color, borderRadius: 1 }} />
    </View>
    {/* Calendar frame */}
    <View
      style={{
        position: 'absolute',
        top: 4.5,
        width: 18,
        height: 16.5,
        borderWidth: stroke,
        borderColor: color,
        borderRadius: 3.5,
        overflow: 'hidden',
        backgroundColor: focused ? `${color}12` : 'transparent',
      }}
    >
      {/* Header strip */}
      <View
        style={{
          height: 4.5,
          width: '100%',
          backgroundColor: focused ? color : 'transparent',
          borderBottomWidth: focused ? 0 : stroke * 0.85,
          borderBottomColor: color,
        }}
      />
      {/* Date dots */}
      <View
        style={{
          flex: 1,
          paddingHorizontal: 2.5,
          paddingVertical: 2,
          justifyContent: 'space-around',
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <View style={[styles.dot, { backgroundColor: color }]} />
          <View style={[styles.dot, { backgroundColor: color }]} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <View style={[styles.dot, { backgroundColor: color }]} />
          <View style={{ width: 2.4, height: 2.4 }} />
        </View>
      </View>
    </View>
  </View>
);

const TasksIcon: React.FC<IconPartProps> = ({ color, stroke, focused }) => (
  <View style={styles.canvas24}>
    {/* Clipboard / task card */}
    <View
      style={{
        width: 17.5,
        height: 18.5,
        borderWidth: stroke,
        borderColor: color,
        borderRadius: 3.5,
        backgroundColor: focused ? `${color}14` : 'transparent',
        justifyContent: 'center',
        paddingHorizontal: 2.8,
        gap: 3.2,
      }}
    >
      {/* Row 1: check + line */}
      <View style={styles.taskRow}>
        <View
          style={{
            width: 4.5,
            height: 2.8,
            borderLeftWidth: stroke * 0.9,
            borderBottomWidth: stroke * 0.9,
            borderColor: color,
            transform: [{ rotate: '-45deg' }, { translateY: -0.5 }],
          }}
        />
        <View style={[styles.taskLine, { backgroundColor: color, height: stroke * 0.85 }]} />
      </View>
      {/* Row 2: check + line */}
      <View style={styles.taskRow}>
        <View
          style={{
            width: 4.5,
            height: 2.8,
            borderLeftWidth: stroke * 0.9,
            borderBottomWidth: stroke * 0.9,
            borderColor: color,
            transform: [{ rotate: '-45deg' }, { translateY: -0.5 }],
          }}
        />
        <View style={[styles.taskLine, { backgroundColor: color, height: stroke * 0.85 }]} />
      </View>
      {/* Row 3: dot + line */}
      <View style={styles.taskRow}>
        <View
          style={{
            width: 3,
            height: 3,
            borderRadius: 1.5,
            backgroundColor: color,
            marginLeft: 0.8,
            marginRight: 0.7,
          }}
        />
        <View style={[styles.taskLine, { backgroundColor: color, height: stroke * 0.85 }]} />
      </View>
    </View>
  </View>
);

const ProfileIcon: React.FC<IconPartProps> = ({ color, stroke, focused }) => (
  <View style={styles.canvas24}>
    {/* Head */}
    <View
      style={{
        position: 'absolute',
        top: 3,
        width: 8,
        height: 8,
        borderRadius: 4,
        borderWidth: stroke,
        borderColor: color,
        backgroundColor: focused ? color : 'transparent',
      }}
    />
    {/* Shoulders */}
    <View
      style={{
        position: 'absolute',
        bottom: 2.5,
        width: 16,
        height: 8.5,
        borderTopLeftRadius: 8,
        borderTopRightRadius: 8,
        borderBottomLeftRadius: 3,
        borderBottomRightRadius: 3,
        borderWidth: stroke,
        borderColor: color,
        backgroundColor: focused ? `${color}26` : 'transparent',
      }}
    />
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvas24: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 2.4,
    height: 2.4,
    borderRadius: 1.2,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
  },
  taskLine: {
    flex: 1,
    borderRadius: 1,
  },
});
