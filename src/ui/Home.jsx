import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { modules } from '../data/lessons.js';
import { flow } from '../lib/director.js';
import { rig } from '../lib/rig.js';
import { reducedMotion, wake } from '../lib/motion.js';
import { firstHref, stepHref } from '../lib/router.js';
import { useStore } from '../store/useStore.js';
import Icon from './Icon.jsx';
import { Copy, Sql } from './Text.jsx';

gsap.registerPlugin(ScrollTrigger);

const chapters = [
  { shot: 'wire', phase: 'query', title: 'A page asks', text: 'The shop page needs products under $40. It writes that down as SQL and drops it in the line to the database.' },
  { shot: 'db', phase: 'scan', title: 'Every row is tested', text: 'The database reads the table from the top. Each row gets the same question, `price < 40`, and answers for itself.' },
  { shot: 'result', phase: 'copy', title: 'Copies are laid out', text: 'Rows that pass are copied into a result. The table keeps its originals and nothing in it has changed.' },
  { shot: 'app', phase: 'cards', title: 'The page draws them', text: 'The answer travels back and each row becomes a product. The page knows nothing else about the table.' },
];

function useSmoothScroll() {
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const lenis = new Lenis({ lerp: 0.11 });
    const raf = (time) => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(raf);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);
}

/** Ties the camera and the query's phases to the scroll position. */
function useStory(root) {
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add({ narrow: '(max-width: 900px)', wide: '(min-width: 901px)' }, ({ conditions }) => {
      const { narrow } = conditions;
      rig.compact = narrow;
      const pose = (name) => {
        const p = rig.resolve(name);
        return narrow ? { ...p, h: p.h * 1.75, w: p.w * (name === 'all' ? 1.05 : 1), shiftX: 0, shiftY: name === 'all' ? 0.2 : -0.17 } : { ...p, w: p.w * 1.62, h: p.h * 1.08, shiftX: name === 'app' ? 0.23 : 0.19, shiftY: 0.035 };
      };
      const first = pose('all');
      const opening = narrow ? { ...first, az: 0.12, el: 0.72 } : { ...first, w: first.w * 1.1, h: first.h * 1.1, az: -0.32, el: 0.6, shiftX: 0.235 };
      rig.jump(opening);
      Object.assign(flow, { write: 1, query: 0, scan: 0, copy: 0, deliver: 0, cards: 0 });

      const setPhase = (time) => {
        const phase = time < 0.55 ? 'ready' : time < 1.5 ? 'query' : time < 2.5 ? 'scan' : time < 3.4 ? 'copy' : time < 3.75 ? 'deliver' : time < 4.4 ? 'cards' : null;
        if (useStore.getState().phase !== phase) useStore.setState({ phase });
      };
      setPhase(0);
      const t = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: reducedMotion() ? true : 0.7 },
        onUpdate() {
          setPhase(this.time());
          wake(0.4);
        },
      });
      chapters.forEach((c, i) => t.to(rig.pose, { ...pose(c.shot), duration: 0.75, ease: 'power1.inOut' }, i + 0.2));
      t.to(flow, { query: 1, duration: 0.75 }, 0.65)
        .to(flow, { scan: 1, duration: 0.8 }, 1.6)
        .to(flow, { copy: 1, duration: 0.75 }, 2.55)
        .to(flow, { deliver: 1, duration: 0.35 }, 3.4)
        .to(flow, { cards: 1, duration: 0.6 }, 3.75)
        .to({}, { duration: 0.1 }, 4.4);
      return () => gsap.killTweensOf([rig.pose, flow]);
    });
    return () => media.revert();
  }, [root]);
}

export default function Home() {
  const story = useRef();
  useSmoothScroll();
  useStory(story);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <main className="home">
      <div className="story" ref={story}>
        <section className="hero">
          <h1>See what your SQL does</h1>
          <p>QUERYFLOW turns a query into a machine you can watch. Rows are read, tested, copied and sent to a page, one at a time.</p>
          <div className="hero-actions">
            <a className="button primary" href={firstHref}>
              <span>Start the first lesson</span>
              <Icon name="right" />
            </a>
            <a className="button" href="#/sandbox">
              Open the sandbox
            </a>
          </div>
        </section>
        {chapters.map((c) => (
          <section className="chapter" key={c.phase}>
            <div className="chapter-card">
              <h2>{c.title}</h2>
              <p>
                <Copy>{c.text}</Copy>
              </p>
              {c.phase === 'query' && (
                <pre className="code">
                  <Sql code={'SELECT *\nFROM gear\nWHERE price < 40;'} />
                </pre>
              )}
            </div>
          </section>
        ))}
      </div>
      <section className="lessons">
        <h2>Eight short lessons</h2>
        <p>Each one is a handful of steps. Many have a control to turn, and the database answers again when you do.</p>
        {modules.map((m) => (
          <div className="lesson-row" key={m.title}>
            <h3>{m.title}</h3>
            <ul>
              {m.lessons.map((l) => (
                <li key={l.id}>
                  <a href={stepHref(l, l.steps[0])}>
                    <strong>{l.title}</strong>
                    <span>{l.summary}</span>
                    <small>{l.steps.length} steps</small>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="sandbox-call">
          <div>
            <h3>Then write your own</h3>
            <p>The sandbox runs real SQL against two small tables, joins and updates included. Nothing leaves your browser.</p>
          </div>
          <a className="button primary" href="#/sandbox">
            <span>Open the sandbox</span>
            <Icon name="right" />
          </a>
        </div>
      </section>
      <footer className="footer">
        <span>© Dhia Eddine Saied. All rights reserved.</span>
        <span>
          <a href="https://github.com/dhiasaied">GitHub</a>
          <a href="https://www.linkedin.com/in/saied-dhia">LinkedIn</a>
          <a href="https://www.tiktok.com/@devdhia">TikTok</a>
        </span>
      </footer>
    </main>
  );
}
