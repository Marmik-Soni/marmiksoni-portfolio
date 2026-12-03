'use client';

import { useSyncExternalStore } from 'react';
import { site } from '@/content/site';

const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: site.timeZone.id,
  hour: 'numeric',
  minute: '2-digit',
});

const subscribe = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 5000);
  return () => window.clearInterval(timer);
};
const now = () => `${clock.format(new Date())} in ${site.timeZone.place}`;
// The page is prerendered, so the server must not print a build-time clock.
const onServer = () => ' ';

export function LocalTime() {
  return <>{useSyncExternalStore(subscribe, now, onServer)}</>;
}
