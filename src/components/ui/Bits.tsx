import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';

import { Hatch } from '@/components/ui/Hatch';
import { Caption } from '@/components/ui/Typography';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, layout, radius, space, type } from '@/theme/tokens';

type IconName = keyof typeof Ionicons.glyphMap;

// Volver a la pantalla anterior. Es un enlace: siempre tiene destino.
export function BackButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      role="link"
      onPress={onPress}
      style={(state) => {
        const { hovered } = state as { hovered?: boolean };
        return [
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            minHeight: layout.tapTarget,
            alignSelf: 'flex-start',
            paddingRight: space[3],
            cursor: 'pointer',
            opacity: hovered ? 0.75 : 1,
          },
        ] as ViewStyle[];
      }}
    >
      <View aria-hidden>
        <Ionicons name="chevron-back" size={18} color={colors.accentText} />
      </View>
      <Text style={{ fontFamily: fonts.bodySemibold, fontSize: type.body, color: colors.accentText }}>{label}</Text>
    </Pressable>
  );
}

// Botón de solo icono, con nombre accesible.
export function IconButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={disabled}
      onPress={onPress}
      style={(state) => {
        const { hovered, pressed } = state as { hovered?: boolean; pressed: boolean };
        return [
          {
            width: layout.tapTarget,
            height: layout.tapTarget,
            borderRadius: radius.button,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: hovered || pressed ? colors.surfaceElevated : 'transparent',
            opacity: disabled ? 0.4 : 1,
            cursor: disabled ? 'not-allowed' : 'pointer',
          },
        ] as ViewStyle[];
      }}
    >
      <View aria-hidden>
        <Ionicons name={icon} size={22} color={colors.textPrimary} />
      </View>
    </Pressable>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct * 100)}
      style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceElevated, overflow: 'hidden' }}
    >
      <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: colors.accent }} />
    </View>
  );
}

type NoticeTone = 'warning' | 'error' | 'info';

// Aviso con icono de forma distinta por tono, para no depender del color.
export function Notice({ tone, title, children }: { tone: NoticeTone; title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  const palette = {
    warning: { icon: 'alert-circle-outline' as const, fg: colors.warningText, border: colors.warning },
    error: { icon: 'hand-left-outline' as const, fg: colors.errorText, border: colors.error },
    info: { icon: 'information-circle-outline' as const, fg: colors.textSecondary, border: colors.border },
  }[tone];
  return (
    <View
      role={tone === 'info' ? undefined : 'alert'}
      style={{
        flexDirection: 'row',
        gap: space[3],
        padding: space[4],
        borderRadius: radius.button,
        borderWidth: 1,
        borderColor: palette.border,
        backgroundColor: colors.surface,
      }}
    >
      <View aria-hidden style={{ paddingTop: 1 }}>
        <Ionicons name={palette.icon} size={20} color={palette.fg} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {title ? (
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: type.body, color: palette.fg }}>{title}</Text>
        ) : null}
        {typeof children === 'string' ? <Caption tone="primary">{children}</Caption> : children}
      </View>
    </View>
  );
}

// Etiqueta de estado: icono y texto, nunca solo color. hatch = parcial o
// secundario (descarga, descanso), el motivo de identidad de la app.
export function Tag({ label, icon, hatch }: { label: string; icon?: IconName; hatch?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surfaceElevated,
        overflow: 'hidden',
      }}
    >
      {hatch ? (
        <View aria-hidden style={{ width: 14, height: 14, borderRadius: 3, overflow: 'hidden' }}>
          <Hatch width={14} height={14} color={colors.textSecondary} spacing={4} />
        </View>
      ) : icon ? (
        <View aria-hidden>
          <Ionicons name={icon} size={14} color={colors.textPrimary} />
        </View>
      ) : null}
      <Text style={{ fontFamily: fonts.bodySemibold, fontSize: type.small + 1, color: colors.textPrimary }}>
        {label}
      </Text>
    </View>
  );
}

// Fila tocable de una lista (rutina, día, ejercicio).
export function RowLink({ onPress, children, label }: { onPress: () => void; children: ReactNode; label?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      role="link"
      aria-label={label}
      onPress={onPress}
      style={(state) => {
        const { hovered, pressed } = state as { hovered?: boolean; pressed: boolean };
        return [
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: space[3],
            minHeight: 56,
            paddingVertical: space[2],
            paddingHorizontal: space[3],
            marginHorizontal: -space[3],
            borderRadius: radius.button,
            backgroundColor: hovered || pressed ? colors.surfaceElevated : 'transparent',
            cursor: 'pointer',
          },
        ] as ViewStyle[];
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>{children}</View>
      <View aria-hidden>
        <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
      </View>
    </Pressable>
  );
}
