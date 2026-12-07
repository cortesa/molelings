import React, { useLayoutEffect, useRef } from 'react';
import { paintPanel } from './game/panelArt.js';
import { SKILL_ART_HEIGHT, SKILL_ART_WIDTH } from './game/skillArt.js';
import './ControlPanel.css';

const BUTTON = { ready: 'Jugar', running: 'Pausar', paused: 'Continuar', finished: 'Jugar otra vez' };

function Pad({ icon, children, className = '', illustrated = false, ...props }) {
  return (
    <button className={'pad ' + (illustrated ? 'skill-tile ' : '') + className} data-icon={icon} type="button" {...props}>
      <span className="pad-icon" data-skill-art={illustrated || undefined} aria-hidden="true" />
      {children}
    </button>
  );
}

export function ControlPanel({ skills, game }) {
  const panel = useRef(null);
  const surface = useRef(null);
  const { status, tool, sound, view: { tools, available } } = game;
  const { build, block } = tools;
  const mainLabel = status === 'finished' && game.view.result === 'win' && game.hasNext ? 'Siguiente nivel' : BUTTON[status];
  const canApply = (status === 'running' || status === 'paused') && available[tool];

  useLayoutEffect(() => {
    const container = panel.current;
    const canvas = surface.current;
    function draw() {
      const area = container.getBoundingClientRect();
      if (!area.width || !area.height) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const width = Math.ceil(area.width / 2);
      const height = Math.ceil(area.height / 2);
      if (canvas.width !== width * 2) canvas.width = width * 2;
      if (canvas.height !== height * 2) canvas.height = height * 2;
      const px = v => Math.round(v * width / area.width);
      const py = v => Math.round(v * height / area.height);
      const pads = [...container.querySelectorAll('button[data-icon]')].map(button => {
        const rect = button.getBoundingClientRect();
        const element = button.firstElementChild;
        const icon = element.getBoundingClientRect();
        const illustrated = element.hasAttribute('data-skill-art');
        const x = px(rect.left - area.left), y = py(rect.top - area.top);
        return {
          x, y, w: px(rect.right - area.left) - x, h: py(rect.bottom - area.top) - y,
          iconX: px(icon.left + icon.width / 2 - area.left) - (illustrated ? SKILL_ART_WIDTH / 2 : 4),
          iconY: py(icon.top + icon.height / 2 - area.top) - (illustrated ? SKILL_ART_HEIGHT / 2 : 4),
          icon: icon.width ? button.dataset.icon : null,
          variant: button.disabled ? 'inactive' : (button.getAttribute('aria-pressed') === 'true' || button.classList.contains('apply'))
            ? 'active' : button.classList.contains('primary') ? 'primary' : 'stone',
        };
      });
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      paintPanel(ctx, width, height, pads);
      container.dataset.painted = 'true';
    }
    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(draw);
    observer.observe(container);
    return () => observer.disconnect();
  }, [status, tool, build, block, canApply, sound]);

  return (
    <div ref={panel} className="control-panel">
      <canvas ref={surface} className="panel-art" aria-hidden="true" />
      <div className="panel-row skill-tray" role="group" aria-label="Habilidades">
        {skills.map(({ id, name }) => (
          <Pad key={id} icon={id} illustrated aria-pressed={id === tool} disabled={!tools[id]} onClick={() => game.choose(id)}>
            <span className="skill-name">{name}</span><span className="count" aria-label={tools[id] + ' disponibles'}>{tools[id]}</span>
          </Pad>
        ))}
      </div>
      <Pad icon="apply" className="apply" disabled={!canApply} onClick={game.applyToLeader}>
        Aplicar al líder
      </Pad>
      <div className="panel-row" role="group" aria-label="Partida">
        <Pad icon={status === 'running' ? 'pause' : 'play'} className="primary" onClick={game.toggle}>{mainLabel}</Pad>
        <Pad icon="reset" disabled={status === 'ready'} onClick={() => game.reset()}>Reiniciar</Pad>
      </div>
      <Pad icon={sound ? 'sound' : 'muted'} className="sound-pad"
        aria-label="Sonido" aria-pressed={sound} onClick={game.toggleSound}>
        {sound ? 'Sonido activado' : 'Sonido silenciado'}
      </Pad>
    </div>
  );
}
