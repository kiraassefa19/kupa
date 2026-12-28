import { router } from 'expo-router';
import { useState } from 'react';

import { Button, ErrorNote, Field, Screen } from '../components/ui';
import { api } from '../lib/api';
import { useAction } from '../lib/useLoad';

export default function Join() {
  const [code, setCode] = useState('');
  const { busy, error, run } = useAction();
  return (
    <Screen back title="Join an equb" subtitle="The collector approves you afterwards">
      <Field label="Invite code" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} />
      <ErrorNote message={error} />
      <Button
        label="Ask to join" busy={busy} disabled={!code.trim()}
        onPress={() => run(async () => { await api('POST', '/invites/accept', { code }); router.replace('/'); })}
      />
    </Screen>
  );
}
