import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { api, session, type Signed } from './api';
import { storage } from './storage';

export type Status = 'loading' | 'signedOut' | 'locked' | 'needsPin' | 'signedIn';
export type TelegramLogin = { loginId: number; pollToken: string; botUrl: string };

type Auth = {
  status: Status;
  userId: number;
  telegram: TelegramLogin | null;
  startTelegram: () => Promise<TelegramLogin>;
  signedIn: (signed: Signed) => Promise<void>;
  setPin: (pin: string) => Promise<void>;
  unlock: (pin: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const Context = createContext<Auth | null>(null);
const KEYS = ['session', 'device', 'pin', 'user'] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [userId, setUserId] = useState(0);
  const [telegram, setTelegram] = useState<TelegramLogin | null>(null);

  useEffect(() => {
    (async () => {
      const [token, device, pin, user] = await Promise.all(KEYS.map((key) => storage.get(key)));
      setUserId(Number(user ?? 0));
      if (device && pin) return setStatus('locked');
      if (device && token) {
        session.setToken(token);
        return setStatus('needsPin');
      }
      setStatus('signedOut');
    })().catch(() => setStatus('signedOut'));
  }, []);

  const value = useMemo<Auth>(() => {
    const forget = async () => {
      session.setToken(null);
      await Promise.all(KEYS.map((key) => storage.remove(key)));
      setStatus('signedOut');
    };
    session.onExpired(() => {
      session.setToken(null);
      storage.get('pin').then((pin) => (pin ? setStatus('locked') : forget()));
    });
    const keep = async (signed: Signed) => {
      session.setToken(signed.sessionToken);
      await storage.set('session', signed.sessionToken);
      await storage.set('device', signed.deviceToken);
      await storage.set('user', String(signed.userId));
      setUserId(signed.userId);
    };
    return {
      status,
      userId,
      telegram,
      startTelegram: async () => {
        const login = await api<TelegramLogin>('POST', '/auth/telegram/start');
        setTelegram(login);
        return login;
      },
      signedIn: async (signed) => {
        await storage.remove('pin');
        await keep(signed);
        setStatus('needsPin');
      },
      setPin: async (pin) => {
        await api('PUT', '/me/pin', { deviceToken: await storage.get('device'), pin });
        await storage.set('pin', 'set');
        setStatus('signedIn');
      },
      unlock: async (pin) => {
        await keep(await api<Signed>('POST', '/auth/pin', { deviceToken: await storage.get('device'), pin }));
        setStatus('signedIn');
      },
      signOut: async () => {
        await api('DELETE', '/me/session').catch(() => {});
        await forget();
      },
    };
  }, [status, userId, telegram]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAuth() {
  const auth = useContext(Context);
  if (!auth) throw new Error('useAuth needs AuthProvider');
  return auth;
}
