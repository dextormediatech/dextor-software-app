import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  StatusBar,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  withDelay,
  Easing,
  interpolate,
  Extrapolation,
  FadeIn,
  FadeInDown,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

// ── Color Theme matching Login & Dashboard ─────────────────────────────────────
const C = {
  bg: '#F5EFE9',          // Warm cream agency backdrop
  card: '#FFFFFF',
  border: '#E8E0D8',
  borderLight: '#F0E8E0',
  text: '#111625',
  textSub: '#6B5E54',
  textMuted: '#A99B92',

  caramel: '#C79F6F',
  caramelBg: '#FBF2E3',
  caramelText: '#8C6734',
  caramelBorder: '#EAD5B8',

  coral: '#E8623A',
  coralLight: '#F08060',
  coralBg: '#FEECE7',
  coralText: '#C24124',

  slate: '#92A1C6',
  slateBg: '#EEF1FA',
  slateText: '#556694',
};

// ── 4 Agency Core Pillars ──────────────────────────────────────────────────────
const PILLARS = [
  {
    step: '01 / 04',
    title: 'Digital Marketing',
    category: 'Brand Strategy & Media Direction',
    icon: '🎯',
    accentColor: C.coral,
    accentBg: C.coralBg,
    accentText: C.coralText,
  },
  {
    step: '02 / 04',
    title: 'Software Development',
    category: 'Enterprise Engineering & Mobile Labs',
    icon: '⚡',
    accentColor: C.caramel,
    accentBg: C.caramelBg,
    accentText: C.caramelText,
  },
  {
    step: '03 / 04',
    title: 'Performance Marketing',
    category: 'Data-Driven Growth & Conversion Engines',
    icon: '📈',
    accentColor: C.coral,
    accentBg: C.coralBg,
    accentText: C.coralText,
  },
  {
    step: '04 / 04',
    title: 'AI Automation',
    category: 'Autonomous Workflows & Neural Agents',
    icon: '🤖',
    accentColor: C.caramel,
    accentBg: C.caramelBg,
    accentText: C.caramelText,
  },
];

const STAGE_DURATION = 650; // Each pillar holds for 650ms (total ~2600ms)
const FINALE_START = 2650;  // Convergence begins
const TOTAL_DURATION = 4600;// Navigation triggers

// ── Squared Grid Pattern (Login consistency) ──────────────────────────────────
const CELL = 30;
function GridBackground() {
  const cols = Math.ceil(width / CELL) + 1;
  const rows = Math.ceil(height / CELL) + 2;
  const cells = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shaded = (r + c) % 2 === 0;
      cells.push(
        <View
          key={`${r}-${c}`}
          style={[
            gridStyles.cell,
            {
              top: r * CELL,
              left: c * CELL,
              backgroundColor: shaded ? '#EDE5DC' : '#F0EAE2',
            },
          ]}
        />
      );
    }
  }

  return (
    <View style={gridStyles.root} pointerEvents="none">
      {cells}
      <LinearGradient
        colors={['rgba(245,239,233,0.2)', 'rgba(245,239,233,0.7)', 'rgba(245,239,233,0.96)']}
        locations={[0, 0.6, 1]}
        style={gridStyles.vignette}
      />
    </View>
  );
}

const gridStyles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  cell: {
    position: 'absolute',
    width: CELL - 1,
    height: CELL - 1,
  },
  vignette: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: height * 0.6,
  },
});

// ── App Emblem Card ────────────────────────────────────────────────────────────
function EmblemIcon() {
  return (
    <View style={iconStyles.shadow}>
      <View style={[iconStyles.card, { overflow: 'hidden', padding: 0 }]}>
        <Image
          source={require('../../assets/dextor_logo.jpg')}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      </View>
    </View>
  );
}

const iconStyles = StyleSheet.create({
  shadow: {
    shadowColor: '#B07A5A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 8,
  },
  card: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#F0E8E0',
  },
  iconWrap: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dLeft: {
    position: 'absolute',
    left: 3,
    top: 5,
    width: 5.5,
    height: 32,
    borderRadius: 3,
    backgroundColor: C.coral,
  },
  arrow: {
    position: 'absolute',
    left: 11,
    top: 1,
    width: 0,
    height: 0,
    borderTopWidth: 20,
    borderBottomWidth: 20,
    borderLeftWidth: 24,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: C.coralLight,
  },
});

// ── Main Splash Component ─────────────────────────────────────────────────────
export default function DextorSplashScreen({ onFinish }) {
  const insets = useSafeAreaInsets();
  const [activePillarIndex, setActivePillarIndex] = useState(0);
  const [isFinale, setIsFinale] = useState(false);
  const hasFinishedRef = useRef(false);

  // Animation values
  const pillarOpacity = useSharedValue(0);
  const pillarTranslateY = useSharedValue(20);
  const progressBar = useSharedValue(0);

  // Finale values
  const finaleOpacity = useSharedValue(0);
  const finaleScale = useSharedValue(0.85);
  const finaleLinesWidth = useSharedValue(0);
  const screenFade = useSharedValue(1);

  const finish = () => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    screenFade.value = withTiming(0, { duration: 320, easing: Easing.out(Easing.quad) }, (finished) => {
      'worklet';
      if (finished && onFinish) {
        runOnJS(onFinish)();
      }
    });
  };

  useEffect(() => {
    // 1. Overall timeline progress bar (0% -> 100% over 4.5s)
    progressBar.value = withTiming(1, {
      duration: TOTAL_DURATION - 200,
      easing: Easing.linear,
    });

    // 2. Animate the 4 pillars in succession
    const animatePillar = (index) => {
      setActivePillarIndex(index);
      pillarOpacity.value = 0;
      pillarTranslateY.value = 16;

      pillarOpacity.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.quad) });
      pillarTranslateY.value = withSpring(0, { damping: 14, stiffness: 140 });

      // Exit transition before next
      if (index < PILLARS.length - 1) {
        setTimeout(() => {
          pillarOpacity.value = withTiming(0, { duration: 180, easing: Easing.in(Easing.quad) });
          pillarTranslateY.value = withTiming(-14, { duration: 180 });
        }, STAGE_DURATION - 180);
      }
    };

    // Trigger initial pillar
    animatePillar(0);

    const timer1 = setTimeout(() => animatePillar(1), STAGE_DURATION);
    const timer2 = setTimeout(() => animatePillar(2), STAGE_DURATION * 2);
    const timer3 = setTimeout(() => animatePillar(3), STAGE_DURATION * 3);

    // 3. Trigger Grand Finale at FINALE_START (~2.65s)
    const finaleTimer = setTimeout(() => {
      setIsFinale(true);
      pillarOpacity.value = withTiming(0, { duration: 200 });

      // Finale entrance
      finaleOpacity.value = withTiming(1, { duration: 400 });
      finaleScale.value = withSpring(1, { damping: 13, stiffness: 120 });
      finaleLinesWidth.value = withTiming(36, { duration: 500, easing: Easing.out(Easing.cubic) });
    }, FINALE_START);

    // 4. Completion timer
    const completeTimer = setTimeout(() => {
      finish();
    }, TOTAL_DURATION);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(finaleTimer);
      clearTimeout(completeTimer);
    };
  }, []);

  // Animated styles
  const animPillarStyle = useAnimatedStyle(() => ({
    opacity: pillarOpacity.value,
    transform: [{ translateY: pillarTranslateY.value }],
  }));

  const animProgressStyle = useAnimatedStyle(() => ({
    width: `${progressBar.value * 100}%`,
  }));

  const animFinaleStyle = useAnimatedStyle(() => ({
    opacity: finaleOpacity.value,
    transform: [{ scale: finaleScale.value }],
  }));

  const animLineStyle = useAnimatedStyle(() => ({
    width: finaleLinesWidth.value,
  }));

  const animScreenStyle = useAnimatedStyle(() => ({
    opacity: screenFade.value,
  }));

  const currentPillar = PILLARS[activePillarIndex];

  return (
    <Animated.View style={[s.root, animScreenStyle]}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <GridBackground />

      {/* Top Header Row with Skip Button */}
      <View style={[s.topRow, { paddingTop: Math.max(insets.top, 14) + 6 }]}>
        <View style={s.topBrand}>
          <Text style={s.topBrandText}>DEXTOR</Text>
          <View style={s.topDot} />
          <Text style={s.topBrandSub}>STUDIO 2026</Text>
        </View>

        <TouchableOpacity
          style={s.skipBtn}
          onPress={finish}
          activeOpacity={0.75}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={s.skipText}>Skip →</Text>
        </TouchableOpacity>
      </View>

      {/* Center Stage Container */}
      <View style={s.centerStage}>
        {/* PHASE 1: Pillars Showcase */}
        {!isFinale && (
          <Animated.View style={[s.pillarBox, animPillarStyle]}>
            {/* Step badge */}
            <View style={s.stepPill}>
              <View style={[s.stepDot, { backgroundColor: currentPillar.accentColor }]} />
              <Text style={s.stepText}>{currentPillar.step}</Text>
            </View>

            {/* Icon Bubble */}
            <View style={[s.pillarIconWrap, { backgroundColor: currentPillar.accentBg }]}>
              <Text style={s.pillarIcon}>{currentPillar.icon}</Text>
            </View>

            {/* Title */}
            <Text style={s.pillarTitle} numberOfLines={1}>
              {currentPillar.title}
            </Text>

            {/* Category descriptor */}
            <Text style={s.pillarCategory} numberOfLines={2}>
              {currentPillar.category}
            </Text>
          </Animated.View>
        )}

        {/* PHASE 2: Dextor Mediatech Grand Reveal */}
        {isFinale && (
          <Animated.View style={[s.finaleBox, animFinaleStyle]}>
            {/* Emblem Card */}
            <View style={s.emblemWrap}>
              <EmblemIcon />
            </View>

            {/* Brand Header */}
            <View style={s.brandBar}>
              <Animated.View style={[s.brandLine, animLineStyle]} />
              <Text style={s.brandName}>DEXTOR MEDIATECH</Text>
              <Animated.View style={[s.brandLine, animLineStyle]} />
            </View>

            {/* Main Portal Title */}
            <Text style={s.mainTitle}>The Agency Portal</Text>

            {/* Agency Slogan */}
            <Text style={s.tagline}>
              Engineering creative media, software & AI systems
            </Text>

            {/* Portal Ready Badge */}
            <View style={s.portalPill}>
              <View style={s.readyDot} />
              <Text style={s.portalPillText}>Workspace Initialized</Text>
            </View>
          </Animated.View>
        )}
      </View>

      {/* Bottom Progress Bar & Agency Meta */}
      <View style={[s.bottomRow, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
        {/* Stage progress segments */}
        <View style={s.progressTrack}>
          <Animated.View style={[s.progressFill, animProgressStyle]} />
        </View>

        <View style={s.footerMeta}>
          <Text style={s.footerMetaText}>Digital Marketing • Software • Performance • AI</Text>
          <Text style={s.copyrightText}>© 2026 DEXTOR MEDIATECH CORP.</Text>
        </View>
      </View>
    </Animated.View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
    justifyContent: 'space-between',
  },

  // Top Row
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    zIndex: 10,
  },
  topBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topBrandText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 12,
    color: C.coral,
    letterSpacing: 1.5,
  },
  topDot: {
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: C.textMuted,
  },
  topBrandSub: {
    fontFamily: 'Outfit-Medium',
    fontSize: 10.5,
    color: C.textSub,
    letterSpacing: 1.2,
  },
  skipBtn: {
    backgroundColor: C.card,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5.5,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#B07A5A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  skipText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.textSub,
    letterSpacing: 0.3,
  },

  // Center Stage
  centerStage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  // Pillar Box
  pillarBox: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 380,
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.card,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 24,
    shadowColor: '#B07A5A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stepText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 11,
    color: C.text,
    letterSpacing: 1.2,
  },
  pillarIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
    shadowColor: '#B07A5A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  pillarIcon: {
    fontSize: 30,
  },
  pillarTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 30,
    color: C.text,
    textAlign: 'center',
    letterSpacing: -0.5,
    lineHeight: 36,
    marginBottom: 8,
  },
  pillarCategory: {
    fontFamily: 'Outfit-Regular',
    fontSize: 14,
    color: C.textSub,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },

  // Finale Box
  finaleBox: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 380,
  },
  emblemWrap: {
    marginBottom: 22,
  },
  brandBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  brandLine: {
    height: 1,
    backgroundColor: C.coral,
    opacity: 0.45,
  },
  brandName: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.coral,
    letterSpacing: 2.5,
  },
  mainTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 32,
    color: C.text,
    textAlign: 'center',
    letterSpacing: -0.6,
    lineHeight: 38,
    marginBottom: 6,
  },
  tagline: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13.5,
    color: C.textSub,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  portalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.caramelBg,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: C.caramelBorder,
  },
  readyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  portalPillText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.caramelText,
    letterSpacing: 0.3,
  },

  // Bottom Progress & Meta
  bottomRow: {
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 12,
  },
  progressTrack: {
    width: width * 0.72,
    maxWidth: 300,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#E4DDD4',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: C.coral,
  },
  footerMeta: {
    alignItems: 'center',
    gap: 3,
  },
  footerMetaText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 11,
    color: C.textSub,
    letterSpacing: 0.4,
  },
  copyrightText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 9.5,
    color: C.textMuted,
    letterSpacing: 0.5,
  },
});
