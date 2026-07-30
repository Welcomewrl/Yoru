import React from 'react';
import { navLinks } from '../config';

const excessNavLinks = navLinks.slice(4);

export function DynamicNav() {
  if (excessNavLinks.length === 0) return null;

  return (
    <div className="relative inline-block dynamic-nav-wrapper">
      <button
        data-dropdown-toggle
        className="dropdown-trigger"
        type="button"
      >
        更多 ▾
      </button>
      <ul className="dropdown-menu">
        {excessNavLinks.map(link => (
          <li key={link.id}>
            <a href={link.url} className="dropdown-item">
              {link.name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RenderNav() {
  return (
    <>
      {navLinks.slice(0, 4).map(link => (
        <a href={link.url} key={link.id} className="nav-link">
          {link.name}
        </a>
      ))}
      <DynamicNav />
    </>
  );
}