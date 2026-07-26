// BlazeCore theme — warm white/cream palette with earth tones
export const Colors = {
  // Backgrounds
  bg: '#FBF9F6',           // warm white
  bgCard: '#FFFFFF',        // pure white for cards
  bgSecondary: '#F5F2ED',   // light cream
  bgTertiary: '#EDE8E0',    // warm beige

  // Text
  textPrimary: '#2C2826',   // near black with warmth
  textSecondary: '#7A7368', // warm grey
  textMuted: '#B0A89B',     // light warm grey

  // Accent — warm earth tones
  accent: '#C4956A',        // warm tan/gold
  accentLight: '#E8D5C0',   // light tan
  accentDark: '#A07850',    // darker tan

  // Status colors
  success: '#7BAE7F',       // muted green
  warning: '#D4A850',       // warm amber
  error: '#C46A6A',         // muted red
  info: '#7A9EBA',          // muted blue

  // Borders & dividers
  border: '#E8E3DC',        // warm border
  borderLight: '#F0ECE6',   // very light border
  divider: '#EDE8E0',       // divider lines

  // Shadows
  shadow: 'rgba(44, 40, 38, 0.06)',
  shadowMd: 'rgba(44, 40, 38, 0.1)',
  shadowLg: 'rgba(44, 40, 38, 0.15)',

  // Tab bar
  tabActive: '#C4956A',
  tabInactive: '#B0A89B',
  tabBg: '#FFFFFF',

  // Specific
  skeleton: '#EDE8E0',
  inputBg: '#F5F2ED',
  overlay: 'rgba(44, 40, 38, 0.4)',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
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
  md: 15,
  lg: 18,
  xl: 22,
  xxl: 30,
  xxxl: 36,
};

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const cardStyle = {
  backgroundColor: Colors.bgCard,
  borderRadius: Radius.lg,
  padding: Spacing.lg,
  borderWidth: 1,
  borderColor: Colors.border,
  shadowColor: Colors.shadow,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 1,
  shadowRadius: 8,
  elevation: 2,
};

export const shadow = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.04,
  shadowRadius: 8,
  elevation: 2,
};
