import { useState } from 'react';

import { PinPad } from '../components/PinPad';
import { Button, ErrorNote, Screen, Txt } from '../components/ui';
import { useAuth } from '../lib/auth';
import { useAction } from '../lib/useLoad';
import { colors } from '../theme';

export default function SetPin() {
  const { setPin, signOut } = useAuth();
  const [first, setFirst] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const { busy, error, run } = useAction();

  const done = (pin: string) => {
    setMismatch(false);
    if (!first) setFirst(pin);
    else if (pin !== first) {
      setFirst('');
      setMismatch(true);
    } else run(() => setPin(pin)).then((ok) => { if (!ok) setFirst(''); });
  };

  return (
    <Screen title={first ? 'Repeat your PIN' : 'Set your PIN'} subtitle="4 digits to open the app next time">
      <Txt center color={colors.mute}>{first ? 'Type the same 4 digits again.' : 'Avoid easy numbers like 1234 or your birth year.'}</Txt>
      <ErrorNote message={mismatch ? 'The two PINs did not match. Start again.' : error} />
      <PinPad onDone={done} disabled={busy} />
      <Button kind="plain" label="Cancel and sign out" onPress={signOut} />
    </Screen>
  );
}
