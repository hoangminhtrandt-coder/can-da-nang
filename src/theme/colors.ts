export interface AppThemeColors {
  primary: string;
  primaryLight: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  tertiaryContainer: string;
  background: string;
  surface: string;
  surfaceVariant: string;
  outline: string;
  outlineVariant: string;
  textPrimary: string;
  textSecondary: string;
  success: string;
  error: string;
  errorContainer: string;
  lcdBg: string;
  lcdText: string;
  lcdLabel: string;
  lcdMuted: string;
}

export const LightThemeColors: AppThemeColors = {
  primary: '#1B5E20',
  primaryLight: '#2E7D32',
  primaryContainer: '#D6F5D8',
  onPrimaryContainer: '#002204',
  secondary: '#D97706',
  secondaryContainer: '#FEF3C7',
  onSecondaryContainer: '#451A03',
  tertiary: '#0284C7',
  tertiaryContainer: '#E0F2FE',
  background: '#F8FAF7',
  surface: '#FFFFFF',
  surfaceVariant: '#EEF2EA',
  outline: '#758572',
  outlineVariant: '#C5CEBF',
  textPrimary: '#181D17',
  textSecondary: '#42493F',
  success: '#16A34A',
  error: '#DC2626',
  errorContainer: '#FEE2E2',
  lcdBg: '#1E2922',
  lcdText: '#22C55E',
  lcdLabel: '#4ADE80',
  lcdMuted: '#6B7280',
};

export const DarkThemeColors: AppThemeColors = {
  primary: '#81C784',
  primaryLight: '#66BB6A',
  primaryContainer: '#0D3812',
  onPrimaryContainer: '#D6F5D8',
  secondary: '#F59E0B',
  secondaryContainer: '#451A03',
  onSecondaryContainer: '#FEF3C7',
  tertiary: '#38BDF8',
  tertiaryContainer: '#082F49',
  background: '#111411',
  surface: '#1A1F1A',
  surfaceVariant: '#2B332B',
  outline: '#8C9B89',
  outlineVariant: '#3F4B3E',
  textPrimary: '#E2E7E0',
  textSecondary: '#A8B3A5',
  success: '#22C55E',
  error: '#EF4444',
  errorContainer: '#450A0A',
  lcdBg: '#101813',
  lcdText: '#4ADE80',
  lcdLabel: '#86EFAC',
  lcdMuted: '#6B7280',
};
