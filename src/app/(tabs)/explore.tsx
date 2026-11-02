import { useState } from 'react';
import { View } from 'react-native';

import { MuscleMap } from '@/components/muscle/MuscleMap';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Segmented } from '@/components/ui/Field';
import { Card, Screen, Stack } from '@/components/ui/Layout';
import { Caption, Heading } from '@/components/ui/Typography';
import { muscleLabels, musclesOn, type MapSide, type MuscleId } from '@/lib/muscles';
import { space } from '@/theme/tokens';

export default function Explore() {
  const [side, setSide] = useState<MapSide>('front');
  const [selected, setSelected] = useState<MuscleId | null>(null);
  const toggle = (id: MuscleId) => setSelected((current) => (current === id ? null : id));

  return (
    <Screen>
      <Heading level="page">Explorar</Heading>
      <Card style={{ gap: space[4] }}>
        <Segmented<MapSide>
          label="Vista"
          options={[
            { value: 'front', label: 'Frente' },
            { value: 'back', label: 'Espalda' },
          ]}
          value={side}
          onChange={setSide}
        />
        <MuscleMap side={side} primary={selected ? [selected] : []} onSelect={toggle} />
        <Stack gap={2}>
          <Caption>Toca un músculo en el mapa o en la lista para filtrar.</Caption>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            {musclesOn(side).map((id) => (
              <Chip key={id} label={muscleLabels[id]} selected={selected === id} onPress={() => toggle(id)} />
            ))}
          </View>
        </Stack>
      </Card>
      <EmptyState
        title="La biblioteca está en camino"
        body="Aquí aparecerán los ejercicios del músculo que elijas, con su ficha: qué trabaja, cómo hacerlo y los errores comunes."
      />
    </Screen>
  );
}
