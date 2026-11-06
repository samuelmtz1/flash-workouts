import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';

import { Notice } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';
import { Field, Segmented } from '@/components/ui/Field';
import { Stack } from '@/components/ui/Layout';
import { Sheet } from '@/components/ui/Sheet';
import { Caption, Label } from '@/components/ui/Typography';
import type { CheckIn, Pain } from '@/lib/routine/model';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space, type } from '@/theme/tokens';

type Scale = NonNullable<CheckIn['sleep']>;
const SCALE: { value: string; label: string }[] = ['1', '2', '3', '4', '5'].map((v) => ({ value: v, label: v }));

// Semáforo de dolor: cada nivel tiene forma, color y texto propios, así no
// depende solo del color (círculo, triángulo, cuadrado).
const PAIN: {
  value: Pain;
  icon: 'ellipse' | 'triangle' | 'square';
  label: string;
  detail: string;
}[] = [
  { value: 'green', icon: 'ellipse', label: 'Sin dolor o leve', detail: '0 a 3 de 10' },
  { value: 'yellow', icon: 'triangle', label: 'Molestia', detail: '4 a 5 de 10, o rigidez de más de un día' },
  { value: 'red', icon: 'square', label: 'Dolor fuerte', detail: 'Más de 5 de 10, hinchazón o inestabilidad' },
];

export function CheckInSheet({
  visible,
  onClose,
  onStart,
}: {
  visible: boolean;
  onClose: () => void;
  onStart: (checkIn: CheckIn | undefined) => void;
}) {
  const { colors } = useTheme();
  const [pain, setPain] = useState<Pain>();
  const [sleep, setSleep] = useState<Scale>();
  const [mood, setMood] = useState<Scale>();
  const [note, setNote] = useState('');

  const toneColor = (value: Pain) =>
    value === 'green' ? colors.successText : value === 'yellow' ? colors.warningText : colors.errorText;

  const submit = () => {
    const checkIn: CheckIn = {};
    if (pain) checkIn.pain = pain;
    if (sleep) checkIn.sleep = sleep;
    if (mood) checkIn.mood = mood;
    if (note.trim()) checkIn.note = note.trim();
    onStart(Object.keys(checkIn).length ? checkIn : undefined);
  };

  return (
    <Sheet visible={visible} title="Antes de empezar" onClose={onClose}>
      <Caption>Todo es opcional. Te ayuda a ver después cómo llegaste a cada sesión.</Caption>

      <Stack gap={2}>
        <Label tone="primary" nativeID="pain-label">
          Dolor
        </Label>
        <View role="radiogroup" aria-labelledby="pain-label" style={{ gap: space[2] }}>
          {PAIN.map((option) => {
            const selected = pain === option.value;
            const color = toneColor(option.value);
            return (
              <Pressable
                key={option.value}
                role="radio"
                aria-checked={selected}
                onPress={() => setPain(selected ? undefined : option.value)}
                style={(state) => {
                  const { hovered } = state as { hovered?: boolean };
                  return [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space[3],
                      minHeight: 52,
                      paddingHorizontal: space[4],
                      paddingVertical: space[2],
                      borderRadius: radius.button,
                      borderWidth: selected ? 2 : 1,
                      borderColor: selected ? color : colors.border,
                      backgroundColor: hovered ? colors.surfaceElevated : colors.surface,
                      cursor: 'pointer',
                    },
                  ] as ViewStyle[];
                }}
              >
                <View aria-hidden>
                  <Ionicons name={selected ? option.icon : `${option.icon}-outline`} size={20} color={color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: selected ? fonts.bodyBold : fonts.bodySemibold,
                      fontSize: type.body,
                      color: colors.textPrimary,
                    }}
                  >
                    {option.label}
                  </Text>
                  <Caption>{option.detail}</Caption>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Stack>

      {pain === 'yellow' ? (
        <Notice tone="warning">Reduce el rango, baja series o cambia a una variante que no moleste.</Notice>
      ) : null}
      {pain === 'red' ? (
        <Notice tone="error" title="Mejor no entrenes la zona hoy">
          Con dolor de más de 5 de 10, hinchazón, inestabilidad, bloqueo o dolor nocturno, detente y consulta a un
          médico del deporte o a un fisioterapeuta.
        </Notice>
      ) : null}

      <Segmented<string>
        label="Sueño anoche (1 muy mal, 5 muy bien)"
        options={SCALE}
        value={sleep ? String(sleep) : undefined}
        onChange={(v) => setSleep(Number(v) as Scale)}
      />
      <Segmented<string>
        label="Ánimo (1 muy bajo, 5 muy alto)"
        options={SCALE}
        value={mood ? String(mood) : undefined}
        onChange={(v) => setMood(Number(v) as Scale)}
      />
      <Field label="Nota" value={note} onChangeText={setNote} placeholder="Opcional" maxLength={280} />

      <Stack gap={2}>
        <Button label="Empezar" icon="play" onPress={submit} />
        <Button label="Omitir y empezar" variant="ghost" onPress={() => onStart(undefined)} />
      </Stack>
    </Sheet>
  );
}
