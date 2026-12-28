import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Choices, ErrorNote, Field, Hero, Loading, Screen, Txt } from '../../../components/ui';
import { api, livePayment, loadGroup, type Method, type Payment } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { birr, methodName } from '../../../lib/format';
import { useAction, useLoad } from '../../../lib/useLoad';
import { colors } from '../../../theme';

export default function Pay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const [method, setMethod] = useState<Method>('TELEBIRR');
  const [reference, setReference] = useState('');
  const { data, error, loading, reload } = useLoad(() => loadGroup(id));
  const action = useAction();

  const existing = data ? livePayment(data.payments, userId) : undefined;
  const submit = () => action.run(async () => {
    await api<Payment>('POST', `/rounds/${data!.currentRound!.id}/payments`, { method, reference: reference.trim() || null });
    await reload();
  });

  return (
    <Screen back title="Record your payment" subtitle={data ? `${data.equb.name} · round ${data.currentRound?.number ?? '-'}` : undefined}>
      <ErrorNote message={error} onRetry={reload} />
      {!data && loading ? <Loading /> : null}
      {data && existing ? (
        <>
          <Card style={{ alignItems: 'center', paddingVertical: 32 }}>
            <Ionicons name={existing.status === 'CONFIRMED' ? 'checkmark-circle' : 'time'} size={72} color={existing.status === 'CONFIRMED' ? colors.green : colors.gold} />
            <Txt size={22} weight="heavy">{existing.status === 'CONFIRMED' ? 'Payment confirmed' : 'Sent to the collector'}</Txt>
            <Txt center color={colors.mute}>
              {existing.status === 'CONFIRMED' ? `${birr(existing.amountSantim)} ETB is recorded.` : 'It counts as paid once the collector confirms it.'}
            </Txt>
          </Card>
          <Button kind="green" label="Done" onPress={() => router.back()} />
        </>
      ) : null}
      {data && !existing && data.currentRound?.status === 'OPEN' ? (
        <>
          <Hero style={{ alignItems: 'center' }}>
            <Txt size={38} weight="heavy" color="#FFFFFF">{birr(data.equb.amountSantim)} ETB</Txt>
            <Txt size={13} color={colors.onGreen} center>Pay your collector first, then record it here. Kupa does not move money.</Txt>
          </Hero>
          <Txt size={15} weight="heavy">How did you pay?</Txt>
          <Choices value={method} onChange={setMethod} options={(Object.keys(methodName) as Method[]).map((m) => ({ value: m, label: methodName[m] }))} />
          <Field label="Transaction number (optional)" value={reference} onChangeText={setReference} maxLength={100} autoCapitalize="characters" autoCorrect={false} />
          <ErrorNote message={action.error} />
          <Button label={data.equb.collector ? 'Record payment' : 'Send to collector'} busy={action.busy} onPress={submit} />
        </>
      ) : null}
    </Screen>
  );
}
