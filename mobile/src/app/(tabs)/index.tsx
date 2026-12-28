import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Avatar, Button, Card, ErrorNote, Hero, Loading, Progress, Row, Screen, Txt } from '../../components/ui';
import { api, type Equb, type Group, livePayment, loadGroup, type Me } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { birr, daysUntil, ethiopianDate, periodName } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';
import { colors } from '../../theme';

async function load() {
  const [me, equbs] = await Promise.all([api<Me>('GET', '/me'), api<Equb[]>('GET', '/equbs')]);
  const groups = await Promise.all(equbs.filter((e) => e.myStatus === 'APPROVED').map((e) => loadGroup(e.id)));
  return { me, groups, waiting: equbs.filter((e) => e.myStatus === 'PENDING') };
}

function note(g: Group, userId: number) {
  const mine = g.members.find((m) => m.userId === userId);
  if (g.equb.status === 'FORMING') return `${g.members.filter((m) => m.status === 'APPROVED').length} of ${g.equb.size} members joined`;
  if (g.equb.status === 'COMPLETED') return 'Completed';
  const turn = mine?.receivedRound ? `you received in round ${mine.receivedRound}` : 'you are waiting for your turn';
  return `Round ${g.currentRound?.number} of ${g.equb.size} · ${turn}`;
}

export default function Home() {
  const { userId } = useAuth();
  const { data, error, loading, reload } = useLoad(load);

  // The most urgent round that still needs my payment.
  const due = data?.groups
    .filter((g) => g.equb.status === 'ACTIVE' && g.currentRound && !livePayment(g.payments, userId))
    .sort((a, b) => a.currentRound!.dueDate.localeCompare(b.currentRound!.dueDate))[0];
  const days = due ? daysUntil(due.currentRound!.dueDate) : 0;

  return (
    <Screen title={data ? `ሰላም, ${data.me.name}` : 'Kupa'} subtitle="Your equbs" safeBottom={false} refreshing={loading && !!data} onRefresh={reload}>
      <ErrorNote message={error} onRetry={reload} />
      {!data && loading ? <Loading /> : null}
      {due ? (
        <Hero>
          <Txt size={12} color={colors.onGreen}>Next payment · {ethiopianDate(due.currentRound!.dueDate)}</Txt>
          <Txt size={34} weight="heavy" color="#FFFFFF">{birr(due.equb.amountSantim)} ETB</Txt>
          <Txt size={12} color={colors.onGreen}>
            {due.equb.name} · {days > 1 ? `${days} days left` : days === 1 ? '1 day left' : days === 0 ? 'due today' : 'overdue'}
          </Txt>
          <Button label="I have paid" onPress={() => router.push(`/equb/${due.equb.id}/pay`)} />
        </Hero>
      ) : null}
      {data?.groups.map((g) => (
        <Pressable key={g.equb.id} accessibilityRole="button" onPress={() => router.push(`/equb/${g.equb.id}`)}>
          <Card>
            <Row
              left={<Avatar name={g.equb.name} />} title={g.equb.name}
              subtitle={`${g.equb.size} members · ${periodName[g.equb.period]}`}
              right={<Txt weight="heavy" color={colors.green}>{birr(g.equb.amountSantim * g.equb.size)} ETB</Txt>}
            />
            <Progress value={g.members.filter((m) => m.receivedRound !== null).length / g.equb.size} />
            <Txt size={12} weight="bold">{note(g, userId)}</Txt>
          </Card>
        </Pressable>
      ))}
      {data?.waiting.map((e) => (
        <Card key={e.id}><Row left={<Avatar name={e.name} tone={colors.sand} />} title={e.name} subtitle="Waiting for the collector to approve you" /></Card>
      ))}
      {data && data.groups.length + data.waiting.length === 0 ? (
        <Card>
          <Txt size={16} weight="heavy" center>No equbs yet</Txt>
          <Txt center color={colors.mute}>Start one and invite your people, or join with a code.</Txt>
        </Card>
      ) : null}
      <Button kind="green" icon="add" label="Start a new equb" onPress={() => router.push('/equb/new')} />
      <Button kind="outline" label="Join with a code" onPress={() => router.push('/join')} />
    </Screen>
  );
}
