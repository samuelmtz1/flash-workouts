import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import { useIsDesktop } from '@/components/ui/Layout';
import { Heading } from '@/components/ui/Typography';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, space } from '@/theme/tokens';

// Hoja modal: abajo en el teléfono, centrada en escritorio. Se cierra con
// Escape (onRequestClose en web), con el botón o tocando el fondo.
export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const desktop = useIsDesktop();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: desktop ? 'center' : 'flex-end', alignItems: 'center' }}>
        <Pressable
          aria-label="Cerrar"
          onPress={onClose}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000000A6' }}
        />
        <View
          role="dialog"
          aria-modal
          aria-label={title}
          style={{
            width: '100%',
            maxWidth: 560,
            maxHeight: '88%',
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.modal,
            borderBottomLeftRadius: desktop ? radius.modal : 0,
            borderBottomRightRadius: desktop ? radius.modal : 0,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingLeft: space[6],
              paddingRight: space[3],
              paddingTop: space[3],
            }}
          >
            <Heading level="section" style={{ flex: 1 }}>
              {title}
            </Heading>
            <Pressable
              role="button"
              aria-label="Cerrar"
              onPress={onClose}
              style={{
                width: layout.tapTarget,
                height: layout.tapTarget,
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <View aria-hidden>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </View>
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={{
              padding: space[6],
              paddingTop: space[3],
              gap: space[4],
              paddingBottom: 'max(24px, env(safe-area-inset-bottom))' as unknown as number,
            }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
