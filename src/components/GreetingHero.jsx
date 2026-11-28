import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  FadeIn,
  Easing,
  cancelAnimation,
  interpolate,
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  G,
  Path,
  Rect,
  Circle,
  Ellipse,
  Polygon,
  Line,
  Defs,
  RadialGradient,
  Stop,
} from 'react-native-svg';

const AnimatedG = Animated.createAnimatedComponent(G);

// ── Layout constants ──────────────────────────────────────────────────────────
const CARD_H = 236; // fixed card height
const SLAB_H = 16; // balcony floor thickness
const SKY_H = 70; // skyline strip height
const BODY = 150; // sun / moon box
const SCENE_W = 170; // balcony scene (person + table) box
const SCENE_H = 140;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

// ── Time helpers ──────────────────────────────────────────────────────────────
// Visual theme: day (morning / afternoon) vs. evening-night
function getPeriod(h) {
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  return 'night'; // 17:00 → 05:00
}

function getGreeting(h) {
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 22) return 'Good evening';
  return 'Working late';
}

function getLabel(h) {
  if (h >= 5 && h < 12) return 'Morning';
  if (h >= 12 && h < 17) return 'Afternoon';
  if (h >= 17 && h < 21) return 'Evening';
  return 'Night';
}

const DEFAULT_SUBTITLE = {
  morning: 'Fresh start. Here is what is on today.',
  afternoon: 'Keep the momentum going. Your day so far.',
  night: 'Winding down. Here is today at a glance.',
};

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
    sky: ['#8FD0FF', '#CDEBFF', '#FFF3DA'],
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
    scene: {
      far: '#BCD9E6', near: '#93B8CB', win: '#FFFFFF', winOp: 0.45,
      slab: '#D5DDE2', slabEdge: '#EDF2F5', rail: '#6C8696',
      wood: '#9C7149', table: '#C08A57', pot: '#C9805A', leaf: '#4FAE7B', leaf2: '#3B9468',
      laptop: '#8E9AA6', display: '#DDF1FF', bars: '#4C9BD6',
      shirt: '#2F73BF', shirtDark: '#265E9C', pants: '#2B3855', shoe: '#1D2030',
      skin: '#E3AA82', skinDark: '#CB906A', hair: '#2A1B14',
      cup: '#FFFFFF', tea: '#B76A2E', steam: '#FFFFFF', notebook: '#FFF9EE',
      curtain: '#FFFFFF', curtainOp: 0.5,
    },
  },
  afternoon: {
    icon: '🌇',
    sky: ['#FFD98A', '#FFAE78', '#F0806E'],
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
    scene: {
      far: '#EBA295', near: '#C6727C', win: '#FFE9B0', winOp: 0.55,
      slab: '#A8636D', slabEdge: '#C27C80', rail: '#5B2D4B',
      wood: '#7D4B3F', table: '#9C6048', pot: '#B8553F', leaf: '#4E9A6E', leaf2: '#3B7E5C',
      laptop: '#7A6670', display: '#FFEBCB', bars: '#E0745A',
      shirt: '#3C78B3', shirtDark: '#2F628F', pants: '#3A2A47', shoe: '#1F1424',
      skin: '#DB9D75', skinDark: '#C08560', hair: '#24150F',
      cup: '#FFF4E6', tea: '#A85A28', steam: '#FFF1E0', notebook: '#FFF1DE',
      curtain: '#FFE6D3', curtainOp: 0.45,
    },
  },
  night: {
    icon: '🌙',
    sky: ['#0B0F2B', '#1A1F4D', '#33306B'],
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
    scene: {
      far: '#222758', near: '#161A40', win: '#FFD36B', winOp: 0.9,
      slab: '#10132F', slabEdge: '#262B63', rail: '#080A1C',
      wood: '#2F2748', table: '#3B2F58', pot: '#3A2B52', leaf: '#2C6B5B', leaf2: '#215348',
      laptop: '#2B3060', display: '#A8BBFF', bars: '#3F57C8',
      shirt: '#4C62AE', shirtDark: '#3C4F92', pants: '#1B2046', shoe: '#0C0D1A',
      skin: '#C88E6C', skinDark: '#AD7655', hair: '#0E0C1A',
      glass: '#DDE5FF', whiskey: '#E08A22', smoke: '#CFD3F0', cig: '#F3EBDD',
      curtain: '#6D72C4', curtainOp: 0.35,
    },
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

      {!isNight ? (
        <Animated.View style={[StyleSheet.absoluteFill, spinStyle]}>
          <Svg width={BODY} height={BODY} viewBox="0 0 150 150" opacity={0.6}>
            {rays}
          </Svg>
        </Animated.View>
      ) : null}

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
      viewBox="0 0 360 236"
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

// ── City skyline (with window lights) ─────────────────────────────────────────
// [x, width, height]; baseline is y = 70 in a 360 x 70 viewBox
const FAR_BLDGS = [[10, 26, 44], [40, 20, 56], [66, 30, 38], [100, 24, 50], [130, 28, 40], [165, 22, 58], [195, 30, 42], [230, 24, 54], [258, 30, 40], [292, 22, 56], [320, 34, 44]];
const NEAR_BLDGS = [[0, 30, 34], [30, 22, 48], [52, 28, 30], [80, 20, 42], [100, 34, 26], [134, 24, 52], [158, 30, 34], [188, 22, 44], [210, 32, 28], [242, 26, 50], [268, 22, 36], [290, 30, 46], [320, 40, 30]];

// Pre-compute window positions once, split in two groups so one can flicker
const WIN_A = [];
const WIN_B = [];
NEAR_BLDGS.forEach(([x, w, h], i) => {
  for (let r = 0, y = 70 - h + 5; y < 64; r++, y += 7) {
    for (let c = 0, wx = x + 4; wx < x + w - 4; c++, wx += 6) {
      if ((i * 5 + r * 3 + c * 7) % 4 === 0) continue; // some windows stay dark
      ((r + c) % 2 === 0 ? WIN_A : WIN_B).push([wx, y]);
    }
  }
});

function Skyline({ w, c }) {
  const flick = useSharedValue(1);
  useEffect(() => {
    flick.value = withRepeat(withTiming(0.35, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(flick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pf = useAnimatedProps(() => ({ opacity: flick.value }));

  return (
    <View style={s.skyline} pointerEvents="none">
      <Svg width={w} height={SKY_H} viewBox="0 0 360 70" preserveAspectRatio="none">
        {FAR_BLDGS.map(([x, bw, bh], i) => (
          <Rect key={`f${i}`} x={x} y={70 - bh} width={bw} height={bh} fill={c.far} />
        ))}
        {NEAR_BLDGS.map(([x, bw, bh], i) => (
          <Rect key={`n${i}`} x={x} y={70 - bh} width={bw} height={bh} fill={c.near} />
        ))}
        <G fillOpacity={c.winOp}>
          <G>
            {WIN_A.map(([x, y], i) => (
              <Rect key={i} x={x} y={y} width={2.2} height={3.2} fill={c.win} />
            ))}
          </G>
          <AnimatedG animatedProps={pf}>
            {WIN_B.map(([x, y], i) => (
              <Rect key={i} x={x} y={y} width={2.2} height={3.2} fill={c.win} />
            ))}
          </AnimatedG>
        </G>
      </Svg>
    </View>
  );
}

// ── Balcony floor + railing (full width) ──────────────────────────────────────
function RailBase({ w, c }) {
  const balusters = [];
  for (let x = 4; x < 360; x += 12) {
    balusters.push(<Rect key={x} x={x} y={77} width={1.8} height={47} fill={c.rail} opacity={0.85} />);
  }
  return (
    <View style={s.base} pointerEvents="none">
      <Svg width={w} height={SCENE_H} viewBox="0 0 360 140" preserveAspectRatio="none">
        <Rect x={0} y={74} width={360} height={3.2} rx={1.6} fill={c.rail} />
        {balusters}
        <Rect x={0} y={118} width={360} height={2.4} fill={c.rail} opacity={0.8} />
        <Rect x={0} y={124} width={360} height={16} fill={c.slab} />
        <Rect x={0} y={124} width={360} height={2} fill={c.slabEdge} />
      </Svg>
    </View>
  );
}

// ── Steam / smoke wisp ────────────────────────────────────────────────────────
function Wisp({ left, top, w = 14, h = 30, color, delay = 0, duration = 2600, rise = 22, drift = 0, peak = 0.55 }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = 0;
    p.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false)
    );
    return () => cancelAnimation(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay, duration]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.2, 0.65, 1], [0, peak, peak * 0.45, 0]),
    transform: [
      { translateY: -rise * p.value },
      { translateX: drift * p.value + Math.sin(p.value * 6.283) * 2.5 },
      { scale: 0.75 + p.value * 0.6 },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left, top, width: w, height: h }, style]}
    >
      <Svg width={w} height={h} viewBox="0 0 14 30" preserveAspectRatio="none">
        <Path
          d="M7 30 C1 24 13 18 7 12 S3 4 8 0"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

// ── The employee on the balcony (seen from behind) ────────────────────────────
// All coordinates below live in a 170 x 140 box (SCENE_W x SCENE_H).
// Floor line is y = 124. The person sits on the right with their back to us,
// laptop + drinks on the table to their left, one arm raised to the right.
function Balcony({ t, isNight }) {
  const c = t.scene;
  const breathe = useSharedValue(0);
  const typing = useSharedValue(0);

  useEffect(() => {
    breathe.value = withRepeat(
      withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    typing.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 110 }),
        withTiming(0, { duration: 110 }),
        withTiming(1, { duration: 110 }),
        withTiming(0, { duration: 110 }),
        withTiming(1, { duration: 110 }),
        withTiming(0, { duration: 110 }),
        withDelay(1400, withTiming(0, { duration: 10 }))
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(breathe);
      cancelAnimation(typing);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const breatheStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(breathe.value, [0, 1], [0, -1.2]) }],
  }));
  const typingStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: typing.value * 1.2 }],
  }));

  return (
    <View style={s.scene} pointerEvents="none">
      {/* furniture, laptop, drinks */}
      <Svg style={StyleSheet.absoluteFill} width={SCENE_W} height={SCENE_H} viewBox="0 0 170 140">
        <Defs>
          <RadialGradient id="screenGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={c.display} stopOpacity="0.5" />
            <Stop offset="1" stopColor={c.display} stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* plant */}
        <Path d="M17 108 Q6 98 8 84 Q16 92 17 108 Z" fill={c.leaf} />
        <Path d="M17 108 Q18 90 28 82 Q27 98 17 108 Z" fill={c.leaf2} />
        <Path d="M17 108 Q10 100 2 98 Q8 108 17 108 Z" fill={c.leaf} />
        <Path d="M8 124 L10 108 H24 L26 124 Z" fill={c.pot} />

        {/* chair seat + legs */}
        <Rect x={99} y={98} width={42} height={4} rx={2} fill={c.wood} />
        <Rect x={102} y={102} width={3} height={22} rx={1.5} fill={c.wood} />
        <Rect x={136} y={102} width={3} height={22} rx={1.5} fill={c.wood} />

        {/* bistro table */}
        <Rect x={62} y={91} width={3} height={29} fill={c.wood} />
        <Ellipse cx={63.5} cy={122} rx={13} ry={2.5} fill={c.wood} />
        <Rect x={14} y={87} width={86} height={4} rx={2} fill={c.table} />

        {/* laptop (screen glows at night) */}
        {isNight ? <Circle cx={61} cy={74} r={44} fill="url(#screenGlow)" /> : null}
        <Rect x={44} y={84} width={34} height={3} rx={1.5} fill={c.laptop} />
        <Rect x={47} y={62} width={28} height={22} rx={2} fill={c.laptop} />
        <Rect x={49} y={64} width={24} height={18} rx={1} fill={c.display} />
        <Rect x={51} y={66} width={10} height={1.6} rx={0.8} fill={c.bars} opacity={0.7} />
        <Rect x={52} y={74} width={3} height={6} rx={0.6} fill={c.bars} />
        <Rect x={57} y={70} width={3} height={10} rx={0.6} fill={c.bars} />
        <Rect x={62} y={67.5} width={3} height={12.5} rx={0.6} fill={c.bars} />
        <Rect x={67} y={72} width={3} height={8} rx={0.6} fill={c.bars} />

        {isNight ? (
          <G>
            {/* whiskey bottle (generic dark glass, plain label) */}
            <Path d="M18 87 V70 Q18 66 21 64 V59 H24 V64 Q27 66 27 70 V87 Z" fill="#14141C" />
            <Rect x={20.5} y={56} width={4} height={3.5} rx={0.8} fill="#B8893B" />
            <Rect x={18.6} y={71} width={7.8} height={9} rx={0.8} fill="#E9E2CF" />
            <Rect x={19.8} y={73.5} width={5.4} height={0.9} fill="#14141C" opacity={0.55} />
            <Rect x={20.6} y={75.6} width={3.8} height={0.9} fill="#14141C" opacity={0.4} />
            <Line x1={19.6} y1={67} x2={19.6} y2={85} stroke="#FFFFFF" strokeWidth={0.7} opacity={0.3} />

            {/* whiskey tumbler */}
            <Path d="M31 76 H40.5 L39.5 87 H32 Z" fill={c.glass} opacity={0.35} />
            <Path d="M31.5 80.5 H40 L39.2 86.6 H32.3 Z" fill={c.whiskey} />
            <Rect x={33} y={81} width={3} height={3} rx={0.6} fill="#FFFFFF" opacity={0.55} />
            <Rect x={36.2} y={82.4} width={2.6} height={2.6} rx={0.6} fill="#FFFFFF" opacity={0.45} />
            <Path d="M31 76 H40.5 L39.5 87 H32 Z" fill="none" stroke={c.glass} strokeWidth={0.8} opacity={0.8} />
            <Line x1={32.4} y1={77.2} x2={33} y2={85} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.5} />
          </G>
        ) : (
          <G>
            {/* notebook */}
            <Rect x={20} y={85} width={16} height={2} rx={0.8} fill={c.notebook} />
            <Rect x={20} y={83.4} width={14} height={1.6} rx={0.8} fill={c.bars} opacity={0.8} />
          </G>
        )}
      </Svg>

      {/* person: breathing wrapper */}
      <Animated.View style={[StyleSheet.absoluteFill, breatheStyle]}>
        {/* left arm: types on the laptop */}
        <Animated.View style={[StyleSheet.absoluteFill, typingStyle]}>
          <Svg width={SCENE_W} height={SCENE_H} viewBox="0 0 170 140">
            <Path
              d="M107 66 L99 86 L82 83"
              stroke={c.shirtDark}
              strokeWidth={5.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Circle cx={81} cy={82.5} r={3} fill={c.skin} />
          </Svg>
        </Animated.View>

        {/* back view: torso, head, chair rail, right arm + tea cup / cigarette */}
        <Svg style={StyleSheet.absoluteFill} width={SCENE_W} height={SCENE_H} viewBox="0 0 170 140">
          <Path d="M106 64 Q120 58 134 64 L137 98 Q120 102 103 98 Z" fill={c.shirt} />
          <Line x1={120} y1={64} x2={120} y2={98} stroke={c.shirtDark} strokeWidth={1} opacity={0.35} />
          <Rect x={116} y={55} width={8} height={8} rx={2} fill={c.skinDark} />

          {/* back of head */}
          <Circle cx={110.6} cy={48} r={2} fill={c.skinDark} />
          <Circle cx={129.4} cy={48} r={2} fill={c.skinDark} />
          <Path d="M110 48 Q109 37 120 37 Q131 37 130 48 Q129.5 55.5 120 56 Q110.5 55.5 110 48 Z" fill={c.hair} />
          <Path d="M113 52 Q120 57 127 52" stroke={c.skinDark} strokeWidth={1.2} fill="none" opacity={0.6} />

          {/* chair back, in front of the lower back */}
          <Rect x={103} y={80} width={3} height={18} rx={1.5} fill={c.wood} />
          <Rect x={134} y={80} width={3} height={18} rx={1.5} fill={c.wood} />
          <Rect x={103} y={80} width={34} height={4} rx={2} fill={c.wood} />

          {isNight ? (
            <G>
              <Path
                d="M133 66 L142 83 L139 69"
                stroke={c.shirt}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              {/* cigarette (no lit ember) */}
              <Line x1={139} y1={66.5} x2={142.5} y2={62.5} stroke="#D9A15F" strokeWidth={2.2} strokeLinecap="round" />
              <Line x1={142.5} y1={62.5} x2={147} y2={57.5} stroke={c.cig} strokeWidth={2.2} strokeLinecap="round" />
              <Circle cx={147.5} cy={57} r={1.1} fill="#8E8E9A" />
              <Circle cx={139} cy={68} r={3.2} fill={c.skin} />
            </G>
          ) : (
            <G>
              <Path
                d="M133 66 L142 83 L140 70"
                stroke={c.shirt}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              {/* tea cup */}
              <Path
                d="M140 62 H152 L151 73 Q151 76.5 147.5 76.5 H144.5 Q141 76.5 141 73 Z"
                fill={c.cup}
              />
              <Ellipse cx={146} cy={62.8} rx={6} ry={1.2} fill={c.tea} />
              <Line x1={141.2} y1={68} x2={150.8} y2={68} stroke={c.bars} strokeWidth={1.2} opacity={0.8} />
              <Circle cx={140.5} cy={70} r={3.2} fill={c.skin} />
            </G>
          )}
        </Svg>

        {/* animated bits: steam (day) or smoke (night) */}
        {isNight ? (
          <>
            <Wisp left={138.5} top={18} w={18} h={40} color={c.smoke} duration={4200} rise={34} drift={-4} peak={0.4} />
            <Wisp left={141} top={18} w={18} h={40} color={c.smoke} duration={4200} delay={1400} rise={34} drift={-6} peak={0.35} />
            <Wisp left={136} top={18} w={18} h={40} color={c.smoke} duration={4200} delay={2800} rise={34} drift={-2} peak={0.3} />
          </>
        ) : (
          <>
            <Wisp left={137} top={32} color={c.steam} duration={2400} rise={20} drift={-2} />
            <Wisp left={140.5} top={32} color={c.steam} duration={2400} delay={800} rise={22} drift={2} />
            <Wisp left={144} top={32} color={c.steam} duration={2400} delay={1600} rise={20} drift={1} />
          </>
        )}
      </Animated.View>
    </View>
  );
}

// ── Swaying curtain at the balcony door ───────────────────────────────────────
function Curtain({ c }) {
  const sway = useSharedValue(0);
  useEffect(() => {
    sway.value = withRepeat(
      withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => cancelAnimation(sway);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(sway.value, [0, 1], [1, -3]) },
      { skewX: `${interpolate(sway.value, [0, 1], [-1.5, 2.5])}deg` },
    ],
  }));
  return (
    <Animated.View pointerEvents="none" style={[s.curtain, style]}>
      <Svg width={28} height={CARD_H - SLAB_H} viewBox="0 0 28 220" preserveAspectRatio="none">
        <Path
          d="M28 0 H6 Q12 30 5 62 Q0 96 8 130 Q12 160 6 190 Q4 205 7 220 H28 Z"
          fill={c.curtain}
          opacity={c.curtainOp}
        />
        <Path d="M14 0 Q18 40 13 90 Q10 140 15 220" stroke={c.curtain} strokeWidth={1} fill="none" opacity={c.curtainOp} />
      </Svg>
    </Animated.View>
  );
}

// ── Main card ─────────────────────────────────────────────────────────────────
/**
 * Props
 *  userName      – name under the greeting
 *  subtitle      – small line under the name (defaults to a line that fits the time of day)
 *  onPressMonth  – optional tap handler for the month chip
 *  previewHour   – optional number 0–23.99 to preview a time of day (e.g. 9, 15.5, 21)
 */
export default function SkyGreetingCard({
  userName = 'there',
  subtitle,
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
    const hh = hourF >= 17 ? hourF : hourF + 24; // 17 → 29
    u = clamp((hh - 17) / 12, 0, 1);
  } else {
    u = clamp((hourF - 5) / 13, 0, 1); // 05:00 → 18:00
  }
  const horizonY = CARD_H - SLAB_H - SKY_H + 34; // sinks behind the skyline here
  const arc = Math.min(CARD_H * 0.52, 112);
  const targetX = size.w * (0.64 + 0.28 * u);
  const targetY = horizonY - arc * Math.sin(Math.PI * u);

  const bodyX = useSharedValue(0);
  const bodyY = useSharedValue(0);

  useEffect(() => {
    if (!size.w) return;
    if (!inited.current) {
      inited.current = true;
      bodyX.value = targetX;
      bodyY.value = targetY + 90; // start below the skyline and rise into place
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
    setSize((prev) => (prev.w === width && prev.h === height ? prev : { w: width, h: height }));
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
        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          <Path d={`M${size.w * 0.5} 40 q4 -5 8 0 q4 -5 8 0`} stroke="#6E8CA3" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <Path d={`M${size.w * 0.55} 58 q3 -4 6 0 q3 -4 6 0`} stroke="#6E8CA3" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </Svg>
      ) : null}

      {/* sun / moon (drawn before the skyline so it rises and sets behind it) */}
      {ready ? (
        <Animated.View style={[s.body, bodyStyle]} pointerEvents="none">
          <CelestialBody key={period} period={period} t={t} />
        </Animated.View>
      ) : null}

      {/* city, railing + floor, person, curtain */}
      {ready ? <Skyline w={size.w} c={t.scene} /> : null}
      {ready ? <RailBase w={size.w} c={t.scene} /> : null}
      {ready ? <Balcony t={t} isNight={isNight} /> : null}
      {ready ? <Curtain c={t.scene} /> : null}

      {/* text + chips */}
      <View style={s.content}>
        <Text style={[s.hello, { color: t.hello }]}>{getGreeting(hourF)},</Text>
        <Text style={[s.name, { color: t.title }]} numberOfLines={1}>
          {userName} 👋
        </Text>
        <Text style={[s.sub, { color: t.sub }]} numberOfLines={2}>
          {subtitle || DEFAULT_SUBTITLE[period]}
        </Text>

        <View style={s.chipCol}>
          <View style={[s.chip, { backgroundColor: t.chipBg, borderColor: t.chipBorder }]}>
            <Text style={s.chipIcon}>{t.icon}</Text>
            <Text style={[s.chipText, { color: t.chipText }]}>
              {getLabel(hourF)} · {formatTime(now)}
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
    height: CARD_H,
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
  skyline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: SLAB_H,
    height: SKY_H,
  },
  base: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: SCENE_H,
  },
  scene: {
    position: 'absolute',
    right: 16,
    bottom: 0,
    width: SCENE_W,
    height: SCENE_H,
  },
  curtain: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 28,
    height: CARD_H - SLAB_H,
  },
  content: {
    height: CARD_H,
    padding: 20,
    paddingBottom: 18,
    alignItems: 'flex-start',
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
    maxWidth: '46%',
  },
  chipCol: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 'auto',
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