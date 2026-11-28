import React, { useEffect, useRef } from 'react';
import { View, Text, Image, StyleSheet, StatusBar, Pressable, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  cancelAnimation,
  Easing,
  runOnJS,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const C = {
  bg: '#F5EFE9',
  ink: '#111625',
  sub: '#6B5E54',
  coral: '#E8623A',
  rule: '#DCD2C7',
};

// Timeline (ms) — total ≈ 2.6s
const T = {
  logo: 0,
  word1: 280,
  word2: 400,
  rule: 650,
  tagline: 900,
  exit: 2200,
  exitDuration: 320,
};

const OUT = Easing.bezier(0.22, 1, 0.36, 1); // soft, decisive ease-out
const WORD_H = 52;

// One line of the wordmark, revealed by sliding up out of a clipped box.
function MaskedWord({ children, delay, light, reduced }) {
  const y = useSharedValue(reduced ? 0 : WORD_H);

  useEffect(() => {
    if (reduced) return;
    y.value = withDelay(delay, withTiming(0, { duration: 650, easing: OUT }));
  }, []);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <View style={s.mask}>
      <Animated.Text style={[s.word, light && s.wordLight, style]}>{children}</Animated.Text>
    </View>
  );
}

export default function DextorSplashScreen({ onFinish }) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const done = useRef(false);

  const logoScale = useSharedValue(reduced ? 1 : 0.8);
  const logoOpacity = useSharedValue(reduced ? 1 : 0);
  const ruleW = useSharedValue(reduced ? 1 : 0);
  const taglineOpacity = useSharedValue(reduced ? 1 : 0);
  const taglineY = useSharedValue(reduced ? 0 : 8);
  const screen = useSharedValue(1);

  const complete = () => {
    if (done.current) return;
    done.current = true;
    onFinish && onFinish();
  };

  const exit = (delay, duration) => {
    screen.value = withDelay(
      delay,
      withTiming(0, { duration, easing: Easing.out(Easing.quad) }, (finished) => {
        if (finished) runOnJS(complete)();
      })
    );
  };

  useEffect(() => {
    if (!reduced) {
      logoOpacity.value = withDelay(T.logo, withTiming(1, { duration: 300 }));
      logoScale.value = withDelay(T.logo, withSpring(1, { damping: 16, stiffness: 150 }));
      ruleW.value = withDelay(T.rule, withTiming(1, { duration: 700, easing: OUT }));
      taglineOpacity.value = withDelay(T.tagline, withTiming(1, { duration: 450 }));
      taglineY.value = withDelay(T.tagline, withTiming(0, { duration: 450, easing: OUT }));
    }
    exit(T.exit, T.exitDuration);
    return () => {
      cancelAnimation(screen);
    };
  }, []);

  // Tap anywhere to skip
  const skip = () => {
    if (done.current) return;
    cancelAnimation(screen);
    exit(0, 180);
  };

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));
  const ruleStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: ruleW.value }] }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineY.value }],
  }));
  const screenStyle = useAnimatedStyle(() => ({ opacity: screen.value }));

  return (
    <Animated.View style={[s.root, screenStyle]}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <Pressable style={s.fill} onPress={skip} accessibilityLabel="Skip intro">
        <View style={[s.content, { paddingBottom: Math.max(insets.bottom, 24) + 56 }]}>
          <Animated.View style={[s.logoShadow, logoStyle]}>
            <Image
              source={require('../../assets/dextor_logo.jpg')}
              style={s.logo}
              resizeMode="cover"
            />
          </Animated.View>

          <View style={s.wordmark}>
            <MaskedWord delay={T.word1} reduced={reduced}>
              Dextor
            </MaskedWord>
            <MaskedWord delay={T.word2} light reduced={reduced}>
              Mediatech
            </MaskedWord>
          </View>

          <Animated.View style={[s.rule, ruleStyle]} />

          <Animated.Text style={[s.tagline, taglineStyle]}>
            Clients, projects and teams, run from one place.
          </Animated.Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  fill: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 32,
  },

  logoShadow: {
    alignSelf: 'flex-start',
    marginBottom: 28,
    shadowColor: '#B07A5A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 6,
  },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#fff',
  },

  wordmark: { marginBottom: 22 },
  mask: { height: WORD_H, overflow: 'hidden', justifyContent: 'center' },
  word: {
    fontFamily: 'Outfit-Bold',
    fontSize: 44,
    lineHeight: WORD_H,
    letterSpacing: -1.4,
    color: C.ink,
  },
  wordLight: {
    fontFamily: 'Outfit-Regular',
    color: C.coral,
  },

  rule: {
    height: 1.5,
    width: width - 64,
    backgroundColor: C.rule,
    marginBottom: 16,
    transformOrigin: 'left',
  },
  tagline: {
    fontFamily: 'Outfit-Regular',
    fontSize: 15,
    lineHeight: 22,
    color: C.sub,
    maxWidth: 280,
  },
});