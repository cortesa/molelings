import React, { useLayoutEffect, useRef } from 'react';
import { drawControlPanel } from './game/panelLayout.js';
import './ControlPanel.css';

function Pad({ icon, children, className = '', illustrated = false, ...props }) {
  return (
    <button className={'pad ' + (illustrated ? 'skill-tile ' : '') + className} data-icon={icon} type="button" {...props}>
      <span className="pad-icon" data-skill-art={illustrated || undefined} aria-hidden="true" />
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
    <div ref={panel} className="control-panel" data-skill-count={skills.length}>
      <canvas ref={surface} className="panel-art" aria-hidden="true" />
      <div className="panel-row skill-tray" role="group" aria-label={t.skills}>
        {skills.map(({ id, name }) => (
          <Pad key={id} icon={id} illustrated data-allowed={Boolean(definition.tools[id])} aria-pressed={id === tool} disabled={!tools[id]} onClick={() => game.choose(id)}>
            <span className="skill-name">{name}</span><span className="count" aria-label={t.available(tools[id] ?? 0)}>{tools[id] ?? 0}</span>
          </Pad>
        ))}
      </div>
      <Pad icon="apply" className="apply" disabled={!canApply} onClick={game.applyToLeader}>
        {t.apply}
      </Pad>
      {children}
    </div>
  );
}
