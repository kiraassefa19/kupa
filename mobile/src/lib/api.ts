import Constants from 'expo-constants';

function baseUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured;
  // In development the backend runs on the same computer as Expo.
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (__DEV__) return `http://${host ?? 'localhost'}:8080`;
  throw new Error('EXPO_PUBLIC_API_URL must be set for release builds');
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let token: string | null = null;
let onUnauthorized: () => void = () => {};

export const session = {
  setToken: (value: string | null) => { token = value; },
  onExpired: (handler: () => void) => { onUnauthorized = handler; },
};

export async function api<T = void>(method: string, path: string, body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let response: Response;
  try {
    response = await fetch(`${baseUrl()}/api/v1${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach Kupa. Check your internet connection.');
  } finally {
    clearTimeout(timer);
  }
  const text = await response.text();
  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith('/auth/')) onUnauthorized();
    let detail = 'Something went wrong. Try again.';
    try { detail = JSON.parse(text).detail ?? detail; } catch { /* not JSON */ }
    throw new ApiError(response.status, detail);
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

export type Period = 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type Method = 'TELEBIRR' | 'CBE_BIRR' | 'CASH';
export type PaymentStatus = 'SUBMITTED' | 'CONFIRMED' | 'REJECTED' | 'REVERSED';

export type Equb = {
  id: number; name: string; amountSantim: number; period: Period; size: number;
  status: 'FORMING' | 'ACTIVE' | 'COMPLETED'; collector: boolean; myStatus: 'PENDING' | 'APPROVED';
};
export type Member = { userId: number; name: string; status: 'PENDING' | 'APPROVED'; receivedRound: number | null; phone: string | null };
export type Round = { id: number; number: number; dueDate: string; status: 'OPEN' | 'DRAWN' };
export type Detail = { equb: Equb; members: Member[]; currentRound: Round | null };
export type Payment = {
  id: number; userId: number; amountSantim: number; method: Method; reference: string | null; status: PaymentStatus;
  events: { actorId: number; action: PaymentStatus; note: string | null; at: string }[];
};
export type DrawResult = { round: number; dueDate: string; winnerId: number; eligibleIds: number[]; at: string };
export type Signed = { sessionToken: string; deviceToken: string; userId: number; name: string };
export type Me = { id: number; name: string; phone: string; phoneVerified: boolean };

export type Group = Detail & { payments: Payment[] };

/** A group with the payments of its current round. */
export async function loadGroup(id: number | string): Promise<Group> {
  const detail = await api<Detail>('GET', `/equbs/${id}`);
  const payments = detail.currentRound ? await api<Payment[]>('GET', `/rounds/${detail.currentRound.id}/payments`) : [];
  return { ...detail, payments };
}

/** The payment that currently counts for a member, if any. */
export const livePayment = (payments: Payment[], userId: number) =>
  payments.find((p) => p.userId === userId && (p.status === 'SUBMITTED' || p.status === 'CONFIRMED'));
