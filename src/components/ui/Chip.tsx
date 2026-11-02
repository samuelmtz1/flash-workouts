import { Pressable, Text } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, layout, type } from '@/theme/tokens';

// Botón de filtro que se activa y desactiva (músculo, categoría). El estado
// se marca con borde y negrita además del color.
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      aria-pressed={selected}
      onPress={onPress}
      style={(state) => {
        const { hovered } = state as { hovered?: boolean };
        return [
          {
            minHeight: layout.tapTarget,
            paddingHorizontal: 14,
            borderRadius: 999,
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: selected ? colors.accent : colors.border,
            backgroundColor: selected ? colors.accentSoft : hovered ? colors.surfaceElevated : colors.surface,
            cursor: 'pointer',
          },
        ] as object[];
      }}
    >
      <Text
        style={{
          fontFamily: selected ? fonts.bodyBold : fonts.bodyMedium,
          fontSize: type.caption,
          color: selected ? colors.textPrimary : colors.textSecondary,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
