// Dextor Mediatech — Design Tokens
// Color palette: fresh, light, professional

export const Colors = {
  // Brand
  primary: '#2563EB',       // Royal blue
  primaryLight: '#EFF6FF',  // Ice blue bg
  primaryMid: '#BFDBFE',    // Soft blue
  accent: '#06B6D4',        // Cyan accent

  // Status
  success: '#10B981',
  successLight: '#ECFDF5',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  danger: '#EF4444',
  dangerLight: '#FEF2F2',

  // Neutrals
  white: '#FFFFFF',
  background: '#F7F9FC',    // Page background
  surface: '#FFFFFF',       // Cards
  surfaceAlt: '#F1F5F9',    // Secondary surface
  border: '#E2E8F0',
  borderLight: '#F1F5F9',

  // Text
  textPrimary: '#0F172A',   // Near black
  textSecondary: '#475569', // Medium grey
  textMuted: '#94A3B8',     // Light grey
  textOnPrimary: '#FFFFFF',

  // Overlay
  overlay: 'rgba(15,23,42,0.4)',

  // Gradient
  gradientStart: '#2563EB',
  gradientEnd: '#06B6D4',

  // Role badge
  roleBadgeOwner: '#7C3AED',
  roleBadgeOwnerBg: '#EDE9FE',
  roleBadgeStaff: '#0369A1',
  roleBadgeStaffBg: '#E0F2FE',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 999,
};

export const FontSize = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 30,
  display: 36,
};

export const Shadow = {
  sm: {
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 12,
    elevation: 5,
  },
  lg: {
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 10,
  },
};
