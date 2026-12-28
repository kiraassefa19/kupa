import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet,
  Text, TextInput, type TextInputProps, type TextProps, View, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, MAX_WIDTH } from '../theme';
import { initials } from '../lib/format';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type TxtProps = TextProps & {
  size?: number; color?: string; weight?: keyof typeof fonts; center?: boolean;
};
export function Txt({ size = 14, color = colors.ink, weight = 'regular', center, style, ...rest }: TxtProps) {
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[{ fontSize: size, lineHeight: Math.round(size * 1.45), color, fontFamily: fonts[weight] }, center && { textAlign: 'center' }, style]}
    />
  );
}

type ScreenProps = {
  title?: string; subtitle?: string; back?: boolean; dark?: boolean; children: ReactNode; footer?: ReactNode;
  refreshing?: boolean; onRefresh?: () => void; safeBottom?: boolean;
};
/** Page frame: safe areas, keyboard handling, scrolling and a centred column. */
export function Screen({ title, subtitle, back, dark, children, footer, refreshing, onRefresh, safeBottom = true }: ScreenProps) {
  const fg = dark ? '#FFFFFF' : colors.ink;
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: dark ? colors.deep : colors.bg }}
      edges={safeBottom ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {title ? (
          <View style={[styles.column, styles.header]}>
            {back ? (
              <Pressable
                accessibilityRole="button" accessibilityLabel="Back" style={styles.back}
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              >
                <Ionicons name="chevron-back" size={22} color={colors.ink} />
              </Pressable>
            ) : null}
            <View style={{ flex: 1 }}>
              <Txt accessibilityRole="header" size={20} weight="heavy" color={fg}>{title}</Txt>
              {subtitle ? <Txt size={12} color={dark ? colors.onGreen : colors.mute}>{subtitle}</Txt> : null}
            </View>
          </View>
        ) : null}
        <ScrollView
          contentContainerStyle={[styles.column, styles.content]}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
        >
          {children}
        </ScrollView>
        {footer ? <View style={[styles.column, styles.footer]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const Card = ({ children, style }: { children: ReactNode; style?: ViewStyle }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const Hero = ({ children, style }: { children: ReactNode; style?: ViewStyle }) => (
  <View style={[styles.card, { backgroundColor: colors.green }, style]}>{children}</View>
);

type ButtonProps = {
  label: string; onPress: () => void; kind?: 'gold' | 'green' | 'outline' | 'plain';
  icon?: IconName; busy?: boolean; disabled?: boolean; style?: ViewStyle;
};
export function Button({ label, onPress, kind = 'gold', icon, busy, disabled, style }: ButtonProps) {
  const fg = kind === 'green' ? '#FFFFFF' : colors.ink;
  const off = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off, busy }} disabled={off} onPress={onPress}
      style={({ pressed }) => [styles.button, styles[kind], (pressed || off) && { opacity: 0.6 }, style]}
    >
      {busy ? <ActivityIndicator color={fg} /> : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
          <Txt size={15} weight="heavy" color={fg} center style={{ flexShrink: 1 }}>{label}</Txt>
        </>
      )}
    </Pressable>
  );
}

export function Field({ label, ...rest }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt size={13} weight="bold">{label}</Txt>
      <TextInput
        accessibilityLabel={label} placeholderTextColor="#6B7A72" maxFontSizeMultiplier={1.4}
        {...rest} style={styles.input}
      />
    </View>
  );
}

export function Choices<T extends string | number>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (value: T) => void;
}) {
  return (
    <View style={styles.choices}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value} accessibilityRole="button" accessibilityState={{ selected: on }}
            onPress={() => onChange(option.value)} style={[styles.choice, on && { backgroundColor: colors.green }]}
          >
            <Txt size={13} weight="heavy" center color={on ? '#FFFFFF' : colors.ink}>{option.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export const Avatar = ({ name, tone = colors.mint, size = 40 }: { name: string; tone?: string; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}>
    <Txt size={size / 3} weight="heavy">{initials(name)}</Txt>
  </View>
);

export function Row({ left, title, subtitle, right }: { left?: ReactNode; title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={styles.row}>
      {left}
      <View style={{ flex: 1 }}>
        <Txt weight="bold" numberOfLines={1}>{title}</Txt>
        {subtitle ? <Txt size={12} color={colors.mute}>{subtitle}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

export const Badge = ({ label, tone = colors.mint }: { label: string; tone?: string }) => (
  <View style={{ backgroundColor: tone, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 }}>
    <Txt size={11} weight="heavy">{label}</Txt>
  </View>
);

export const Progress = ({ value }: { value: number }) => (
  <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}>
    <View style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%`, height: 8, borderRadius: 4, backgroundColor: colors.green }} />
  </View>
);

export const ErrorNote = ({ message, onRetry, dark }: { message: string; onRetry?: () => void; dark?: boolean }) =>
  message ? (
    <View accessibilityRole="alert" style={{ gap: 8 }}>
      <Txt weight="bold" center color={dark ? '#FFD9D2' : colors.danger}>{message}</Txt>
      {onRetry ? <Button kind="outline" label="Try again" onPress={onRetry} /> : null}
    </View>
  ) : null;

export const Loading = () => <ActivityIndicator accessibilityLabel="Loading" size="large" color={colors.green} style={{ margin: 32 }} />;

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8, paddingBottom: 8 },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  content: { flexGrow: 1, gap: 14, paddingTop: 8, paddingBottom: 24 },
  footer: { paddingTop: 8, paddingBottom: 12, gap: 10 },
  card: {
    backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 12,
    shadowColor: colors.ink, shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  button: { minHeight: 52, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  gold: { backgroundColor: colors.gold },
  green: { backgroundColor: colors.green },
  outline: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: '#B9C6BD' },
  plain: { backgroundColor: 'transparent', minHeight: 44 },
  input: { borderWidth: 1, borderColor: '#B9C6BD', borderRadius: 14, padding: 14, fontSize: 16, backgroundColor: colors.card, color: colors.ink, fontFamily: fonts.regular },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { flexGrow: 1, flexBasis: 70, minHeight: 48, borderRadius: 14, borderWidth: 2, borderColor: colors.green, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.line, overflow: 'hidden' },
});
