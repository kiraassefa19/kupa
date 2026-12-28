import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Choices, ErrorNote, Field, Hero, Screen, Txt } from '../../components/ui';
import { api, type Equb, type Period } from '../../lib/api';
import { birr } from '../../lib/format';
import { useAction } from '../../lib/useLoad';
import { colors } from '../../theme';

export default function NewEqub() {
  const [name, setName] = useState('');
  const [size, setSize] = useState('10');
  const [amount, setAmount] = useState('5000');
  const [period, setPeriod] = useState<Period>('MONTHLY');
  const { busy, error, run } = useAction();

  const members = Number(size);
  const etb = Number(amount);
  const valid = name.trim() && members >= 2 && members <= 100 && etb >= 1 && etb <= 10_000_000;
  const units = { DAILY: 'days', WEEKLY: 'weeks', MONTHLY: 'months' };

  return (
    <Screen back title="New equb" subtitle="Terms lock once the first round starts">
      <Field label="Equb name" value={name} onChangeText={setName} placeholder="e.g. Office Equb" maxLength={100} />
      <Choices
        value={period} onChange={setPeriod}
        options={[{ value: 'DAILY', label: 'Daily' }, { value: 'WEEKLY', label: 'Weekly' }, { value: 'MONTHLY', label: 'Monthly' }]}
      />
      <Field label="Members (2 to 100)" value={size} onChangeText={(t) => setSize(t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={3} />
      <Field label="Each member pays (ETB)" value={amount} onChangeText={(t) => setAmount(t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={8} />
      <Hero>
        <Txt size={12} color={colors.onGreen}>Each turn receives</Txt>
        <Txt size={30} weight="heavy" color={colors.gold}>{birr(members * etb * 100)} ETB</Txt>
        <Txt size={12} color={colors.onGreen}>{members} turns over {members} {units[period]}. You are the collector.</Txt>
      </Hero>
      <ErrorNote message={error} />
      <Button
        label="Create equb" busy={busy} disabled={!valid}
        onPress={() => run(async () => {
          const equb = await api<Equb>('POST', '/equbs', { name, size: members, period, amountSantim: etb * 100 });
          router.replace(`/equb/${equb.id}`);
        })}
      />
    </Screen>
  );
}
