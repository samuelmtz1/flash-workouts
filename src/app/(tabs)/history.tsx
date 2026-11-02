import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Layout';
import { Heading } from '@/components/ui/Typography';

export default function History() {
  return (
    <Screen>
      <Heading level="page">Historial</Heading>
      <EmptyState
        title="Tu mes, día por día"
        body="Cada día que entrenes se marcará en el calendario y podrás agregar una foto. Aquí también verás tu peso, tus medidas y tus récords, todo opcional."
      />
    </Screen>
  );
}
