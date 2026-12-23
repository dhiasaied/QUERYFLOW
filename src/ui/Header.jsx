import { useStore } from '../store/useStore.js';
import { firstHref } from '../lib/router.js';
import Icon, { Logo } from './Icon.jsx';

export default function Header() {
  const route = useStore((s) => s.route);
  const theme = useStore((s) => s.theme);
  const drawer = useStore((s) => s.drawer);
  const { set, toggleTheme } = useStore.getState();
  return (
    <header className="header">
      {route === 'learn' && (
        <button className="button icon menu-button" onClick={() => set({ drawer: !drawer })} aria-label="Lessons" aria-expanded={drawer}>
          <Icon name={drawer ? 'close' : 'menu'} />
        </button>
      )}
      <a className="brand" href="#/" aria-label="QUERYFLOW home">
        <Logo />
        <span>
          QUERY<b>FLOW</b>
        </span>
      </a>
      <nav aria-label="Main">
        <a href={firstHref} aria-current={route === 'learn' ? 'page' : undefined}>
          Lessons
        </a>
        <a href="#/sandbox" aria-current={route === 'sandbox' ? 'page' : undefined}>
          Sandbox
        </a>
      </nav>
      <button className="button search-button" onClick={() => set({ search: true })} aria-label="Search lessons">
        <Icon name="search" size={16} />
        <span>Search lessons</span>
        <kbd>Ctrl K</kbd>
      </button>
      <button className="button icon" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
    </header>
  );
}
