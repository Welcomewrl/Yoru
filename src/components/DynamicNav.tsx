/*DynamicNav.tsx */
import { navLinks } from '../config';

const excessNavLinks = navLinks.slice(4);

export function DynamicNav() {
  if (excessNavLinks.length === 0) return null;

  return (
    <div className="dynamic-nav-wrapper">
      <button data-dropdown-toggle className="dropdown-trigger">
        更多 ▾
      </button>
      <ul className="dropdown-menu">
        {excessNavLinks.map(link => (
          <li key={link.id}>
            <a href={link.url}>{link.name}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RenderNav() {
  return (
    <div className="navbar-bottom-controls">
      {navLinks.slice(0, 4).map(link => (
        <a href={link.url} key={link.id}>
          {link.name}
        </a>
      ))}
      <DynamicNav />
    </div>
  );
}