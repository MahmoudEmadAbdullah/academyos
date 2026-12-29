import { AUTH_BROADCAST_CHANNEL } from "@/lib/constants/auth.constant";

type LogoutMessage = { type: "logout"; tab: string };

const TAB_ID =
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

const open = () => {
  try {
    return new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
  } catch {
    return null;
  }
};

export function announceLogout() {
  const channel = open();
  if (!channel) return;
  channel.postMessage({ type: "logout", tab: TAB_ID } satisfies LogoutMessage);
  channel.close();
}

export function onLogoutElsewhere(handler: () => void) {
  const channel = open();
  if (!channel) return () => {};

  channel.onmessage = (event: MessageEvent<Partial<LogoutMessage>>) => {
    if (event.data?.type !== "logout") return;
    if (event.data.tab === TAB_ID) return;
    handler();
  };

  return () => channel.close();
}
