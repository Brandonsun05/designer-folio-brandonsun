import { useEffect } from 'react';
import { parseSection, scrollToSection } from './routes.js';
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
