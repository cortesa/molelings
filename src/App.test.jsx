import { expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

it('renders the existing screen and React documentation link', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  try {
    await act(async () => root.render(<App />));

    expect(container.querySelector('img')?.alt).toBe('logo');
    const link = container.querySelector('a');
    expect(link?.textContent.trim()).toBe('Learn React');
    expect(link?.getAttribute('href')).toBe('https://reactjs.org');
  } finally {
    try {
      await act(async () => root.unmount());
    } finally {
      container.remove();
      vi.unstubAllGlobals();
    }
  }
});
