'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import OceanScreen from '@/components/ocean/OceanScreen';

interface MeditationSessionProps {
  onComplete: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function MeditationSession({ onComplete }: MeditationSessionProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoaded = () => {
      if (Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleTimeUpdate = () => {
      setElapsed(audio.currentTime);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      onCompleteRef.current();
    };

    audio.addEventListener('loadedmetadata', handleLoaded);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoaded);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, []);

  const handleEndEarly = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    setIsPlaying(false);
    onCompleteRef.current();
  }, []);

  const progress = duration > 0 ? Math.min(100, (elapsed / duration) * 100) : 0;

  return (
    <OceanScreen
      top={<h1 className="title">Body scan</h1>}
      bottom={
        <>
          <audio ref={audioRef} src="/audio/body-scan.mp3" preload="metadata" />
          <div className="w-full">
            <div className="h-1 overflow-hidden rounded-full bg-light/15">
              <div className="h-full rounded-full bg-light" style={{ width: `${progress}%` }} />
            </div>
            <div className="muted mt-2 flex justify-between text-sm tabular-nums">
              <span>{formatTime(elapsed)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>
          <button type="button" onClick={() => void togglePlay()} className="button-main mt-6">
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button type="button" onClick={handleEndEarly} className="button-quiet mt-2">
            End session
          </button>
        </>
      }
    />
  );
}
