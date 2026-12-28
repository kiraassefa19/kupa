import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { DrawWheel } from '../../../components/Wheels';
import { Button, ErrorNote, Loading, Screen, Txt } from '../../../components/ui';
import { api, type DrawResult, type Group, loadGroup } from '../../../lib/api';
import { birr } from '../../../lib/format';
import { useAction, useLoad } from '../../../lib/useLoad';
import { colors } from '../../../theme';

export default function DrawScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Kept from before the draw, so reloading does not change the wheel while it spins.
  const [frozen, setFrozen] = useState<Group>();
  const [result, setResult] = useState<DrawResult>();
  const [stopped, setStopped] = useState(false);
  const { data: latest, error, loading, reload } = useLoad(() => loadGroup(id));
  const action = useAction();
  const data = frozen ?? latest;

  if (!data) {
    return <Screen back title="እጣ"><ErrorNote message={error} onRetry={reload} />{loading ? <Loading /> : null}</Screen>;
  }
  const { equb, members, currentRound, payments } = data;
  const waiting = members.filter((m) => m.status === 'APPROVED' && m.receivedRound === null);
  const confirmed = payments.filter((p) => p.status === 'CONFIRMED').length;
  const ready = equb.status === 'ACTIVE' && confirmed === equb.size;
  const winner = result ? waiting.findIndex((m) => m.userId === result.winnerId) : null;

  const draw = () => action.run(async () => {
    setFrozen(data);
    try {
      setResult(await api<DrawResult>('POST', `/rounds/${currentRound!.id}/draw`));
    } catch (e) {
      setFrozen(undefined);
      await reload();
      throw e;
    }
  });

  return (
    <Screen
      dark back title={`እጣ · Round ${currentRound?.number ?? ''}`} subtitle={equb.name}
      footer={stopped ? <Button label="Done" onPress={() => router.back()} /> : equb.collector && !result ? (
        <Button label="Start the draw" busy={action.busy} disabled={!ready} onPress={draw} />
      ) : null}
    >
      <ErrorNote dark message={action.error || error} />
      {waiting.length ? <DrawWheel names={waiting.map((m) => m.name)} winner={winner} onStopped={() => setStopped(true)} /> : null}
      <Txt color={colors.onGreen} center accessibilityLiveRegion="polite">
        {stopped ? `Round ${result!.round} goes to` : result ? 'Drawing…' : `${waiting.length} members are still waiting`}
      </Txt>
      <Txt size={34} weight="heavy" color={colors.gold} center>
        {stopped ? waiting[winner!]?.name : `${birr(equb.amountSantim * equb.size)} ETB`}
      </Txt>
      {!result ? (
        <Txt size={12} color={colors.onGreen} center>
          {!ready ? `The draw opens when all payments are confirmed (${confirmed} of ${equb.size}).`
            : equb.collector ? 'The server picks the winner and saves it for everyone to see.' : 'Ready. Your collector starts the draw.'}
        </Txt>
      ) : null}
    </Screen>
  );
}
