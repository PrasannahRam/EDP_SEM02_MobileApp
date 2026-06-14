/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

const brandNavy = '#081B3A';
const brandBlue = '#2D8CFF';
const brandCyan = '#65D0FF';
const brandWhite = '#F7FBFF';
const brandMuted = '#9BB0C8';
const brandLightSurface = '#F5F8FC';

export const Colors = {
  light: {
    text: '#10243F',
    background: brandLightSurface,
    tint: brandBlue,
    icon: '#5C718C',
    tabIconDefault: '#5C718C',
    tabIconSelected: brandBlue,
  },
  dark: {
    text: brandWhite,
    background: brandNavy,
    tint: brandCyan,
    icon: brandMuted,
    tabIconDefault: brandMuted,
    tabIconSelected: brandCyan,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
