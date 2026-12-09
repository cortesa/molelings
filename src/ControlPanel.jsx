import React, { useLayoutEffect, useRef } from 'react';
import { drawControlPanel } from './game/panelLayout.js';
import './ControlPanel.css';

function Pad({ icon, children, className = '', count, ...props }) {
  const illustrated = count !== undefined;
  return (
    <button className={'pad ' + (illustrated ? 'skill-tile ' : '') + className} data-icon={icon} type="button" {...props}>
      <span className="pad-icon" data-skill-art={illustrated || undefined} aria-hidden="true">
        {illustrated && <span className="skill-count">{count}</span>}
      </span>
      {children}
    </button>
  );
}

export function ControlPanel({ skills, game, t, children }) {
  const panel = useRef(null);
  const surface = useRef(null);
  const { status, tool, view: { tools, available, definition } } = game;
  const inventory = skills.map(({ id }) => id + ':' + (tools[id] ?? 0)).join('|');
  const canApply = !game.settingsOpen && !game.confirmingNuke && (status === 'running' || status === 'paused') && available[tool];

  useLayoutEffect(() => {
    const container = panel.current;
    const canvas = surface.current;
    const draw = () => drawControlPanel(container, canvas);
    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(draw);
    observer.observe(container);
    return () => observer.disconnect();
  }, [status, tool, inventory, definition, canApply]);

  return (
    <div ref={panel} className="control-panel">
      <canvas ref={surface} className="panel-art" aria-hidden="true" />
      <div className="panel-row skill-tray" role="group" aria-label={t.skills}>
        {skills.map(({ id, name }) => {
          const count = tools[id] ?? 0;
          return <Pad key={id} icon={id} count={count} title={name}
            aria-label={name + ', ' + t.available(count)} aria-pressed={count > 0 && id === tool}
            disabled={count === 0} onClick={() => game.choose(id)} />;
        })}
      </div>
      <Pad icon="apply" className="apply" disabled={!canApply} onClick={game.applyToLeader}>
        {t.apply}
      </Pad>
      {children}
    </div>
  );
}
