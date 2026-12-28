import { PinPad } from '../components/PinPad';
import { Button, ErrorNote, Screen } from '../components/ui';
import { useAuth } from '../lib/auth';
import { useAction } from '../lib/useLoad';

export default function Unlock() {
  const { unlock, signOut } = useAuth();
  const { busy, error, run } = useAction();
  return (
    <Screen title="Enter your PIN" subtitle="Kupa · እቁብ">
      <ErrorNote message={error} />
      <PinPad onDone={(pin) => run(() => unlock(pin))} disabled={busy} />
      <Button kind="plain" label="Forgot PIN? Sign in again" onPress={signOut} />
    </Screen>
  );
}
