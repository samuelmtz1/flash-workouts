import { View } from 'react-native';

import { ProgressBar } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';
import { Card, Stack } from '@/components/ui/Layout';
import { Caption, Label, Metric } from '@/components/ui/Typography';
import { formatClock } from '@/lib/format';
import { space } from '@/theme/tokens';

// Descanso entre series. ±15 s cambia este descanso y queda recordado para
// el ejercicio; Saltar lo termina.
export function RestPanel({
  remaining,
  total,
  next,
  onAdjust,
  onSkip,
}: {
  remaining: number;
  total: number;
  next: string;
  onAdjust: (delta: number) => void;
  onSkip: () => void;
}) {
  return (
    <Card style={{ gap: space[4], padding: space[6] }}>
      <Stack gap={1}>
        <Label>Descanso</Label>
        <Metric size="large" role="timer" aria-live="off">
          {formatClock(remaining)}
        </Metric>
        <Caption>Sigue: {next}</Caption>
      </Stack>
      <ProgressBar value={total ? 1 - remaining / total : 1} label="Descanso transcurrido" />
      <View style={{ flexDirection: 'row', gap: space[3] }}>
        <Button label="-15 s" variant="secondary" onPress={() => onAdjust(-15)} style={{ flex: 1 }} />
        <Button label="+15 s" variant="secondary" onPress={() => onAdjust(15)} style={{ flex: 1 }} />
      </View>
      <Button label="Saltar descanso" variant="outline" icon="play-skip-forward" onPress={onSkip} />
      <Caption>El cambio se recuerda para este ejercicio: descanso de {formatClock(total)}.</Caption>
    </Card>
  );
}
