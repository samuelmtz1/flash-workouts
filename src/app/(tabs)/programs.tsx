import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Notice, RowLink, Tag } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card, Screen, Stack } from '@/components/ui/Layout';
import { Body, Caption, Heading } from '@/components/ui/Typography';
import { requestPersistentStorage } from '@/lib/platform/persistentStorage';
import { buildRoutine, newId } from '@/lib/routine/build';
import { DEMO_ROUTINE } from '@/lib/routine/flashFormat';
import { parseRoutine } from '@/lib/routine/parse';
import { scheduleSummary } from '@/lib/routine/summary';
import { useTraining } from '@/stores/training';
import { space } from '@/theme/tokens';

export default function Programs() {
  const router = useRouter();
  const status = useTraining((s) => s.status);
  const routines = useTraining((s) => s.routines);
  const activeId = useTraining((s) => s.activeRoutineId ?? s.routines[0]?.id);
  const saveRoutine = useTraining((s) => s.saveRoutine);
  const today = new Date();

  const addDemo = async () => {
    const id = newId();
    const routine = buildRoutine(parseRoutine(DEMO_ROUTINE), { id, name: '', source: DEMO_ROUTINE, now: new Date() });
    await saveRoutine(routine);
    void requestPersistentStorage();
    router.push({ pathname: '/routine/[id]', params: { id } });
  };

  if (status === 'error') {
    return (
      <Screen>
        <Heading level="page">Programas</Heading>
        <Notice tone="error" title="No se pudieron leer tus rutinas">
          El navegador no dejó abrir el almacenamiento local. Si estás en modo privado, abre la app en una ventana
          normal.
        </Notice>
      </Screen>
    );
  }

  if (status !== 'ready') {
    return (
      <Screen>
        <Heading level="page">Programas</Heading>
        <Caption>Cargando tus rutinas…</Caption>
      </Screen>
    );
  }

  return (
    <Screen>
      <Heading level="page">Programas</Heading>

      {routines.length === 0 ? (
        <EmptyState
          title="Carga tu rutina"
          body="Pega el texto de la rutina que te dio tu coach, revisa lo que la app entendió y verás qué toca cada día. Si solo quieres probar, usa la rutina de ejemplo."
          action={
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
              <Button label="Pegar mi rutina" icon="clipboard-outline" onPress={() => router.push('/import')} />
              <Button label="Probar con la de ejemplo" variant="secondary" onPress={addDemo} />
            </View>
          }
        />
      ) : (
        <>
          <Stack gap={3}>
            {routines.map((routine) => {
              const active = routine.id === activeId;
              return (
                <Card key={routine.id} style={{ paddingVertical: space[2] }}>
                  <RowLink
                    label={`${routine.name}${active ? ', rutina activa' : ''}`}
                    onPress={() => router.push({ pathname: '/routine/[id]', params: { id: routine.id } })}
                  >
                    {active ? <Tag label="Rutina activa" icon="checkmark-circle-outline" /> : null}
                    <Heading level="card" style={{ marginTop: active ? space[2] : 0 }}>
                      {routine.name}
                    </Heading>
                    {routine.author ? <Caption>{routine.author}</Caption> : null}
                    <Body tone="secondary">{scheduleSummary(routine, today)}</Body>
                  </RowLink>
                </Card>
              );
            })}
          </Stack>
          <Button
            label="Cargar otra rutina"
            variant="outline"
            icon="add"
            onPress={() => router.push('/import')}
            style={{ alignSelf: 'flex-start' }}
          />
        </>
      )}
    </Screen>
  );
}
