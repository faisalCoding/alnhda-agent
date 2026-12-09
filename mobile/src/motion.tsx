import { type ReactNode, useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from './theme';

let reduceMotion = false;

AccessibilityInfo.isReduceMotionEnabled()
  .then(enabled => {
    reduceMotion = enabled;
  })
  .catch(() => undefined);

/**
 * Fades and lifts its children into place when they first appear.
 */
export function RiseIn({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 320,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [progress, delay]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        },
      ]}>
      {children}
    </Animated.View>
  );
}

/**
 * Springs its children in from slightly smaller, for cards that need attention.
 */
export function PopIn({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0.9)).current;
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
  }, [scale, opacity]);

  return <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>{children}</Animated.View>;
}

/**
 * Three dots bouncing in turn while the agent is thinking.
 */
export function TypingDots() {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (reduceMotion) {
      return;
    }

    const loops = dots.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 150),
          Animated.timing(dot, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay((2 - index) * 150 + 200),
        ]),
      ),
    );

    loops.forEach(loop => loop.start());

    return () => loops.forEach(loop => loop.stop());
  }, [dots]);

  return (
    <View style={styles.typing} accessibilityLabel="يكتب">
      {dots.map((dot, index) => (
        <Animated.View
          key={index}
          style={[
            styles.dot,
            {
              opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
              transform: [{ translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
            },
          ]}
        />
      ))}
    </View>
  );
}

/**
 * The agent's round mark; it breathes while the agent is working.
 */
export function Orb({ size = 36, active }: { size?: number; active: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active || reduceMotion) {
      pulse.setValue(0);

      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [active, pulse]);

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View
        style={[
          styles.halo,
          {
            borderRadius: size / 2,
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.orb,
          {
            borderRadius: size / 2,
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
          },
        ]}>
        <View style={[styles.shine, { width: size * 0.4, height: size * 0.4, borderRadius: size * 0.2 }]} />
      </Animated.View>
    </View>
  );
}

/**
 * A gentle shimmer for a tool chip while its call runs.
 */
export function Pulse({ children, active }: { children: ReactNode; active: boolean }) {
  const value = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active || reduceMotion) {
      value.setValue(1);

      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(value, { toValue: 0.45, duration: 600, useNativeDriver: true }),
        Animated.timing(value, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [active, value]);

  return <Animated.View style={{ opacity: value }}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  typing: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand },
  halo: { ...StyleSheet.absoluteFill, backgroundColor: colors.brand },
  orb: { ...StyleSheet.absoluteFill, backgroundColor: colors.brand, overflow: 'hidden' },
  shine: { position: 'absolute', top: '12%', left: '14%', backgroundColor: 'rgba(255,255,255,0.35)' },
});
