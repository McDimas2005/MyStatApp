import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

const paths = {
  bank: 'M4 10a7 7 0 0 1 6-4h3l3.5-2v4a6 6 0 0 1 2.5 4H21v4h-2.5a6 6 0 0 1-2 2l-.5 3h-2l-.5-2H9l-.5 2h-2L6 18a6 6 0 0 1-2-4V10Zm0 3H2a1.5 1.5 0 0 1 0-3m8-1h3m3 3h.01',
  bag: 'M5 8h14l1 13H4L5 8Zm4 0V6a3 3 0 0 1 6 0v2',
  budget: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm3 5h6m-6 5h2m-2 4h6',
  next: 'm9 6 6 6-6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  edit: 'M13.5 6.5l4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4L4.5 15.5 4 20z',
  external: 'M13 5h6v6m0-6-9 9m7-1v6H5V7h6',
  close: 'm6 6 12 12M18 6 6 18',
  check: 'm5 12 4 4 10-10',
  tag: 'M3 5v6l9 9 8-8-9-9H5a2 2 0 0 0-2 2Zm5 3h.01',
};

const tones = {
  primary: { background: colors.accent, border: colors.accent, foreground: colors.surface },
  secondary: { background: colors.raised, border: colors.border, foreground: colors.accentDark },
  shop: { background: '#FFF4EC', border: '#F1DCCB', foreground: '#953F19' },
  danger: { background: '#FFF3F0', border: '#F3DAD4', foreground: '#982F22' },
};

export function FinanceGlyph({ name, size = 20, color = colors.accentDark }) {
  return (
    <Svg accessibilityElementsHidden width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function FinanceButton({
  title, icon, onPress, style, tone = 'primary', disabled, accessibilityLabel,
}) {
  const { background, border, foreground } = tones[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background, borderColor: border },
        style,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      {icon ? <FinanceGlyph name={icon} size={16} color={foreground} /> : null}
      <Text style={[styles.buttonLabel, { color: foreground }]}>{title}</Text>
    </Pressable>
  );
}

export function FinanceField({ label, hint, prefix, ...inputProps }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputFrame}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          {...inputProps}
          accessibilityLabel={label}
          placeholderTextColor={colors.subtle}
          selectionColor={colors.accent}
          style={styles.input}
        />
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function FinanceError({ message }) {
  return message ? (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{message}</Text>
  ) : null;
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 11,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dimmed: { opacity: 0.65 },
  buttonLabel: { flexShrink: 1, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  field: { gap: 7 },
  label: { fontSize: 14, fontWeight: '700', color: colors.ink },
  inputFrame: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 13,
    backgroundColor: colors.raised,
  },
  prefix: {
    paddingLeft: 13,
    paddingRight: 2,
    fontSize: 16,
    fontWeight: '700',
    color: colors.accent,
  },
  input: { flex: 1, minHeight: 50, fontSize: 16, color: colors.ink, padding: 12 },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  error: { color: '#982F22', fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
