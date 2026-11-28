import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Dimensions,
  StatusBar,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  FadeInDown,
  FadeIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AtSign, KeyRound, Eye, EyeOff, ArrowRight, Check } from 'lucide-react-native';

import { ENDPOINTS } from '@/constants/api';
import {
  storeTokens,
  storeUser,
  setSessionPersistence,
  storeSavedUsername,
  getSavedUsername,
  getRememberMe,
} from '@/utils/storage';
import { toast } from '@/components/ui/ToastProvider';

const { width, height } = Dimensions.get('window');

// ── Warm palette matching the reference ───────────────────────────────────────
const C = {
  bg: '#F5EFE9',          // warm cream background
  bgGrid: '#EDE5DC',      // slightly darker for grid lines
  card: '#FFFFFF',
  inputBg: '#F7F4F1',
  border: '#E8E0D8',
  text: '#1A1512',
  textSub: '#6B5E54',
  textMuted: '#A99B92',
  orange: '#E8623A',
  orangeLight: '#F08060',
  orangeDeep: '#C94A25',
  pill: '#FFFFFF',
  pillText: '#5A4E47',
};

// ── Squared grid background ───────────────────────────────────────────────────
const CELL = 28; // square size in px

function GridBackground() {
  const cols = Math.ceil(width / CELL) + 1;
  const rows = Math.ceil(height / CELL) + 2;
  const cells = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Checkerboard: every other cell gets a very subtle warm tint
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
      {/* Vignette fade to soften edges */}
      <LinearGradient
        colors={['rgba(245,239,233,0.0)', 'rgba(245,239,233,0.72)', 'rgba(245,239,233,0.98)']}
        locations={[0, 0.55, 1]}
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
    width: CELL - 1,   // -1 leaves a 1 px gap = visible border line
    height: CELL - 1,
    borderRadius: 0,
  },
  vignette: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: height * 0.55,
  },
});

// ── App Icon ──────────────────────────────────────────────────────────────────
function AppIcon() {
  return (
    <View style={iconStyles.shadow}>
      <View style={[iconStyles.card, { overflow: 'hidden', padding: 0 }]}>
        <Image
          source={require('../../../assets/dextor_logo.jpg')}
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
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
  card: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F0E8E0',
  },
  iconWrap: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Simple "D>" rendered as two shapes
  dLeft: {
    position: 'absolute',
    left: 2,
    top: 4,
    width: 5,
    height: 30,
    borderRadius: 3,
    backgroundColor: C.orange,
  },
  arrow: {
    position: 'absolute',
    left: 10,
    top: 0,
    width: 0,
    height: 0,
    borderTopWidth: 19,
    borderBottomWidth: 19,
    borderLeftWidth: 22,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: C.orangeLight,
  },
});

// ── Pill badge ────────────────────────────────────────────────────────────────
function Pill({ dot, text }) {
  return (
    <View style={pillStyles.pill}>
      {dot && <View style={pillStyles.dot} />}
      {!dot && <Text style={pillStyles.lockIcon}>🔒</Text>}
      <Text style={pillStyles.text}>{text}</Text>
    </View>
  );
}

const pillStyles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.pill,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 6,
    shadowColor: '#B07A5A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0E8E0',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 99,
    backgroundColor: C.orange,
  },
  lockIcon: {
    fontSize: 10,
  },
  text: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10,
    color: C.text,
    letterSpacing: 0.3,
  },
});

// ── Main Login Screen ─────────────────────────────────────────────────────────
export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [userFocused, setUserFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);

  useEffect(() => {
    Promise.all([getRememberMe(), getSavedUsername()]).then(([rem, savedUser]) => {
      setRememberMe(rem);
      if (rem && savedUser) {
        setUsername(savedUser);
      }
    });
  }, []);

  const shakeX = useSharedValue(0);
  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const shake = () => {
    shakeX.value = withSequence(
      withTiming(-10, { duration: 55 }),
      withTiming(10, { duration: 55 }),
      withTiming(-8, { duration: 55 }),
      withTiming(8, { duration: 55 }),
      withTiming(0, { duration: 55 }),
    );
  };

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      shake();
      toast.info('Missing fields', 'Please enter your Work ID and credentials.');
      return;
    }
    setLoading(true);
    try {
      console.log('Attempting login to:', ENDPOINTS.LOGIN);
      const res = await fetch(ENDPOINTS.LOGIN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        shake();
        toast.error('Access Denied', data.message || 'Invalid credentials.');
        return;
      }
      await setSessionPersistence(rememberMe);
      await storeTokens(data.accessToken, data.refreshToken, rememberMe);
      await storeUser(data.user, rememberMe);
      await storeSavedUsername(rememberMe ? username.trim() : '');
      router.replace('/(tabs)');
    } catch (err) {
      shake();
      console.error('Login error:', err);
      toast.error('Connection Failed', err.message || 'Unable to reach backend server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <GridBackground />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            s.scroll,
            {
              paddingTop: Math.max(insets.top + 16, 44),
              paddingBottom: Math.max(insets.bottom + 16, 32),
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.contentResponsive}>
          {/* App icon */}
          <Animated.View entering={FadeInDown.delay(150).duration(500)} style={s.iconRow}>
            <AppIcon />
          </Animated.View>

          {/* Brand heading */}
          <Animated.View entering={FadeInDown.delay(200).duration(500)} style={s.headingBlock}>
            <View style={s.brandRow}>
              <View style={s.brandLine} />
              <Text style={s.brandLabel}>DEXTOR MEDIATECH</Text>
              <View style={s.brandLine} />
            </View>
            <Text style={s.mainTitle}>The Agency Portal</Text>
            <Text style={s.subtitle}>
              Access creative media operations, talent &{'\n'}production pipelines
            </Text>
          </Animated.View>

          {/* Form card */}
          <Animated.View
            entering={FadeInDown.delay(280).duration(500).springify()}
            style={[s.card, cardStyle]}
          >
            {/* Work ID row */}
            <View style={s.labelRow}>
              <Text style={s.fieldLabel}>Username</Text>
            </View>
            <View style={[s.inputWrap, userFocused && s.inputFocused]}>
              <View style={{ width: 24, alignItems: 'center', justifyContent: 'center', marginRight: 6 }}>
                <AtSign size={16} color={C.textSub} />
              </View>
              <TextInput
                style={s.input}
                value={username}
                onChangeText={setUsername}
                placeholder="Enter work ID or email"
                placeholderTextColor={C.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                onFocus={() => setUserFocused(true)}
                onBlur={() => setUserFocused(false)}
              />
            </View>

            {/* Credentials row */}
            <View style={[s.labelRow, { marginTop: 14 }]}>
              <Text style={s.fieldLabel}>Credentials</Text>
            </View>
            <View style={[s.inputWrap, passFocused && s.inputFocused]}>
              <View style={{ width: 24, alignItems: 'center', justifyContent: 'center', marginRight: 6 }}>
                <KeyRound size={16} color={C.textSub} />
              </View>
              <TextInput
                style={s.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter secure key"
                placeholderTextColor={C.textMuted}
                secureTextEntry={!showPass}
                onFocus={() => setPassFocused(true)}
                onBlur={() => setPassFocused(false)}
              />
              <TouchableOpacity onPress={() => setShowPass(p => !p)} style={s.eyeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                {showPass ? <EyeOff size={16} color={C.textSub} /> : <Eye size={16} color={C.textSub} />}
              </TouchableOpacity>
            </View>

            {/* Remember Me Toggle */}
            <TouchableOpacity
              style={s.rememberRow}
              onPress={() => setRememberMe((r) => !r)}
              activeOpacity={0.75}
            >
              <View style={[s.checkbox, rememberMe && s.checkboxChecked]}>
                {rememberMe ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : null}
              </View>
              <Text style={s.rememberText}>Remember me</Text>
            </TouchableOpacity>

            {/* CTA button */}
            <TouchableOpacity
              onPress={handleLogin}
              activeOpacity={0.86}
              disabled={loading}
              style={{ marginTop: 20, borderRadius: 14, overflow: 'hidden' }}
            >
              <LinearGradient
                colors={[C.orange, C.orangeLight, C.orange]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.ctaBtn}
              >
                {loading
                  ? <ActivityIndicator color="#fff" size="small" />
                  : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={s.ctaText}>Authenticate & Enter Portal</Text>
                      <ArrowRight size={17} color="#FFFFFF" strokeWidth={2.2} style={{ marginLeft: 8 }} />
                    </View>
                  )
                }
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {/* Footer */}
          <Animated.View entering={FadeIn.delay(500).duration(400)} style={s.footer}>
            <Text style={s.footerCopy}>© 2026 DEXTOR MEDIATECH CORP. ALL RIGHTS RESERVED.</Text>
          </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },
  scroll: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  contentResponsive: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
  },

  // Pills
  pills: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    marginBottom: 36,
    gap: 10,
  },

  // Icon
  iconRow: {
    marginBottom: 20,
  },

  // Heading
  headingBlock: {
    alignItems: 'center',
    marginBottom: 28,
    gap: 6,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  brandLine: {
    flex: 1,
    height: 1,
    backgroundColor: C.orange,
    opacity: 0.4,
    maxWidth: 28,
  },
  brandLabel: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.orange,
    letterSpacing: 2.2,
  },
  mainTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 30,
    color: C.text,
    textAlign: 'center',
    letterSpacing: -0.4,
    lineHeight: 36,
  },
  subtitle: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13.5,
    color: C.textSub,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Card
  card: {
    backgroundColor: C.card,
    borderRadius: 22,
    padding: 20,
    alignSelf: 'stretch',
    shadowColor: '#8B6050',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.10,
    shadowRadius: 20,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#F0E8E0',
  },

  // Label row
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  fieldLabel: {
    fontFamily: 'Outfit-Medium',
    fontSize: 13,
    color: C.text,
  },

  // SSO pill
  ssoPill: {
    backgroundColor: C.inputBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: C.border,
  },
  ssoText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10,
    color: C.textSub,
    letterSpacing: 0.8,
  },

  // Remember Me
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: C.border,
    backgroundColor: C.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: C.orange,
    borderColor: C.orange,
  },
  rememberText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 13.5,
    color: C.textSub,
  },

  // Input
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.inputBg,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: C.border,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  inputFocused: {
    borderColor: C.orange,
    backgroundColor: '#FFF8F5',
  },
  inputIcon: {
    fontSize: 16,
    color: C.textSub,
    fontFamily: 'Outfit-Regular',
  },
  input: {
    flex: 1,
    fontFamily: 'Outfit-Regular',
    fontSize: 15,
    color: C.text,
    height: '100%',
  },
  eyeBtn: {
    paddingLeft: 4,
  },
  eyeIcon: {
    fontSize: 10,
  },

  // CTA
  ctaBtn: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  ctaText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },

  // Footer
  footer: {
    marginTop: 28,
    alignItems: 'center',
    gap: 4,
  },
  footerTop: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textMuted,
    textAlign: 'center',
  },
  footerCopy: {
    fontFamily: 'Outfit-Regular',
    fontSize: 10,
    color: C.textMuted,
    letterSpacing: 0.3,
    textAlign: 'center',
  },
});
