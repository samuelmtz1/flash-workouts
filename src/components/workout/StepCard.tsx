import { useState } from 'react';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Card, Stack } from '@/components/ui/Layout';
import { Caption, Label, Metric } from '@/components/ui/Typography';
import { useCountdown, vibrate } from '@/components/workout/timer';
import { formatClock } from '@/lib/format';
import type { Step } from '@/lib/routine/steps';
import { fromKg, parseDecimal, toKg } from '@/lib/units';
import type { Units } from '@/stores/preferences';
import { space } from '@/theme/tokens';

export type SetValues = { reps?: number; seconds?: number; weightKg?: number };

type Props = {
  step: Step;
  units: Units;
  initialWeightKg?: number;
  lastTime: string; // "La vez pasada: 40 kg x 8"
  done: boolean; // la serie ya está registrada (se eligió desde la lista)
  onDone: (values: SetValues) => void;
};

function weightText(kg: number | undefined, units: Units) {
  if (kg === undefined) return '';
  const value = Math.round(fromKg(kg, units) * 10) / 10;
  return String(value);
}

// La serie actual: un toque en "Serie hecha" registra una serie. En
// ejercicios por tiempo hay cuenta regresiva y al terminar se registra sola
// (salvo si es por lado: entonces toca hacer el otro lado).
export function StepCard({ step, units, initialWeightKg, lastTime, done, onDone }: Props) {
  const [reps, setReps] = useState(step.kind === 'reps' ? (step.value ?? 0) : 0);
  const [weight, setWeight] = useState(() => weightText(initialWeightKg, units));
  const [weightError, setWeightError] = useState<string>();
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [sidesDone, setSidesDone] = useState(0);

  const values = (): SetValues | null => {
    const parsed = parseDecimal(weight);
    if (weight.trim() !== '' && (parsed === null || parsed < 0 || parsed > 1000)) {
      setWeightError('Escribe un número o déjalo vacío.');
      return null;
    }
    setWeightError(undefined);
    const out: SetValues = {};
    if (step.kind === 'reps') out.reps = reps;
    else if (step.value !== undefined) out.seconds = step.value;
    if (parsed !== null) out.weightKg = Math.round(toKg(parsed, units) * 100) / 100;
    return out;
  };

  const complete = () => {
    const v = values();
    if (v) onDone(v);
  };

  const countdown = useCountdown(endsAt, () => {
    setEndsAt(null);
    vibrate([200, 100, 200]);
    if (step.perSide && sidesDone === 0) setSidesDone(1);
    else complete();
  });
  const remaining = Math.min(step.value ?? 0, countdown ?? step.value ?? 0);

  const startCountdown = () => setEndsAt(Date.now() + (step.value ?? 0) * 1000);

  const timed = step.kind === 'time' && step.value !== undefined;

  return (
    <Card style={{ gap: space[4], padding: space[6] }}>
      <Stack gap={1}>
        <Label>
          Serie {step.setIndex + 1} de {step.setsTotal}
          {done ? ' · registrada' : ''}
        </Label>
        {timed ? (
          <Metric size="large" aria-live="polite">
            {formatClock(remaining)}
          </Metric>
        ) : (
          <Metric size="large">{step.targetText || 'Libre'}</Metric>
        )}
        {step.perSide ? (
          <Caption tone="primary">Por lado{timed && sidesDone === 1 ? '. Ahora el otro lado.' : ''}</Caption>
        ) : null}
        {step.note ? <Caption>{step.note}</Caption> : null}
        <Caption>{lastTime}</Caption>
      </Stack>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[4], alignItems: 'flex-end' }}>
        {step.kind === 'reps' ? (
          <Stack gap={2}>
            <Label tone="primary" nativeID={`reps-${step.key}`}>
              Repeticiones
            </Label>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <IconButton
                icon="remove"
                label="Una repetición menos"
                onPress={() => setReps((r) => Math.max(0, r - 1))}
              />
              <Metric aria-labelledby={`reps-${step.key}`} style={{ minWidth: 44, textAlign: 'center' }}>
                {reps}
              </Metric>
              <IconButton icon="add" label="Una repetición más" onPress={() => setReps((r) => Math.min(999, r + 1))} />
            </View>
          </Stack>
        ) : null}
        <View style={{ flex: 1, minWidth: 150 }}>
          <Field
            label="Peso (opcional)"
            value={weight}
            onChangeText={setWeight}
            inputMode="decimal"
            suffix={units}
            error={weightError}
            onSubmitEditing={complete}
          />
        </View>
      </View>

      {timed ? (
        <Stack gap={2}>
          {endsAt === null ? (
            <Button
              label={
                sidesDone === 1
                  ? `Iniciar otro lado ${formatClock(step.value!)}`
                  : `Iniciar ${formatClock(step.value!)}`
              }
              icon="timer-outline"
              onPress={startCountdown}
            />
          ) : (
            <Button label="Detener" variant="secondary" icon="stop" onPress={() => setEndsAt(null)} />
          )}
          <Button label="Serie hecha" variant="outline" icon="checkmark" onPress={complete} />
        </Stack>
      ) : (
        <Button label="Serie hecha" icon="checkmark" onPress={complete} style={{ minHeight: 64 }} />
      )}
    </Card>
  );
}
