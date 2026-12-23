import { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useStore } from './store/useStore.js';
import { rig } from './lib/rig.js';
import { PALETTES } from './lib/palette.js';
import Header from './ui/Header.jsx';
import CourseNav from './ui/CourseNav.jsx';
import StepPanel from './ui/StepPanel.jsx';
import SqlPanel from './ui/SqlPanel.jsx';
import SandboxPanel from './ui/SandboxPanel.jsx';
import SearchDialog from './ui/SearchDialog.jsx';
import ResultText from './ui/ResultText.jsx';
import { StepRail, Toolbar } from './ui/StageControls.jsx';
import Home from './ui/Home.jsx';

const Experience = lazy(() => import('./three/Experience.jsx'));

/** Without WebGL the lessons still work: the text, the SQL and the result table stay. */
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? <p className="stage-message">The 3D scene needs WebGL, which this browser could not start.</p> : this.props.children;
  }
}

function useShortcuts() {
  useEffect(() => {
    const onKey = (e) => {
      const s = useStore.getState();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        s.set({ search: !s.search });
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || s.search || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'Escape') s.set({ drawer: false, pinned: null });
      if (s.route === 'home') return;
      const key = e.key.toLowerCase();
      if (key === 'r') s.replay();
      if (key === 'f') rig.go('all', { duration: 0.8 });
      if (s.route !== 'learn') return;
      if (key === 'p') s.toggleAutoplay();
      if (key === 'arrowright' || key === 'arrowleft') {
        const to = s.neighbour(key === 'arrowright' ? 1 : -1);
        if (to) location.hash = to.href;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export default function App() {
  const route = useStore((s) => s.route);
  const theme = useStore((s) => s.theme);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useShortcuts();
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = PALETTES[theme].paper;
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.route = route;
  }, [route]);

  return (
    <>
      <Header />
      <div className={`stage ${ready ? 'is-ready' : ''}`}>
        <SceneBoundary onFail={onReady}>
          <Suspense fallback={null}>
            <Experience onReady={onReady} />
          </Suspense>
        </SceneBoundary>
        {!ready && <p className="stage-message">Setting up the shop…</p>}
        {route !== 'home' && <Toolbar />}
        {route !== 'home' && <p className="hint">Drag to turn, scroll to zoom, point at a row to trace it</p>}
      </div>
      {route === 'home' && <Home />}
      {route !== 'home' && (
        <main className={`workspace is-${route}`}>
          {route === 'learn' && <CourseNav />}
          {route === 'learn' && <StepRail />}
          <div className="side">
            {route === 'learn' ? (
              <>
                <StepPanel />
                <SqlPanel />
              </>
            ) : (
              <SandboxPanel />
            )}
            <ResultText />
          </div>
        </main>
      )}
      <SearchDialog />
    </>
  );
}
