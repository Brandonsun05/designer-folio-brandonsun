import { works, categories } from './data.js';

/*
  Shareable links (hash links work on GitHub Pages without any server setup):
    #/projects/<category>              e.g. #/projects/2d      → scrolls to Projects with that category open
    #/projects/<category>/<project>    e.g. #/projects/2d/sko  → also opens that project
  Category ids live in data.js → categories; project ids → works.
*/
export function parseRoute(hash = window.location.hash) {
  const m = hash.match(/^#\/projects\/([^/?#]+)(?:\/([^/?#]+))?/);
  if (!m) return null;
  const work = m[2] ? works.find((w) => w.id === decodeURIComponent(m[2])) : null;
  const cat = categories.find((c) => c.id === decodeURIComponent(m[1]));
  if (!cat && !work) return null;
  return { cat: work ? work.cat : cat.id, work };
}

// Section links: #/selected, #/about, #/projects, #/playground, #/resume, #/contact
export const SECTIONS = ['selected', 'about', 'projects', 'playground', 'resume', 'contact'];
export function parseSection(hash = window.location.hash) {
  const m = hash.match(/^#\/([a-z]+)\/?$/);
  return m && SECTIONS.includes(m[1]) ? m[1] : null;
}
export function scrollToSection(id, instant = false) {
  document.getElementById(id)?.scrollIntoView({ behavior: instant ? 'instant' : 'smooth', block: 'start' });
}

export const isShareLink = (hash = window.location.hash) => hash.startsWith('#/projects/') || Boolean(parseSection(hash));

export const projectLink = (catId, workId) =>
  `${window.location.origin}${window.location.pathname}#/projects/${catId}${workId ? `/${workId}` : ''}`;

// While a project is open, its link sits in the address bar (copy it from there too).
// When it closes, the address goes back to the plain site address.
export function setProjectUrl(work) {
  const url = work ? `#/projects/${work.cat}/${work.id}` : window.location.pathname + window.location.search;
  window.history.replaceState(null, '', url);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
