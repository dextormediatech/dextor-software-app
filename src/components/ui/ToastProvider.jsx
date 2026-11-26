import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react-native';
import { C } from '@/constants/appTheme';

let listener = null;

export const toast = {
  show: ({ type = 'info', title, message, duration = 3200 }) => {
    if (listener) {
      listener({
        id: Date.now() + Math.random(),
        type,
        title,
        message,
        duration,
      });
    }
  },
  success: (title, message, duration = 3200) =>
    toast.show({ type: 'success', title, message, duration }),
  error: (title, message, duration = 3800) =>
    toast.show({ type: 'error', title, message, duration }),
  info: (title, message, duration = 3200) =>
    toast.show({ type: 'info', title, message, duration }),
};

const VARIANT_CONFIG = {
  success: {
    bg: '#FFFFFF',
    border: C.emeraldBorder,
    accent: C.emerald,
    iconBg: C.emeraldBg,
    Icon: CheckCircle2,
  },
  error: {
    bg: '#FFFFFF',
    border: C.dangerBorder,
    accent: C.danger,
    iconBg: C.dangerBg,
    Icon: AlertCircle,
  },
  info: {
    bg: '#FFFFFF',
    border: C.caramelBorder,
    accent: C.caramelText,
    iconBg: C.caramelBg,
    Icon: Info,
  },
};

export function ToastProvider({ children }) {
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(null);
  const timerRef = useRef(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setCurrent(null);
  }, []);

  useEffect(() => {
    listener = (nextToast) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setCurrent(nextToast);
      timerRef.current = setTimeout(() => {
        setCurrent(null);
        timerRef.current = null;
      }, nextToast.duration || 3200);
    };

    return () => {
      listener = null;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const cfg = current ? VARIANT_CONFIG[current.type] || VARIANT_CONFIG.info : null;
  const Icon = cfg?.Icon;

  return (
    <View style={{ flex: 1 }}>
      {children}

      {current && cfg ? (
        <View
          pointerEvents="box-none"
          style={[
            s.portal,
            { top: Math.max(insets.top + 10, Platform.OS === 'ios' ? 48 : 24) },
          ]}
        >
          <Animated.View
            key={current.id}
            entering={FadeInUp.duration(220).springify().damping(18)}
            exiting={FadeOutUp.duration(180)}
            style={[
              s.toastCard,
              {
                backgroundColor: cfg.bg,
                borderColor: cfg.border,
              },
            ]}
          >
            <View style={[s.leftStripe, { backgroundColor: cfg.accent }]} />

            <View style={[s.iconCircle, { backgroundColor: cfg.iconBg }]}>
              <Icon size={17} color={cfg.accent} strokeWidth={2.2} />
            </View>

            <View style={s.textCol}>
              {current.title ? (
                <Text style={s.title} numberOfLines={1}>
                  {current.title}
                </Text>
              ) : null}
              {current.message ? (
                <Text style={s.message} numberOfLines={3}>
                  {current.message}
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={dismiss}
              style={s.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={14} color={C.textMuted} />
            </TouchableOpacity>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  portal: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 20,
    alignItems: 'center',
  },
  toastCard: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.2,
    paddingVertical: 12,
    paddingRight: 12,
    paddingLeft: 14,
    gap: 11,
    overflow: 'hidden',
    shadowColor: '#111625',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 10,
  },
  leftStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: 'Outfit-Bold',
    fontSize: 13.5,
    color: C.text,
  },
  message: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    color: C.textSub,
    lineHeight: 17,
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
