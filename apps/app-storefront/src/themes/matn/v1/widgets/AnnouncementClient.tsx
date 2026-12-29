'use client';

import { SmartLink } from '@/components/SmartLink';
import { useI18n } from '@/lib/i18n/client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Icon } from './_icons';

interface Message {
  id: string;
  text: string;
  href?: string;
}

const ROTATE_MS = 4500;

export function AnnouncementClient({
  id,
  messages,
  dismissible,
  marquee,
  background,
  color,
}: {
  id: string;
  messages: Message[];
  dismissible: boolean;
  marquee: boolean;
  background?: string;
  color?: string;
}) {
  const storageKey = `mtn-announce:${id}`;
  const stored = useSyncExternalStore(subscribe, () => readClosed(storageKey), () => false);
  const { m } = useI18n();
  const [closedNow, setClosedNow] = useState(false);
  const hidden = stored || closedNow;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (marquee || messages.length < 2) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % messages.length), ROTATE_MS);
    return () => clearInterval(timer);
  }, [marquee, messages.length]);

  if (hidden) return null;

  const close = () => {
    setClosedNow(true);
    try {
      sessionStorage.setItem(storageKey, '1');
    } catch {
    }
  };

  const render = (message: Message) =>
    message.href ? (
      <SmartLink href={message.href} className="mtn-announce__link">
        {message.text}
      </SmartLink>
    ) : (
      <span>{message.text}</span>
    );

  return (
    <div className="mtn-announce" data-custom={background ? '' : undefined} style={{ background, color }} role="region" aria-label={m.theme.announcement}>
      <div className="mtn-announce__body">
        {marquee ? (
          <div className="mtn-announce__marquee">
            {[0, 1].map((copy) => (
              <div key={copy} className="mtn-announce__track" aria-hidden={copy === 1 || undefined}>
                {messages.map((message) => (
                  <span
                    key={`${copy}-${message.id}`}
                    className="mtn-announce__item"
                    data-academyos-block={copy === 0 && message.id !== 'main' ? message.id : undefined}
                  >
                    {render(message)}
                  </span>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div
            key={messages[index].id}
            className="mtn-announce__single"
            data-academyos-block={messages[index].id !== 'main' ? messages[index].id : undefined}
          >
            {render(messages[index])}
          </div>
        )}
      </div>
      {dismissible && (
        <button type="button" className="mtn-announce__close" onClick={close} aria-label={m.common.close}>
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
}

const subscribe = () => () => {};

function readClosed(key: string): boolean {
  try {
    return Boolean(sessionStorage.getItem(key));
  } catch {
    return false;
  }
}
