import { useEffect } from 'react';
import { parseSection, scrollToSection, SECTIONS } from './routes.js';
import Nav from './components/Nav.jsx';
import Intro from './components/Intro.jsx';
import Hero from './components/Hero.jsx';
import SelectedWorks from './components/SelectedWorks.jsx';
import About from './components/About.jsx';
import Projects from './components/Projects.jsx';
import Playground from './components/Playground.jsx';
import Resume from './components/Resume.jsx';
import Contact from './components/Contact.jsx';
import Cursor from './components/Cursor.jsx';

export default function App() {
  // Section links (#/about, #/resume …): open the page at that section, and scroll there when the link changes
  useEffect(() => {
    const go = (instant) => {
      const s = parseSection();
      if (s) setTimeout(() => scrollToSection(s, instant), instant ? 0 : 30);
    };
    if (parseSection()) {
      // skip the 3D cover; jump again after images load, in case the page grew
      requestAnimationFrame(() => go(true));
      setTimeout(() => go(true), 500);
      if (document.readyState !== 'complete') window.addEventListener('load', () => go(true), { once: true });
    }
    const onHash = () => go(false);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // The address bar follows the section in the middle of the screen (#/about, #/resume …),
  // so whatever you're looking at can be copied straight from the browser.
  // Cover + hero → plain address. Inside Projects a category/project link (#/projects/2d …) is kept.
  useEffect(() => {
    const ids = ['top', ...SECTIONS];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    let current = null;
    let t = 0;
    const update = (id) => {
      if (id === current) return;
      current = id;
      clearTimeout(t);
      t = setTimeout(() => {
        if (document.body.classList.contains('no-scroll')) return; // a project window is open
        const h = window.location.hash;
        if (id === 'projects' && h.startsWith('#/projects/')) return;
        const next = id === 'top' ? '' : `#/${id}`;
        if (h === next) return;
        window.history.replaceState(null, '', next || window.location.pathname + window.location.search);
      }, 120);
    };
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) update(e.target.id); }),
      { rootMargin: '-48% 0px -48% 0px' } // the thin band across the middle of the screen
    );
    els.forEach((el) => io.observe(el));
    return () => { io.disconnect(); clearTimeout(t); };
  }, []);

  return (
    <>
      <a href="#projects" className="skip-link">Skip to projects</a>
      <Cursor />
      <Nav />
      <main>
        <Intro />
        <Hero />
        <SelectedWorks />
        <About />
        <Projects />
        <Playground />
        <Resume />
        <Contact />
      </main>
    </>
  );
}
