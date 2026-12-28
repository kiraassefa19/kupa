import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { TurnWheel } from '../../../components/Wheels';
import { Avatar, Badge, Button, Card, Choices, ErrorNote, Loading, Progress, Row, Screen, Txt } from '../../../components/ui';
import { api, type DrawResult, livePayment, loadGroup } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { birr, ethiopianDate, periodName } from '../../../lib/format';
import { useLoad } from '../../../lib/useLoad';
import { colors } from '../../../theme';

export default function EqubScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const [tab, setTab] = useState('turns');
  const { data, error, loading, reload } = useLoad(async () => ({
    ...(await loadGroup(id)), draws: await api<DrawResult[]>('GET', `/equbs/${id}/draws`),
  }));

  if (!data) {
    return <Screen back title="Equb"><ErrorNote message={error} onRetry={reload} />{loading ? <Loading /> : null}</Screen>;
  }
  const { equb, members, currentRound, payments, draws } = data;
  const approved = members.filter((m) => m.status === 'APPROVED');
  const confirmed = payments.filter((p) => p.status === 'CONFIRMED').length;
  const active = equb.status === 'ACTIVE';
  const mine = livePayment(payments, userId);
  const name = (memberId: number) => approved.find((m) => m.userId === memberId)?.name ?? 'Member';
  const collector = equb.collector;

  return (
    <Screen
      back title={equb.name} subtitle={`${birr(equb.amountSantim)} ETB ${periodName[equb.period]}`}
      refreshing={loading} onRefresh={reload}
      footer={(
        <>
          {active && !mine ? <Button label={`I have paid ${birr(equb.amountSantim)} ETB`} onPress={() => router.push(`/equb/${id}/pay`)} /> : null}
          {collector && equb.status !== 'COMPLETED' ? <Button kind="green" label={active ? 'Approve payments' : 'Invite and start'} onPress={() => router.push(`/equb/${id}/manage`)} /> : null}
        </>
      )}
    >
      <ErrorNote message={error} onRetry={reload} />
      <Choices value={tab} onChange={setTab} options={[{ value: 'turns', label: 'Turns' }, { value: 'members', label: 'Members' }, { value: 'history', label: 'History' }]} />
      {tab === 'turns' ? (
        <>
          <Card>
            <TurnWheel members={approved} me={userId} centre={birr(equb.amountSantim * equb.size)} />
            <Txt size={12} color={colors.mute} center>Green: received · Gold: you · Grey: waiting</Txt>
          </Card>
          {active && currentRound ? (
            <Card>
              <Txt size={16} weight="heavy">Round {currentRound.number} · due {ethiopianDate(currentRound.dueDate)}</Txt>
              <Progress value={confirmed / equb.size} />
              <Txt size={12} color={colors.mute}>
                {confirmed} of {equb.size} payments confirmed{mine ? (mine.status === 'CONFIRMED' ? ' · yours is confirmed' : ' · yours is waiting for the collector') : ''}
              </Txt>
              <Button kind="outline" label="Lottery draw · እጣ" onPress={() => router.push(`/equb/${id}/draw`)} />
            </Card>
          ) : (
            <Txt center color={colors.mute}>{equb.status === 'COMPLETED' ? 'Everyone has had a turn.' : `${approved.length} of ${equb.size} members joined.`}</Txt>
          )}
        </>
      ) : null}
      {tab === 'members' ? (
        <Card>
          {approved.map((m) => {
            const payment = livePayment(payments, m.userId);
            return (
              <Row
                key={m.userId} left={<Avatar name={m.name} />} title={m.userId === userId ? `${m.name} (you)` : m.name}
                subtitle={m.receivedRound ? `Received in round ${m.receivedRound}` : 'Waiting for turn'}
                right={active ? <Badge label={payment?.status === 'CONFIRMED' ? 'Paid' : payment ? 'Checking' : 'Due'} tone={payment?.status === 'CONFIRMED' ? colors.mint : colors.sand} /> : undefined}
              />
            );
          })}
        </Card>
      ) : null}
      {tab === 'history' ? (
        draws.length === 0 ? <Txt center color={colors.mute}>No draws yet.</Txt> : (
          <Card>
            {[...draws].reverse().map((d) => (
              <Row
                key={d.round} left={<Avatar name={String(d.round)} />} title={name(d.winnerId)} subtitle={`Drawn ${ethiopianDate(d.at)}`}
                right={<Txt size={13} weight="heavy">{birr(equb.amountSantim * equb.size)}</Txt>}
              />
            ))}
          </Card>
        )
      ) : null}
    </Screen>
  );
}
