'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n/client';
import { useWatchProgress } from '@/hooks/use-watch-progress';
import type { LessonCheckpoint as Checkpoint } from '@/lib/courses';
import { track } from '@/lib/tracking';
import { LessonCheckpoint } from './LessonCheckpoint';

interface Props {
  manifestUrl: string;
  watermark: string;
  title: string;
  courseSlug: string;
  lessonId: string;
  startAt: number;
  completed: boolean;
  preview?: boolean;
  checkpoints: Checkpoint[];
}

type Problem = 'expired' | 'unsupported' | 'failed' | 'missing' | 'tampered';

const MAX_NETWORK_RETRIES = 4;

const MOVE_MS = 4500;

export function LessonPlayer({
  manifestUrl,
  watermark,
  title,
  courseSlug,
  lessonId,
  startAt,
  completed,
  preview = false,
  checkpoints,
}: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const mark2 = useRef<HTMLSpanElement>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const { m } = useI18n();
  const [spot, setSpot] = useState({ top: 12, left: 10 });

  const { sample, flush } = useWatchProgress({ courseSlug, lessonId, completed });

  const [question, setQuestion] = useState<Checkpoint | null>(null);

  const passed = useRef<Set<string>>(new Set());
  const gate = useRef<Checkpoint | null>(null);

  const nextGate = useCallback(
    () => checkpoints.find((row) => !passed.current.has(row._id)) ?? null,
    [checkpoints],
  );

  const checkpointsRef = useRef(checkpoints);
  const nextGateRef = useRef(nextGate);

  useEffect(() => {
    checkpointsRef.current = checkpoints;
    nextGateRef.current = nextGate;
    gate.current = nextGate();
  }, [checkpoints, nextGate]);

  const onPassed = useCallback(
    (id: string) => {
      passed.current.add(id);
      gate.current = nextGate();
      setQuestion(null);
      flush();
      void video.current?.play().catch(() => undefined);
    },
    [flush, nextGate],
  );

  useEffect(() => {
    const element = video.current;
    if (!element) return;

    const hold = (): boolean => {
      const next = gate.current;
      if (!next || !(element.duration > next.atSec)) return false;
      if (element.currentTime < next.atSec) return false;

      if (!element.paused) element.pause();
      if (element.currentTime > next.atSec + 0.3) element.currentTime = next.atSec;
      (element as HTMLVideoElement & { webkitExitFullscreen?: () => void }).webkitExitFullscreen?.();
      setQuestion((current) => (current?._id === next._id ? current : next));
      return true;
    };

    let lastTime = element.currentTime;
    const milestones = () => {
      const now = element.currentTime;
      const moved = now - lastTime;
      if (element.duration > 0 && moved > 0 && moved < 2) {
        for (const percent of [25, 50, 75]) {
          const at = (element.duration * percent) / 100;
          if (lastTime < at && now >= at) {
            track('video_milestone', { entity: { kind: 'lesson', id: lessonId }, value: percent });
          }
        }
      }
      lastTime = now;
    };

    const onTime = () => {
      if (hold()) return;
      sample(element.currentTime);
      milestones();
    };
    const onStop = () => flush();
    const onPlay = () => {
      void hold();
      if (preview) track('preview_played', { entity: { kind: 'course', id: courseSlug } });
    };
    const onSeeked = () => {
      for (const id of [...passed.current]) {
        const row = checkpointsRef.current.find((item) => item._id === id);
        if (row && row.atSec > element.currentTime + 0.3) passed.current.delete(id);
      }
      gate.current = nextGateRef.current();
      onTime();
    };

    element.addEventListener('timeupdate', onTime);
    element.addEventListener('seeked', onSeeked);
    element.addEventListener('play', onPlay);
    element.addEventListener('pause', onStop);
    element.addEventListener('ended', onStop);
    return () => {
      element.removeEventListener('timeupdate', onTime);
      element.removeEventListener('seeked', onSeeked);
      element.removeEventListener('play', onPlay);
      element.removeEventListener('pause', onStop);
      element.removeEventListener('ended', onStop);
      onStop();
    };
  }, [sample, flush, courseSlug, lessonId, preview]);

  const resumed = useRef(false);
  useEffect(() => {
    const element = video.current;
    if (!element || !startAt || resumed.current) return;

    const onReady = () => {
      if (resumed.current) return;
      resumed.current = true;
      if (startAt < element.duration - 2) element.currentTime = startAt;
    };

    element.addEventListener('loadedmetadata', onReady);
    if (element.readyState >= 1) onReady();
    return () => element.removeEventListener('loadedmetadata', onReady);
  }, [startAt]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let destroyed = false;
    let hls: { destroy(): void } | null = null;

    import('hls.js').then(({ default: Hls }) => {
      if (destroyed) return;

      if (Hls.isSupported()) {
        const player = new Hls({ enableWorker: true, lowLatencyMode: false });
        hls = player;
        let retries = 0;
        player.on(Hls.Events.FRAG_LOADED, () => {
          retries = 0;
        });
        player.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          const status = data.response?.code;
          if (status === 401 || status === 403) return setProblem('expired');
          if (status === 404) return setProblem('missing');
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            if (++retries > MAX_NETWORK_RETRIES) return setProblem('failed');
            return player.startLoad();
          }
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) return player.recoverMediaError();
          setProblem('failed');
        });
        player.loadSource(manifestUrl);
        player.attachMedia(element);
      } else if (element.canPlayType('application/vnd.apple.mpegurl')) {
        element.src = manifestUrl;
      } else {
        setProblem('unsupported');
      }
    });

    return () => {
      destroyed = true;
      hls?.destroy();
    };
  }, [manifestUrl]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSpot({ top: 6 + Math.random() * 76, left: 4 + Math.random() * 66 });
    }, MOVE_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const root = frame.current;
    if (!root) return;

    const gone = (node: HTMLSpanElement | null) => {
      const style = node && node.isConnected ? getComputedStyle(node) : null;
      return !style || style.display === 'none' || style.visibility !== 'visible' || Number(style.opacity) < 0.15;
    };

    const check = () => {
      if (gone(mark.current) || gone(mark2.current)) {
        video.current?.pause();
        setProblem('tampered');
      }
    };

    const observer = new MutationObserver(check);
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    const timer = window.setInterval(check, 2000);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const pause = () => {
      const node = video.current;
      if (node && !node.paused) node.pause();
    };
    const onVisibility = () => {
      if (document.hidden) pause();
    };
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const onChange = () => {
      if (document.fullscreenElement && document.fullscreenElement === video.current) {
        document
          .exitFullscreen()
          .then(() => frame.current?.requestFullscreen())
          .catch(() => undefined);
      }
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frame.current?.requestFullscreen();
  };

  return (
    <div
      ref={frame}
      className="sc-player"
      onContextMenu={(event) => event.preventDefault()}
    >
      <video
        ref={video}
        className="sc-player__video"
        controls
        playsInline
        preload="metadata"
        aria-label={title}
        controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
        disablePictureInPicture
        disableRemotePlayback
      />

      <span
        ref={mark}
        className="sc-player__mark"
        style={{ top: `${spot.top}%`, left: `${spot.left}%` }}
        aria-hidden
        dir="ltr"
      >
        {watermark}
      </span>

      <span
        ref={mark2}
        className="sc-player__mark"
        style={{ top: `${6 + ((spot.top - 6 + 38) % 76)}%`, left: `${4 + ((spot.left - 4 + 33) % 66)}%` }}
        aria-hidden
        dir="ltr"
      >
        {watermark}
      </span>

      <button type="button" className="sc-player__full" onClick={toggleFullscreen} aria-label={m.lesson.fullscreen}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      </button>

      {question && !problem ? (
        <LessonCheckpoint
          key={question._id}
          checkpoint={question}
          courseSlug={courseSlug}
          lessonId={lessonId}
          onPassed={onPassed}
        />
      ) : null}

      {problem ? (
        <div className="sc-player__problem" role="alert">
          {m.lesson.problem[problem]}
        </div>
      ) : null}
    </div>
  );
}
