import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Linking } from 'react-native';

import { Button, Card, ErrorNote, Field, Screen, Txt } from '../components/ui';
import { api, type Signed } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useAction } from '../lib/useLoad';

export default function TelegramCode() {
  const { telegram, signedIn } = useAuth();
  const [code, setCode] = useState('');
  const { busy, error, run } = useAction();
  if (!telegram) return <Redirect href="/welcome" />;

  const verify = () => run(async () => {
    await signedIn(await api<Signed>('POST', '/auth/telegram/complete', {
      loginId: telegram.loginId, pollToken: telegram.pollToken, code,
    }));
  });

  return (
    <Screen back title="Enter your code" subtitle="Sent to you by the Kupa bot">
      <Card>
        <Txt>1. In Telegram, tap Start.</Txt>
        <Txt>2. Tap Share my phone number.</Txt>
        <Txt>3. Type the 6-digit code here.</Txt>
        <Button kind="outline" label="Open Telegram again" onPress={() => run(() => Linking.openURL(telegram.botUrl))} />
      </Card>
      <Field
        label="6-digit code" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, ''))} maxLength={6}
        keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code"
      />
      <Txt size={12}>Never share this code. Kupa staff and collectors will not ask for it.</Txt>
      <ErrorNote message={error} />
      <Button label="Sign in" busy={busy} disabled={code.length !== 6} onPress={verify} />
    </Screen>
  );
}
