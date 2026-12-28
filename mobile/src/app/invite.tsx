import { useState } from 'react';

import { Button, ErrorNote, Field, Screen } from '../components/ui';
import { api, type Signed } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useAction } from '../lib/useLoad';

export default function Invite() {
  const { signedIn } = useAuth();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const { busy, error, run } = useAction();

  return (
    <Screen back title="Join with a code" subtitle="For people without Telegram">
      <Field label="Invite code from your collector" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} />
      <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" maxLength={100} />
      <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="09..." />
      <ErrorNote message={error} />
      <Button
        label="Ask to join" busy={busy} disabled={!code.trim() || !name.trim() || !phone.trim()}
        onPress={() => run(async () => signedIn(await api<Signed>('POST', '/auth/invite', { code, name, phone })))}
      />
    </Screen>
  );
}
