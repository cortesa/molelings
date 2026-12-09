import React, { useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { FrameOverlay } from '../GameFrame.jsx';
import { WORLD_LEVELS } from '../game/levels.js';
import { copy, levelCopy } from '../i18n/index.js';
import './PreviewTools.css';

export default function PreviewTools({ locale, onLevel, onTransition }) {
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState(WORLD_LEVELS[0].levels[0].id);
  const isEs = locale === 'es', names = copy[locale].worlds;
  const panel = isEs ? 'Panel de pruebas' : 'Test panel';
  const overlay = useContext(FrameOverlay);
  const tools = <div className="preview-tools">
    <button className="preview-toggle" type="button" aria-expanded={open} aria-controls="preview-drawer"
      onClick={() => setOpen(!open)}>{isEs ? 'Pruebas' : 'Test tools'}</button>
    <aside id="preview-drawer" className="preview-drawer" aria-label={panel} hidden={!open}>
      <div className="preview-title"><h2>{panel}</h2><button type="button" aria-label={isEs ? 'Cerrar' : 'Close'} onClick={() => setOpen(false)}>×</button></div>
      <p>{isEs ? 'Supera el último nivel de un mundo para probar la transición completa sin cambiar tu partida.' : 'Beat the final level of a world to try the full transition without affecting your save.'}</p>
      <label>{isEs ? 'Seleccionar nivel de prueba' : 'Select test level'}
        <select value={level} onChange={event => setLevel(event.target.value)}>
          {WORLD_LEVELS.map(world => <optgroup label={names[world.id]} key={world.id}>
            {world.levels.map((item, i) => <option value={item.id} key={item.id}>{i + 1}. {levelCopy(item, locale).title}</option>)}
          </optgroup>)}
        </select>
      </label>
      <button type="button" onClick={() => { onLevel(level); setOpen(false); }}>{isEs ? 'Abrir nivel' : 'Open level'}</button>
      <div className="preview-transitions">
        {WORLD_LEVELS.slice(1).map((world, i) => <button key={world.id} type="button"
          onClick={() => { onTransition(WORLD_LEVELS[i].id, world.id); setOpen(false); }}>
          {isEs ? 'Cinemática' : 'Transition'}: {names[world.id]}
        </button>)}
      </div>
    </aside>
  </div>;
  return overlay ? createPortal(tools, overlay) : tools;
}
