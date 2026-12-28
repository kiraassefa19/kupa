import { Avatar, Card, ErrorNote, Loading, Row, Screen, Txt } from '../../components/ui';
import { api, type DrawResult, type Equb, loadGroup } from '../../lib/api';
import { birr, ethiopianDate, methodName } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';
import { colors } from '../../theme';

type Item = { key: string; at: string; icon: string; title: string; subtitle: string; tone: string };

const verb = { SUBMITTED: 'recorded a payment', CONFIRMED: 'payment confirmed', REJECTED: 'payment not received', REVERSED: 'confirmation undone' };

/** Draws of every group, plus this round's payments. */
async function load() {
  const equbs = (await api<Equb[]>('GET', '/equbs')).filter((e) => e.myStatus === 'APPROVED');
  const lists = await Promise.all(equbs.map(async (e) => {
    const [group, draws] = await Promise.all([loadGroup(e.id), api<DrawResult[]>('GET', `/equbs/${e.id}/draws`)]);
    const name = (id: number) => group.members.find((m) => m.userId === id)?.name ?? 'Member';
    const items: Item[] = draws.map((d) => ({
      key: `d${e.id}-${d.round}`, at: d.at, icon: 'እጣ', tone: colors.gold,
      title: `${name(d.winnerId)} won round ${d.round}`, subtitle: `${birr(e.amountSantim * e.size)} ETB · ${e.name}`,
    }));
    for (const payment of group.payments) {
      payment.events.forEach((event, i) => items.push({
        key: `p${payment.id}-${i}`, at: event.at, icon: event.action === 'CONFIRMED' ? '✓' : '!',
        tone: event.action === 'CONFIRMED' ? colors.mint : colors.sand,
        title: `${name(payment.userId)}: ${verb[event.action]}`,
        subtitle: `${methodName[payment.method]} · ${e.name}${event.note ? ` · ${event.note}` : ''}`,
      }));
    }
    return items;
  }));
  return lists.flat().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 50);
}

export default function Activity() {
  const { data, error, loading, reload } = useLoad(load);
  return (
    <Screen title="Activity" subtitle="Draws and this round's payments" safeBottom={false} refreshing={loading && !!data} onRefresh={reload}>
      <ErrorNote message={error} onRetry={reload} />
      {!data && loading ? <Loading /> : null}
      {data?.length === 0 ? <Txt center color={colors.mute}>Nothing has happened yet.</Txt> : null}
      {data?.map((item) => (
        <Card key={item.key}>
          <Row left={<Avatar name={item.icon} tone={item.tone} />} title={item.title} subtitle={`${ethiopianDate(item.at)} · ${item.subtitle}`} />
        </Card>
      ))}
    </Screen>
  );
}
