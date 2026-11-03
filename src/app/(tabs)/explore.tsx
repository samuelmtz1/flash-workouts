import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { MuscleMap } from '@/components/muscle/MuscleMap';
import { RowLink } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Field, Segmented } from '@/components/ui/Field';
import { Card, Screen, Stack, useIsDesktop } from '@/components/ui/Layout';
import { Body, Caption, Heading } from '@/components/ui/Typography';
import { plural } from '@/lib/format';
import { searchLibrary } from '@/lib/library/match';
import { muscleLabels, musclesOn, type MapSide, type MuscleId } from '@/lib/muscles';
import { fonts, space } from '@/theme/tokens';

export default function Explore() {
  const router = useRouter();
  const desktop = useIsDesktop();
  const [side, setSide] = useState<MapSide>('front');
  const [selected, setSelected] = useState<MuscleId | null>(null);
  const [query, setQuery] = useState('');
  const toggle = (id: MuscleId) => setSelected((current) => (current === id ? null : id));
  const results = searchLibrary(query, selected);

  const filters = (
    <Card style={{ gap: space[4], flex: desktop ? 1 : undefined }}>
      <Segmented<MapSide>
        label="Vista"
        options={[
          { value: 'front', label: 'Frente' },
          { value: 'back', label: 'Espalda' },
        ]}
        value={side}
        onChange={setSide}
      />
      <MuscleMap side={side} primary={selected ? [selected] : []} onSelect={toggle} height={desktop ? 390 : 320} />
      <Stack gap={2}>
        <Caption>Toca un músculo en el mapa o en la lista para filtrar.</Caption>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          {musclesOn(side).map((id) => (
            <Chip key={id} label={muscleLabels[id]} selected={selected === id} onPress={() => toggle(id)} />
          ))}
        </View>
      </Stack>
    </Card>
  );

  const list = (
    <Stack gap={3} style={{ flex: desktop ? 1 : undefined }}>
      <Field
        label="Buscar ejercicio"
        value={query}
        onChangeText={setQuery}
        placeholder="Nombre en español o inglés"
        autoCorrect={false}
        returnKeyType="search"
      />
      <Caption aria-live="polite">
        {selected ? `${muscleLabels[selected]}: ` : ''}
        {plural(results.length, 'ejercicio', 'ejercicios')}
      </Caption>
      {results.length === 0 ? (
        <Card elevated style={{ gap: space[3] }}>
          <Body>Ningún ejercicio coincide con la búsqueda.</Body>
          <Button
            label="Quitar filtros"
            variant="outline"
            size="compact"
            onPress={() => {
              setQuery('');
              setSelected(null);
            }}
            style={{ alignSelf: 'flex-start' }}
          />
        </Card>
      ) : (
        <Card style={{ paddingVertical: space[2], gap: 0 }}>
          {results.map((exercise) => (
            <RowLink
              key={exercise.id}
              label={`${exercise.name}. Ver ficha`}
              onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: exercise.id } })}
            >
              <Body style={{ fontFamily: fonts.bodySemibold }}>{exercise.name}</Body>
              <Caption>
                {exercise.primary.length
                  ? exercise.primary.map((m) => muscleLabels[m]).join(', ')
                  : (exercise.otherMuscles ?? []).join(', ')}
                {' · '}
                {exercise.equipment}
              </Caption>
            </RowLink>
          ))}
        </Card>
      )}
    </Stack>
  );

  return (
    <Screen contentStyle={{ maxWidth: desktop ? 1100 : 760 }}>
      <Heading level="page">Explorar</Heading>
      <View
        style={{
          flexDirection: desktop ? 'row' : 'column',
          gap: space[6],
          alignItems: desktop ? 'flex-start' : 'stretch',
        }}
      >
        {filters}
        {list}
      </View>
    </Screen>
  );
}
