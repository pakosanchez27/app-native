import { Platform } from 'react-native';

export const NezaPalette = {
  primary: '#63102A',
  secondary: '#7F173C',
  secondaryDeep: '#4F0C22',
  gold: '#BC955C',
  sand: '#F2CF91',
  evergreen: '#235B4E',
  surface: '#FBF5EB',
  surfaceSoft: '#FFF8F2',
  card: '#FFFFFF',
  text: '#201815',
  mutedText: '#6F5E63',
  border: '#EAD8DF',
  white: '#FFFFFF',
};

const tintColorLight = NezaPalette.primary;
const tintColorDark = NezaPalette.sand;

export const Colors = {
  light: {
    text: NezaPalette.text,
    background: NezaPalette.surfaceSoft,
    tint: tintColorLight,
    icon: '#86646E',
    tabIconDefault: '#86646E',
    tabIconSelected: tintColorLight,
    card: NezaPalette.card,
    border: NezaPalette.border,
  },
  dark: {
    text: '#F8EFF2',
    background: '#16080E',
    tint: tintColorDark,
    icon: '#CBAAB4',
    tabIconDefault: '#CBAAB4',
    tabIconSelected: tintColorDark,
    card: '#2A111B',
    border: '#53303D',
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Courier New', monospace",
  },
});
