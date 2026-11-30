import { useEffect, useRef, useState } from 'react';

// Small audio player for project pages. Only one clip plays at a time.
let playingNow = null;
const fmt = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

export default function AudioClip({ src, label, loop = false, compact = false }) {
  const ref = useRef(null);
  const boxRef = useRef(null);
  const [on, setOn] = useState(false);
  const [t, setT] = useState(0);
  const [d, setD] = useState(0);

  // scrolled out of view → pause (press play again to carry on)
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && ref.current && !ref.current.paused) ref.current.pause();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (!a.paused) { a.pause(); return; }
    if (playingNow && playingNow !== a) playingNow.pause();
    playingNow = a;
    a.play().catch(() => {});
  };

  const seek = (e) => {
    const a = ref.current;
    if (!a || !d) return;
    const r = e.currentTarget.getBoundingClientRect();
    a.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * d;
  };

  const audioEl = (
    <audio
      ref={ref}
      src={src}
      loop={loop}
      preload={compact ? 'none' : 'metadata'}
      onPlay={() => setOn(true)}
      onPause={() => setOn(false)}
      onEnded={() => setOn(false)}
      onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
      onLoadedMetadata={(e) => setD(e.currentTarget.duration)}
    />
  );

  // compact: a small pill for short sound effects (tap to hear)
  if (compact) {
    return (
      <button ref={boxRef} className={`achip mono ${on ? 'is-on' : ''}`} onClick={toggle} aria-label={`${on ? 'Stop' : 'Play'} ${label}`}>
        <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" fill="currentColor">
          {on ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5l11 7-11 7z" />}
        </svg>
        {label}
        {audioEl}
      </button>
    );
  }

  return (
    <div ref={boxRef} className={`aclip ${on ? 'is-on' : ''}`}>
      <button className="aclip__btn" onClick={toggle} aria-label={`${on ? 'Pause' : 'Play'} ${label}`}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">
          {on ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5l11 7-11 7z" />}
        </svg>
      </button>
      <div className="aclip__body">
        <span className="aclip__label mono">
          {label}
          {loop && <span className="aclip__loop"> · loop</span>}
        </span>
        <div className="aclip__bar" onClick={seek} role="presentation">
          <span style={{ width: d ? `${(t / d) * 100}%` : '0%' }} />
        </div>
      </div>
      <span className="aclip__time mono">{fmt(t)} / {fmt(d)}</span>
      {audioEl}
    </div>
  );
}
