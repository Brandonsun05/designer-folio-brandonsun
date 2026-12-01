import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/*
  Interactive 3D objects for the 2D projects (top of the project page):
    book     — SKO flipbook (click / drag / ← → to turn pages)
    card     — business card (tilt, click to flip)
    vinyl    — cover art sleeves (record slides out and spins)
    poster   — Lyka street lightbox (drag to walk around it)
  Set in data.js → work.object3d = { type, ...images }.
*/

// ← → keys only drive the object while it's on screen
function useOnScreen(ref) {
  const vis = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { vis.current = e.intersectionRatio > 0.4; }, { threshold: [0, 0.4, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return vis;
}

function useArrows(visRef, onPrev, onNext) {
  const cb = useRef({ onPrev, onNext });
  cb.current = { onPrev, onNext };
  useEffect(() => {
    const onKey = (e) => {
      if (!visRef.current) return;
      if (e.key === 'ArrowRight') cb.current.onNext();
      if (e.key === 'ArrowLeft') cb.current.onPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visRef]);
}

function Controls({ onPrev, onNext, label, prevOff, nextOff, children }) {
  return (
    <div className="o3-controls">
      {onPrev && <button className="o3-btn" onClick={onPrev} disabled={prevOff}>← Prev</button>}
      {label && <span className="o3-count">{label}</span>}
      {onNext && <button className="o3-btn" onClick={onNext} disabled={nextOff}>Next →</button>}
      {children}
    </div>
  );
}

// ───────────────────────── Flipbook ─────────────────────────
function FlipBook({ pages, title }) {
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const bookRef = useRef(null);
  const vis = useOnScreen(stageRef);
  const leafCount = Math.ceil(pages.length / 2);
  const [page, setPage] = useState(0); // turned leaves: 0 = closed on the cover, leafCount = closed on the back
  const [drag, setDrag] = useState(null); // { leaf, angle }
  const [w, setW] = useState(0);
  const dragRef = useRef(null);
  const movedRef = useRef(false);

  useLayoutEffect(() => {
    const el = sceneRef.current;
    const ro = new ResizeObserver(() => setW(el.getBoundingClientRect().width / 2));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const go = (p) => setPage(Math.max(0, Math.min(leafCount, p)));
  useArrows(vis, () => go(page - 1), () => go(page + 1));

  // drag a page to turn it
  useEffect(() => {
    const book = bookRef.current;
    const down = (e) => {
      const r = sceneRef.current.getBoundingClientRect();
      const shift = page === 0 ? -w / 2 : page === leafCount ? w / 2 : 0;
      const onRight = e.clientX > r.left + r.width / 2 + shift;
      const leaf = onRight ? page : page - 1;
      if (leaf < 0 || leaf >= leafCount) return;
      dragRef.current = { x: e.clientX, leaf, onRight, t: 0 };
      movedRef.current = false;
    };
    const move = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      if (!movedRef.current && Math.abs(dx) < 6) return;
      movedRef.current = true;
      d.t = Math.max(0, Math.min(1, (d.onRight ? -dx : dx) / (w * 1.4)));
      setDrag({ leaf: d.leaf, angle: d.onRight ? -180 * d.t : -180 + 180 * d.t });
    };
    const up = () => {
      const d = dragRef.current;
      if (!d) return;
      if (movedRef.current && d.t > 0.35) go(d.onRight ? page + 1 : page - 1);
      setDrag(null);
      dragRef.current = null;
      setTimeout(() => { movedRef.current = false; }, 0);
    };
    book.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      book.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [page, w, leafCount]); // eslint-disable-line react-hooks/exhaustive-deps

  // gentle tilt with the mouse
  const tilt = (e) => {
    if (dragRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    bookRef.current.style.setProperty('--ry', `${(px * 14).toFixed(2)}deg`);
    bookRef.current.style.setProperty('--rx', `${(14 - py * 10).toFixed(2)}deg`);
  };
  const untilt = () => {
    bookRef.current.style.setProperty('--ry', '0deg');
    bookRef.current.style.setProperty('--rx', '14deg');
  };

  const shift = page === 0 ? -w / 2 : page === leafCount ? w / 2 : 0;
  const left = page * 2 - 1;
  const right = page * 2;
  const label = page === 0 ? 'Cover' : page === leafCount ? 'Back' : `Spread ${page} / ${leafCount - 1}`;

  return (
    <div className="o3-stage" ref={stageRef} onPointerMove={tilt} onPointerLeave={untilt}>
      <div className="o3-book-scene" ref={sceneRef}>
        <div className={`o3-book ${drag ? 'is-dragging' : ''}`} ref={bookRef} style={{ '--shift': `${shift}px` }}>
          <div className="o3-book__block o3-book__block--l" style={{ opacity: page === 0 ? 0 : 1 }} />
          <div className="o3-book__block o3-book__block--r" style={{ opacity: page === leafCount ? 0 : 1 }} />
          {Array.from({ length: leafCount }, (_, i) => {
            const turned = i < page;
            const a = drag?.leaf === i ? drag.angle : turned ? -180 : 0;
            const sheen = (Math.sin((Math.abs(a) / 180) * Math.PI) * 0.18).toFixed(3);
            const front = pages[2 * i];
            const back = pages[2 * i + 1];
            return (
              <div
                key={i}
                className={`o3-leaf ${drag?.leaf === i ? 'is-active' : ''}`}
                style={{ '--a': `${a}deg`, '--z': leafCount - i, zIndex: drag?.leaf === i ? 500 : turned ? i : leafCount - i }}
              >
                <div className={`o3-face o3-face--front ${front ? '' : 'o3-face--black'}`} style={{ backgroundImage: front ? `url(${front})` : undefined, '--sheen': sheen }} />
                <div className={`o3-face o3-face--back ${back ? '' : 'o3-face--black'}`} style={{ backgroundImage: back ? `url(${back})` : undefined, '--sheen': sheen }} />
              </div>
            );
          })}
          <div className="o3-book__hit o3-book__hit--l" onClick={() => { if (!movedRef.current) go(page - 1); }} aria-label="Previous page" />
          <div className="o3-book__hit o3-book__hit--r" onClick={() => { if (!movedRef.current) go(page + 1); }} aria-label="Next page" />
        </div>
      </div>
      <Controls onPrev={() => go(page - 1)} onNext={() => go(page + 1)} label={label} prevOff={page === 0} nextOff={page === leafCount} />
      <div className="o3-thumbs">
        {pages.map((src, k) =>
          src ? (
            <button
              key={k}
              className={`o3-thumb ${(page === 0 ? k === 0 : page === leafCount ? k === pages.length - 1 : k === left || k === right) ? 'is-on' : ''}`}
              style={{ backgroundImage: `url(${src})` }}
              aria-label={`${title} — page ${k + 1}`}
              onClick={() => go(k === 0 ? 0 : k === pages.length - 1 ? leafCount : Math.ceil(k / 2))}
            />
          ) : null
        )}
      </div>
      <p className="o3-hint">Click a page · drag to turn · ← → keys</p>
    </div>
  );
}

// ───────────────────────── Business card ─────────────────────────
function BizCard({ front, back, title }) {
  const cardRef = useRef(null);
  const [flipped, setFlipped] = useState(false);
  const flip = () => { cardRef.current.classList.remove('is-tilting'); setFlipped((f) => !f); };
  const tilt = (e) => {
    const c = cardRef.current;
    const r = c.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    c.classList.add('is-tilting');
    c.style.setProperty('--ty', `${(px * 22).toFixed(2)}deg`);
    c.style.setProperty('--tx', `${(-py * 18).toFixed(2)}deg`);
    c.style.setProperty('--gx', `${((px + 0.5) * 100).toFixed(1)}%`);
    c.style.setProperty('--gy', `${((py + 0.5) * 100).toFixed(1)}%`);
    c.style.setProperty('--go', 1);
  };
  const untilt = () => {
    const c = cardRef.current;
    c.classList.remove('is-tilting');
    c.style.setProperty('--ty', '0deg');
    c.style.setProperty('--tx', '0deg');
    c.style.setProperty('--go', 0);
  };
  return (
    <div className="o3-stage" onPointerMove={tilt} onPointerLeave={untilt}>
      <div className="o3-card-scene">
        <div
          className="o3-card3d"
          ref={cardRef}
          style={{ '--flip': flipped ? '180deg' : '0deg' }}
          role="button"
          tabIndex={0}
          aria-label={`${title} — click to flip`}
          onClick={flip}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } }}
        >
          <div className="o3-card3d__edge" />
          <div className="o3-card3d__face o3-card3d__face--front" style={{ backgroundImage: `url(${front})` }}><div className="o3-glare" /></div>
          <div className="o3-card3d__face o3-card3d__face--back" style={{ backgroundImage: `url(${back})` }}><div className="o3-glare" /></div>
        </div>
      </div>
      <Controls>
        <button className="o3-btn" onClick={flip}>Flip card ⟲</button>
      </Controls>
      <p className="o3-hint">Move over it to tilt · click to flip</p>
    </div>
  );
}

// ───────────────────────── Vinyl ─────────────────────────
function Vinyl({ covers, title }) {
  const stageRef = useRef(null);
  const vinylRef = useRef(null);
  const vis = useOnScreen(stageRef);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0); // cover on the sleeve (changes mid-swap)
  const [out, setOut] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const show = (k) => {
    const n = (k + covers.length) % covers.length;
    setI(n);
    setOut(false); // record slides back in, then the sleeve changes
    setSwapping(true);
    timers.current.push(setTimeout(() => {
      setShown(n);
      setSwapping(false);
      if (pinned) timers.current.push(setTimeout(() => setOut(true), 250));
    }, 380));
  };
  useArrows(vis, () => show(i - 1), () => show(i + 1));

  const toggle = () => { const p = !pinned; setPinned(p); setOut(p); };
  const tilt = (e) => {
    const v = vinylRef.current;
    const r = stageRef.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    v.classList.add('is-tilting');
    v.style.setProperty('--ty', `${(-8 + px * 18).toFixed(2)}deg`);
    v.style.setProperty('--tx', `${(6 - py * 12).toFixed(2)}deg`);
    clearTimeout(v._t);
    v._t = setTimeout(() => v.classList.remove('is-tilting'), 160);
  };
  const leave = () => {
    const v = vinylRef.current;
    v.style.setProperty('--ty', '-8deg');
    v.style.setProperty('--tx', '6deg');
    if (!pinned) setOut(false);
  };

  return (
    <div className="o3-stage" ref={stageRef} onPointerMove={tilt} onPointerLeave={leave}>
      <div className="o3-vinyl-scene">
        <div className={`o3-vinyl ${out ? 'is-out' : ''}`} ref={vinylRef}>
          <div className="o3-record">
            <div className="o3-record__disc">
              <div className="o3-record__label" style={{ backgroundImage: `url(${covers[shown]})` }} />
            </div>
          </div>
          <div
            className={`o3-sleeve ${swapping ? 'is-swapping' : ''}`}
            style={{ backgroundImage: `url(${covers[shown]})` }}
            role="button"
            tabIndex={0}
            aria-label={`${title} — pull the record out`}
            onClick={toggle}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } }}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOut(true); }}
          />
        </div>
      </div>
      <Controls onPrev={() => show(i - 1)} onNext={() => show(i + 1)} label={`${i + 1} / ${covers.length}`} />
      <div className="o3-crate">
        {covers.map((src, k) => (
          <button key={src} className={k === i ? 'is-on' : ''} style={{ backgroundImage: `url(${src})` }} aria-label={`Cover ${k + 1}`} onClick={() => show(k)} />
        ))}
      </div>
      <p className="o3-hint">Hover or click the sleeve · ← → to browse</p>
    </div>
  );
}

// ───────────────────────── Street poster (lightbox) ─────────────────────────
function StreetPoster({ posters }) {
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const lbRef = useRef(null);
  const vis = useOnScreen(stageRef);
  const [i, setI] = useState(0);
  const [flick, setFlick] = useState(0);
  const show = (k) => { setI((k + posters.length) % posters.length); setFlick((f) => f + 1); };
  useArrows(vis, () => show(i - 1), () => show(i + 1));

  // orbit: drag to walk around it; momentum, then a gentle idle sway
  useEffect(() => {
    const scene = sceneRef.current;
    const lb = lbRef.current;
    let ry = -24, rx = -4, vel = 0, drag = null, raf = 0, running = true;
    const down = (e) => { drag = { x: e.clientX, y: e.clientY, ry, rx }; vel = 0; scene.setPointerCapture(e.pointerId); };
    const move = (e) => {
      if (!drag) return;
      const nry = drag.ry + (e.clientX - drag.x) * 0.45;
      vel = nry - ry;
      ry = nry;
      rx = Math.max(-18, Math.min(10, drag.rx - (e.clientY - drag.y) * 0.15));
    };
    const up = () => { drag = null; };
    const tick = (t) => {
      if (!drag) {
        ry += vel;
        vel *= 0.93;
        if (Math.abs(vel) < 0.05) ry += Math.sin(t / 1600) * 0.06;
      }
      lb.style.setProperty('--lry', `${ry.toFixed(2)}deg`);
      lb.style.setProperty('--lrx', `${rx.toFixed(2)}deg`);
      if (running) raf = requestAnimationFrame(tick);
    };
    scene.addEventListener('pointerdown', down);
    scene.addEventListener('pointermove', move);
    scene.addEventListener('pointerup', up);
    scene.addEventListener('pointercancel', up);
    raf = requestAnimationFrame(tick);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      scene.removeEventListener('pointerdown', down);
      scene.removeEventListener('pointermove', move);
      scene.removeEventListener('pointerup', up);
      scene.removeEventListener('pointercancel', up);
    };
  }, []);

  const front = posters[i];
  const back = posters[(i + 1) % posters.length]; // double-sided: the next poster on the back
  return (
    <div className="o3-stage" ref={stageRef}>
      <div className="o3-lb-scene" ref={sceneRef}>
        <div className="o3-lb-glow" />
        <div className="o3-lb" ref={lbRef}>
          <div className="o3-lb-box o3-lb-frame">
            <div className="o3-f o3-front"><div key={`f${flick}`} className={`o3-poster ${flick ? 'o3-flicker' : ''}`} style={{ backgroundImage: `url(${front})` }} /></div>
            <div className="o3-f o3-back"><div key={`b${flick}`} className={`o3-poster ${flick ? 'o3-flicker' : ''}`} style={{ backgroundImage: `url(${back})` }} /></div>
            <div className="o3-f o3-side o3-l" /><div className="o3-f o3-side o3-r" />
            <div className="o3-f o3-cap o3-t" /><div className="o3-f o3-cap o3-b" />
          </div>
          <div className="o3-lb-box o3-lb-post">
            <div className="o3-f o3-front" /><div className="o3-f o3-back" />
            <div className="o3-f o3-side o3-l" /><div className="o3-f o3-side o3-r" />
          </div>
          <div className="o3-lb-floor" />
        </div>
      </div>
      <Controls onPrev={() => show(i - 1)} onNext={() => show(i + 1)} label={`${i + 1} / ${posters.length}`} />
      <p className="o3-hint">Drag to walk around it · double-sided · ← → to switch</p>
    </div>
  );
}

export default function Object3D({ object, title }) {
  if (!object) return null;
  if (object.type === 'book') return <FlipBook pages={object.pages} title={title} />;
  if (object.type === 'card') return <BizCard front={object.front} back={object.back} title={title} />;
  if (object.type === 'vinyl') return <Vinyl covers={object.covers} title={title} />;
  if (object.type === 'poster') return <StreetPoster posters={object.posters} />;
  return null;
}
