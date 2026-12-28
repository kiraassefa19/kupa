import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Share, View } from 'react-native';

import { Avatar, Button, Card, Choices, ErrorNote, Loading, Row, Screen, Txt } from '../../../components/ui';
import { api, livePayment, loadGroup, type Member, type Payment } from '../../../lib/api';
import { birr, ethiopianDate, isoDate, methodName } from '../../../lib/format';
import { useAction, useLoad } from '../../../lib/useLoad';
import { colors } from '../../../theme';

const Pair = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', gap: 10 }}>{children}</View>;

export default function Manage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload } = useLoad(() => loadGroup(id));
  const action = useAction();
  const [code, setCode] = useState('');
  const [startIn, setStartIn] = useState(7);

  if (!data) {
    return <Screen back title="Collector"><ErrorNote message={error} onRetry={reload} />{loading ? <Loading /> : null}</Screen>;
  }
  const { equb, members, currentRound, payments } = data;
  const act = (path: string, body?: unknown, method = 'POST') => action.run(async () => {
    await api(method, path, body);
    await reload();
  });
  const approved = members.filter((m) => m.status === 'APPROVED');
  const confirmed = payments.filter((p) => p.status === 'CONFIRMED');

  const invite = () => action.run(async () => {
    setCode((await api<{ code: string }>('POST', `/equbs/${id}/invites`)).code);
  });

  const request = (m: Member) => (
    <Card key={m.userId}>
      <Row left={<Avatar name={m.name} tone={colors.sand} />} title={m.name} subtitle={m.phone ?? ''} />
      <Pair>
        <Button style={{ flex: 1 }} kind="outline" label="Decline" disabled={action.busy} onPress={() => act(`/equbs/${id}/members/${m.userId}`, undefined, 'DELETE')} />
        <Button style={{ flex: 1 }} kind="green" label="Approve" disabled={action.busy} onPress={() => act(`/equbs/${id}/members/${m.userId}/approve`)} />
      </Pair>
    </Card>
  );

  const payment = (m: Member) => {
    const p: Payment | undefined = livePayment(payments, m.userId);
    return (
      <Card key={m.userId}>
        <Row
          left={<Avatar name={m.name} />} title={m.name}
          subtitle={p ? `${methodName[p.method]}${p.reference ? ` · ${p.reference}` : ''}` : 'No payment recorded'}
          right={<Txt size={12} weight="heavy">{p?.status === 'CONFIRMED' ? 'Paid' : p ? 'To check' : 'Due'}</Txt>}
        />
        {p?.status === 'SUBMITTED' ? (
          <Pair>
            <Button style={{ flex: 1 }} kind="outline" label="Not received" disabled={action.busy} onPress={() => act(`/payments/${p.id}/reject`, { reason: 'Not received' })} />
            <Button style={{ flex: 1 }} kind="green" label="Confirm" disabled={action.busy} onPress={() => act(`/payments/${p.id}/confirm`)} />
          </Pair>
        ) : null}
        {p?.status === 'CONFIRMED' ? (
          <Button kind="plain" label="Undo confirmation" disabled={action.busy} onPress={() => act(`/payments/${p.id}/reverse`, { reason: 'Confirmed by mistake' })} />
        ) : null}
        {!p ? (
          <Button kind="outline" label="Received in cash" disabled={action.busy} onPress={() => act(`/rounds/${currentRound!.id}/payments`, { userId: m.userId, method: 'CASH' })} />
        ) : null}
      </Card>
    );
  };

  return (
    <Screen back title={equb.status === 'FORMING' ? 'Invite and start' : 'Approve payments'} subtitle={equb.name} refreshing={loading} onRefresh={reload}>
      <ErrorNote message={action.error || error} />
      {equb.status === 'FORMING' ? (
        <>
          <Card>
            <Txt size={16} weight="heavy">{approved.length} of {equb.size} members</Txt>
            {code ? <Txt size={28} weight="heavy" center selectable accessibilityLabel={`Invite code ${code.split('').join(' ')}`}>{code}</Txt> : null}
            {code ? <Button kind="outline" icon="share-outline" label="Share code" onPress={() => action.run(() => Share.share({ message: `Join my equb "${equb.name}" on Kupa with code ${code}` }))} /> : null}
            <Button label={code ? 'New code for another person' : 'Create invite code'} busy={action.busy} onPress={invite} />
            <Txt size={12} color={colors.mute}>Each code works once, for 7 days.</Txt>
          </Card>
          {members.filter((m) => m.status === 'PENDING').map(request)}
          <Card>
            <Txt size={15} weight="heavy">First payment due</Txt>
            <Choices value={startIn} onChange={setStartIn} options={[{ value: 0, label: 'Today' }, { value: 7, label: 'In 7 days' }, { value: 30, label: 'In 30 days' }]} />
            <Txt size={12} color={colors.mute}>{ethiopianDate(isoDate(startIn))}. Terms cannot change after you start.</Txt>
            <Button kind="green" label="Start the equb" disabled={approved.length !== equb.size || action.busy} onPress={() => act(`/equbs/${id}/start`, { firstDueDate: isoDate(startIn) })} />
          </Card>
        </>
      ) : null}
      {equb.status === 'ACTIVE' ? (
        <>
          <Card style={{ backgroundColor: colors.mint }}>
            <Txt size={24} weight="heavy">{birr(confirmed.reduce((sum, p) => sum + p.amountSantim, 0))} ETB</Txt>
            <Txt size={12}>{confirmed.length} of {equb.size} confirmed this round</Txt>
          </Card>
          {approved.map(payment)}
        </>
      ) : null}
    </Screen>
  );
}
