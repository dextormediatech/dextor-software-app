import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  FadeIn,
  Easing,
  cancelAnimation,
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  G,
  Path,
  Circle,
  Polygon,
  Line,
  Defs,
  RadialGradient,
  Stop,
} from 'react-native-svg';

const AnimatedG = Animated.createAnimatedComponent(G);

const HILL_H = 84;
const BODY = 150;

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

function getPeriod(hourF) {
  if (hourF >= 4 && hourF < 12) return 'morning';
  if (hourF >= 12 && hourF < 17) return 'afternoon';
  return 'night';
}

function getGreeting(hourF) {
  if (hourF >= 4 && hourF < 12) return 'Good morning';
  if (hourF >= 12 && hourF < 17) return 'Good afternoon';
  if (hourF >= 17 && hourF < 4) return 'Good evening';
  return 'Hello';
}

function formatTime(d) {
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ap}`;
}

// ── Themes ────────────────────────────────────────────────────────────────────
const THEMES = {
  morning: {
    icon: '☀️',
    label: 'Morning',
    sky: ['#8FD0FF', '#CDEBFF', '#FFF3DA'],
    hills: ['#BFE3C9', '#8FCFA8', '#5FB486'],
    tree: '#3F9468',
    border: '#CFE6F4',
    hello: '#2F5E7E',
    title: '#0F2A3D',
    sub: '#44677F',
    chipBg: 'rgba(255,255,255,0.55)',
    chipBorder: 'rgba(255,255,255,0.95)',
    chipText: '#12354D',
    halo: '#FFE27A',
    haloOpacity: 0.8,
    core: '#FFD23F',
    ray: '#FFC933',
    cloud: '#FFFFFF',
    cloudOpacity: 0.92,
  },
  afternoon: {
    icon: '🌇',
    label: 'Afternoon',
    sky: ['#FFD98A', '#FFAE78', '#F0806E'],
    hills: ['#DE7C6E', '#B85B66', '#7E3F5A'],
    tree: '#5A2B4A',
    border: '#F2B08E',
    hello: '#7A3B22',
    title: '#3A160C',
    sub: '#7D4430',
    chipBg: 'rgba(255,255,255,0.38)',
    chipBorder: 'rgba(255,255,255,0.65)',
    chipText: '#3A160C',
    halo: '#FFD36B',
    haloOpacity: 0.85,
    core: '#FFF1C9',
    ray: '#FFE9A8',
    cloud: '#FFD8C2',
    cloudOpacity: 0.75,
  },
  night: {
    icon: '🌙',
    label: 'Evening',
    sky: ['#0B0F2B', '#1A1F4D', '#33306B'],
    hills: ['#2A2E63', '#1B1F4A', '#10132F'],
    tree: '#0A0C20',
    border: '#2A2F63',
    hello: '#AEB4E6',
    title: '#FFFFFF',
    sub: '#A3A9D6',
    chipBg: 'rgba(255,255,255,0.10)',
    chipBorder: 'rgba(255,255,255,0.22)',
    chipText: '#EEF0FF',
    halo: '#C9CEFF',
    haloOpacity: 0.4,
    core: '#F3F1E7',
    ray: '#FFFFFF',
    cloud: '#3A3A7A',
    cloudOpacity: 0.6,
  },
};

// ── Sun / Moon ────────────────────────────────────────────────────────────────
function CelestialBody({ period, t }) {
  const spin = useSharedValue(0);
  const breathe = useSharedValue(0.94);
  const isNight = period === 'night';

  useEffect(() => {
    breathe.value = withRepeat(
      withTiming(1.07, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    if (!isNight) {
      spin.value = withRepeat(
        withTiming(360, { duration: 38000, easing: Easing.linear }),
        -1,
        false
      );
    }
    return () => {
      cancelAnimation(spin);
      cancelAnimation(breathe);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNight]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));
  const breatheStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathe.value }],
  }));

  const rays = Array.from({ length: 14 }).map((_, i) => {
    const ang = (i / 14) * Math.PI * 2;
    const r1 = 34;
    const r2 = r1 + (i % 2 === 0 ? 16 : 9);
    return (
      <Line
        key={i}
        x1={75 + Math.cos(ang) * r1}
        y1={75 + Math.sin(ang) * r1}
        x2={75 + Math.cos(ang) * r2}
        y2={75 + Math.sin(ang) * r2}
        stroke={t.ray}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    );
  });

  return (
    <View style={{ width: BODY, height: BODY }}>
      {/* soft glow */}
      <Animated.View style={[StyleSheet.absoluteFill, breatheStyle]}>
        <Svg width={BODY} height={BODY} viewBox="0 0 150 150">
          <Defs>
            <RadialGradient id="skyHalo" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={t.halo} stopOpacity={t.haloOpacity} />
              <Stop offset="1" stopColor={t.halo} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="75" cy="75" r="75" fill="url(#skyHalo)" />
        </Svg>
      </Animated.View>

      {/* slowly rotating rays (daytime only) */}
      {!isNight ? (
        <Animated.View style={[StyleSheet.absoluteFill, spinStyle]}>
          <Svg width={BODY} height={BODY} viewBox="0 0 150 150" opacity={0.6}>
            {rays}
          </Svg>
        </Animated.View>
      ) : null}

      {/* core */}
      <View style={StyleSheet.absoluteFill}>
        <Svg width={BODY} height={BODY} viewBox="0 0 150 150">
          {isNight ? (
            <G>
              <Circle cx="75" cy="75" r="19" fill={t.core} />
              <Circle cx="69" cy="70" r="3.4" fill="#D6D2C2" />
              <Circle cx="81" cy="80" r="2.6" fill="#D6D2C2" />
              <Circle cx="79" cy="66" r="1.8" fill="#D6D2C2" />
              <Circle cx="68" cy="83" r="1.5" fill="#D6D2C2" />
            </G>
          ) : (
            <G>
              <Circle cx="75" cy="75" r="27" fill={t.core} opacity="0.35" />
              <Circle cx="75" cy="75" r="21" fill={t.core} />
            </G>
          )}
        </Svg>
      </View>
    </View>
  );
}

// ── Drifting cloud ────────────────────────────────────────────────────────────
function Cloud({ areaW, top, scale = 1, color, opacity, duration, delay = 0, startAt = 0 }) {
  const x = useSharedValue(startAt);
  useEffect(() => {
    if (!areaW) return;
    x.value = startAt;
    x.value = withDelay(
      delay,
      withRepeat(withTiming(areaW + 40, { duration, easing: Easing.linear }), -1, false)
    );
    return () => cancelAnimation(x);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaW]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <Animated.View style={[{ position: 'absolute', top, left: -90 }, style]} pointerEvents="none">
      <Svg width={80 * scale} height={36 * scale} viewBox="0 0 80 36" opacity={opacity}>
        <Path
          d="M14 32 Q2 32 2 23 Q2 15 12 15 Q14 4 27 4 Q37 4 40 13 Q46 9 54 13 Q60 15 60 21 Q72 21 74 28 Q74 32 66 32 Z"
          fill={color}
        />
      </Svg>
    </Animated.View>
  );
}

// ── Night stars ───────────────────────────────────────────────────────────────
const STARS_A = [[24, 22, 1.4], [70, 54, 1], [128, 18, 1.2], [188, 44, 1.5], [246, 16, 1], [300, 38, 1.3], [338, 66, 1]];
const STARS_B = [[46, 90, 1], [102, 36, 1.3], [160, 70, 1], [222, 84, 1.2], [276, 60, 1], [322, 20, 1.5], [350, 96, 1.1]];

function Stars() {
  const a = useSharedValue(1);
  const b = useSharedValue(0.4);
  useEffect(() => {
    a.value = withRepeat(withTiming(0.35, { duration: 1700, easing: Easing.inOut(Easing.sin) }), -1, true);
    b.value = withRepeat(withTiming(1, { duration: 2300, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => {
      cancelAnimation(a);
      cancelAnimation(b);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pa = useAnimatedProps(() => ({ opacity: a.value }));
  const pb = useAnimatedProps(() => ({ opacity: b.value }));

  return (
    <Svg
      style={StyleSheet.absoluteFill}
      viewBox="0 0 360 200"
      preserveAspectRatio="xMidYMid slice"
      pointerEvents="none"
    >
      <AnimatedG animatedProps={pa}>
        {STARS_A.map(([x, y, r], i) => (
          <Circle key={i} cx={x} cy={y} r={r} fill="#EEF0FF" />
        ))}
      </AnimatedG>
      <AnimatedG animatedProps={pb}>
        {STARS_B.map(([x, y, r], i) => (
          <Circle key={i} cx={x} cy={y} r={r} fill="#EEF0FF" />
        ))}
      </AnimatedG>
    </Svg>
  );
}

// ── Pine tree silhouette ──────────────────────────────────────────────────────
function Pine({ x, base, s = 1, color }) {
  return (
    <G>
      <Polygon points={`${x},${base - 30 * s} ${x - 8 * s},${base - 14 * s} ${x + 8 * s},${base - 14 * s}`} fill={color} />
      <Polygon points={`${x},${base - 22 * s} ${x - 11 * s},${base - 4 * s} ${x + 11 * s},${base - 4 * s}`} fill={color} />
      <Polygon points={`${x},${base - 12 * s} ${x - 14 * s},${base + 8 * s} ${x + 14 * s},${base + 8 * s}`} fill={color} />
    </G>
  );
}

// ── Main card ─────────────────────────────────────────────────────────────────
/**
 * Props
 *  userName      – name under the greeting
 *  subtitle      – small line under the name
 *  onPressMonth  – optional tap handler for the month chip
 *  previewHour   – optional number 0–23.99 to preview a time of day (e.g. 9, 15.5, 21)
 */
export default function SkyGreetingCard({
  userName = 'there',
  subtitle = "Here's what's happening today.",
  onPressMonth,
  previewHour,
}) {
  const [now, setNow] = useState(new Date());
  const [size, setSize] = useState({ w: 0, h: 0 });
  const inited = useRef(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const hourF =
    typeof previewHour === 'number' ? previewHour : now.getHours() + now.getMinutes() / 60;
  const period = getPeriod(hourF);
  const t = THEMES[period];
  const isNight = period === 'night';

  // Where on its arc the sun / moon is right now
  let u;
  if (isNight) {
    const hh = hourF >= 17 ? hourF : hourF + 24; // 17 → 28
    u = clamp((hh - 17) / 11, 0, 1);
  } else {
    u = clamp((hourF - 5) / 13, 0, 1); // 05:00 → 18:00
  }
  const horizonY = size.h - HILL_H + 42; // sun/moon sinks behind the hills here
  const arc = Math.min(size.h * 0.52, 112);
  const targetX = size.w * (0.64 + 0.28 * u);
  const targetY = horizonY - arc * Math.sin(Math.PI * u);

  const bodyX = useSharedValue(0);
  const bodyY = useSharedValue(0);

  useEffect(() => {
    if (!size.w) return;
    if (!inited.current) {
      inited.current = true;
      bodyX.value = targetX;
      bodyY.value = targetY + 90; // start below the hills and rise into place
    }
    bodyX.value = withTiming(targetX, { duration: 1200 });
    bodyY.value = withTiming(targetY, { duration: 1700, easing: Easing.out(Easing.cubic) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.round(targetX), Math.round(targetY), size.w]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: bodyX.value - BODY / 2 },
      { translateY: bodyY.value - BODY / 2 },
    ],
  }));

  const onLayout = (e) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (s.w === width && s.h === height ? s : { w: width, h: height }));
  };

  const month = `${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  const ready = size.w > 0;

  return (
    <Animated.View
      key={period}
      entering={FadeIn.duration(500)}
      onLayout={onLayout}
      style={[s.card, { borderColor: t.border }]}
    >
      {/* sky */}
      <LinearGradient
        colors={t.sky}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {ready && isNight ? <Stars /> : null}

      {/* clouds */}
      {ready ? (
        <>
          <Cloud areaW={size.w} top={26} scale={0.9} color={t.cloud} opacity={t.cloudOpacity} duration={52000} startAt={size.w * 0.55} />
          <Cloud areaW={size.w} top={78} scale={0.65} color={t.cloud} opacity={t.cloudOpacity * 0.8} duration={70000} delay={1500} startAt={size.w * 0.15} />
          <Cloud areaW={size.w} top={52} scale={0.5} color={t.cloud} opacity={t.cloudOpacity * 0.7} duration={90000} delay={800} startAt={size.w * 0.85} />
        </>
      ) : null}

      {/* birds, morning only */}
      {ready && period === 'morning' ? (
        <Svg style={[StyleSheet.absoluteFill]} pointerEvents="none">
          <Path d={`M${size.w * 0.5} 40 q4 -5 8 0 q4 -5 8 0`} stroke="#6E8CA3" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <Path d={`M${size.w * 0.55} 58 q3 -4 6 0 q3 -4 6 0`} stroke="#6E8CA3" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </Svg>
      ) : null}

      {/* sun / moon */}
      {ready ? (
        <Animated.View style={[s.body, bodyStyle]} pointerEvents="none">
          <CelestialBody key={period} period={period} t={t} />
        </Animated.View>
      ) : null}

      {/* layered hills (drawn over the sun so it can rise / set behind them) */}
      {ready ? (
        <View style={s.hills} pointerEvents="none">
          <Svg width={size.w} height={HILL_H} viewBox="0 0 360 84" preserveAspectRatio="none">
            <Path d="M0 40 Q50 16 110 32 T230 26 T360 34 V84 H0 Z" fill={t.hills[0]} />
            <Path d="M0 56 Q60 32 130 50 T260 44 T360 52 V84 H0 Z" fill={t.hills[1]} />
            <Path d="M0 70 Q80 52 150 66 T290 62 T360 68 V84 H0 Z" fill={t.hills[2]} />
          </Svg>
          <Svg style={StyleSheet.absoluteFill} width={size.w} height={HILL_H}>
            <Pine x={size.w * 0.06} base={74} s={1} color={t.tree} />
            <Pine x={size.w * 0.11} base={78} s={0.75} color={t.tree} />
            <Pine x={size.w * 0.86} base={72} s={1.05} color={t.tree} />
            <Pine x={size.w * 0.92} base={76} s={0.8} color={t.tree} />
            <Pine x={size.w * 0.96} base={78} s={0.6} color={t.tree} />
          </Svg>
        </View>
      ) : null}

      {/* text + chips */}
      <View style={s.content}>
        <Text style={[s.hello, { color: t.hello }]}>{getGreeting(hourF)},</Text>
        <Text style={[s.name, { color: t.title }]} numberOfLines={1}>
          {userName} 👋
        </Text>
        <Text style={[s.sub, { color: t.sub }]} numberOfLines={2}>
          {subtitle}
        </Text>

        <View style={s.chipRow}>
          <View style={[s.chip, { backgroundColor: t.chipBg, borderColor: t.chipBorder }]}>
            <Text style={s.chipIcon}>{t.icon}</Text>
            <Text style={[s.chipText, { color: t.chipText }]}>
              {t.label} · {formatTime(now)}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onPressMonth}
            style={[s.chip, { backgroundColor: t.chipBg, borderColor: t.chipBorder }]}
          >
            <Text style={s.chipIcon}>📅</Text>
            <Text style={[s.chipText, { color: t.chipText }]}>{month}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    minHeight: 215,
    marginTop: 14,
    marginBottom: 20,
  },
  body: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: BODY,
    height: BODY,
  },
  hills: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: HILL_H,
  },
  content: {
    padding: 20,
    paddingBottom: 18,
    alignItems: 'flex-start',
    minHeight: 215,
    justifyContent: 'flex-start',
  },
  hello: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    marginBottom: 2,
  },
  name: {
    fontFamily: 'Outfit-Bold',
    fontSize: 25,
    letterSpacing: -0.4,
    lineHeight: 31,
    maxWidth: '62%',
  },
  sub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    marginTop: 4,
    maxWidth: '58%',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 'auto',
    paddingTop: 22,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  chipIcon: { fontSize: 12 },
  chipText: { fontFamily: 'Outfit-SemiBold', fontSize: 12 },
});