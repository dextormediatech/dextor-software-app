export const C = {
  bg: '#F8F9FC',
  card: '#FFFFFF',
  border: '#EEF0F6',
  borderLight: '#F3F5F9',
  inputBg: '#F8F9FC',
  text: '#111625',
  textSub: '#7B8497',
  textMuted: '#9DA6B9',

  // Brand Accents
  caramel: '#C79F6F',
  caramelDark: '#B58E5E',
  caramelBg: '#FBF2E3',
  caramelText: '#8C6734',
  caramelBorder: '#EAD5B8',

  coral: '#E8623A',
  coralBg: '#FEECE7',
  coralText: '#C24124',

  slate: '#92A1C6',
  slateBg: '#EEF1FA',
  slateText: '#556694',

  emerald: '#059669',
  emeraldBg: '#ECFDF5',
  emeraldBorder: '#A7F3D0',

  danger: '#EF4444',
  dangerBg: '#FEE2E2',
  dangerBorder: '#FECACA',
};

export const AVATAR_PALETTES = [
  ['#C79F6F', '#DEBA8E'],
  ['#E8623A', '#F2947A'],
  ['#556694', '#7D8EBD'],
  ['#2D7A58', '#51A880'],
  ['#9C623C', '#BF8A69'],
];

export function getInitials(name, fallback = 'DM') {
  if (!name) return fallback;
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function formatAmount(amount) {
  if (amount === null || amount === undefined || amount === '') return null;
  const num = Number(amount);
  if (Number.isNaN(num)) return String(amount);
  return `₹ ${num.toLocaleString('en-IN')}`;
}

export function getTodayIso() {
  return new Date().toISOString().split('T')[0];
}
