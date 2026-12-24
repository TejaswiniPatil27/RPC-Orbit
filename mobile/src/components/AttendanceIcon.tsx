import React from 'react';
import { StyleSheet, View } from 'react-native';

export type AttendanceIconName =
  | 'back'
  | 'calendar'
  | 'clockIn'
  | 'clockOut'
  | 'location'
  | 'wfh'
  | 'clipboard'
  | 'timer'
  | 'edit'
  | 'checkCircle'
  | 'alert'
  | 'power';

interface AttendanceIconProps {
  name: AttendanceIconName;
  color?: string;
  size?: number;
}

/**
 * Resolution-independent, pixel-sharp geometric icons rendered with native View primitives.
 * Matches TabIcon.tsx so no external icon font or SVG module is required.
 */
export const AttendanceIcon: React.FC<AttendanceIconProps> = ({
  name,
  color = '#0B3B75',
  size = 20,
}) => {
  const scale = size / 24;
  const stroke = 2;

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      <View style={[styles.canvas24, { transform: [{ scale }] }]}>
        {name === 'back' && (
          <View
            style={{
              width: 10,
              height: 10,
              borderLeftWidth: 2.3,
              borderBottomWidth: 2.3,
              borderColor: color,
              borderBottomLeftRadius: 1.5,
              transform: [{ rotate: '45deg' }, { translateX: 2 }],
            }}
          />
        )}

        {name === 'calendar' && (
          <View style={styles.center}>
            <View style={{ position: 'absolute', top: 2.5, left: 6.5, width: 2, height: 4, borderRadius: 1, backgroundColor: color }} />
            <View style={{ position: 'absolute', top: 2.5, right: 6.5, width: 2, height: 4, borderRadius: 1, backgroundColor: color }} />
            <View
              style={{
                width: 17,
                height: 15,
                marginTop: 2,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3.5,
                overflow: 'hidden',
              }}
            >
              <View style={{ height: 4.5, backgroundColor: `${color}26`, borderBottomWidth: 1.5, borderBottomColor: color }} />
            </View>
          </View>
        )}

        {(name === 'clockIn' || name === 'clockOut' || name === 'timer') && (
          <View style={styles.center}>
            <View
              style={{
                width: 18,
                height: 18,
                borderRadius: 9,
                borderWidth: stroke,
                borderColor: color,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  position: 'absolute',
                  top: 3,
                  width: 2,
                  height: 5.5,
                  borderRadius: 1,
                  backgroundColor: color,
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  right: 3.5,
                  width: 5,
                  height: 2,
                  borderRadius: 1,
                  backgroundColor: color,
                }}
              />
            </View>
            {name === 'timer' && (
              <View
                style={{
                  position: 'absolute',
                  top: 1,
                  width: 6,
                  height: 2,
                  borderRadius: 1,
                  backgroundColor: color,
                }}
              />
            )}
          </View>
        )}

        {name === 'location' && (
          <View style={styles.center}>
            <View
              style={{
                width: 14,
                height: 14,
                borderTopLeftRadius: 7,
                borderTopRightRadius: 7,
                borderBottomLeftRadius: 7,
                borderWidth: stroke,
                borderColor: color,
                transform: [{ rotate: '-45deg' }, { translateY: -1 }],
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View style={{ width: 4.5, height: 4.5, borderRadius: 2.25, backgroundColor: color }} />
            </View>
          </View>
        )}

        {name === 'wfh' && (
          <View style={styles.center}>
            <View
              style={{
                width: 15,
                height: 10.5,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 2.5,
                marginBottom: 1.5,
              }}
            />
            <View
              style={{
                width: 20,
                height: 2.5,
                borderRadius: 1.5,
                backgroundColor: color,
              }}
            />
          </View>
        )}

        {name === 'clipboard' && (
          <View style={styles.center}>
            <View
              style={{
                position: 'absolute',
                top: 2,
                width: 7,
                height: 3.5,
                borderRadius: 1.5,
                backgroundColor: color,
                zIndex: 2,
              }}
            />
            <View
              style={{
                width: 15,
                height: 17,
                marginTop: 2,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
                paddingTop: 5,
                paddingHorizontal: 2.5,
                gap: 2.5,
              }}
            >
              <View style={{ height: 1.8, borderRadius: 1, backgroundColor: color }} />
              <View style={{ height: 1.8, width: '75%', borderRadius: 1, backgroundColor: color }} />
            </View>
          </View>
        )}

        {name === 'edit' && (
          <View style={styles.center}>
            <View
              style={{
                width: 14,
                height: 5,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 1.5,
                transform: [{ rotate: '-45deg' }],
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 3.5,
                left: 4,
                right: 4,
                height: 2,
                borderRadius: 1,
                backgroundColor: color,
              }}
            />
          </View>
        )}

        {name === 'checkCircle' && (
          <View
            style={{
              width: 18,
              height: 18,
              borderRadius: 9,
              borderWidth: stroke,
              borderColor: color,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: 8,
                height: 4.5,
                borderLeftWidth: 2,
                borderBottomWidth: 2,
                borderColor: color,
                transform: [{ rotate: '-45deg' }, { translateY: -1 }],
              }}
            />
          </View>
        )}

        {name === 'alert' && (
          <View
            style={{
              width: 18,
              height: 18,
              borderRadius: 9,
              borderWidth: stroke,
              borderColor: color,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View style={{ width: 2, height: 6, borderRadius: 1, backgroundColor: color, marginBottom: 1.5 }} />
            <View style={{ width: 2.2, height: 2.2, borderRadius: 1.1, backgroundColor: color }} />
          </View>
        )}

        {name === 'power' && (
          <View style={styles.center}>
            <View
              style={{
                width: 16,
                height: 16,
                borderRadius: 8,
                borderWidth: stroke,
                borderColor: color,
                borderTopColor: 'transparent',
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: 2.5,
                width: 2.2,
                height: 8.5,
                borderRadius: 1.1,
                backgroundColor: color,
              }}
            />
          </View>
        )}
      </View>
    </View>
  );
};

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
  center: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
