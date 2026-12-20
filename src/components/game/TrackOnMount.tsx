'use client';
import { useEffect } from 'react';
import { track, type AnalyticsEvent, type EventProps } from '@/lib/analytics';

/** Fires one analytics event when the screen first shows. */
export function TrackOnMount({ event, props }: { event: AnalyticsEvent; props?: EventProps }) {
  useEffect(() => {
    track(event, props);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);
  return null;
}
