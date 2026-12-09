import React from 'react';
import './GameSettings.css';

export function SoundButton({ enabled, onToggle, t, className = '' }) {
  return <button type="button" className={`game-setting game-setting-sound ${className}`}
    aria-label={t.sound} aria-pressed={enabled} title={enabled ? t.mute : t.unmute} onClick={onToggle}>
    <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="currentColor" d="M1 6h3l4-4h1v12H8l-4-4H1z" />
      {enabled
        ? <path fill="currentColor" d="M11 3h2v2h2v6h-2v2h-2v-2h2V5h-2zm0 3h1v4h-1z" />
        : <path fill="currentColor" d="M10 5h1v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V7h-1z" />}
    </svg>
  </button>;
}

export function LanguageSelect({ locale, onLanguage, t, className = '' }) {
  return <select className={`game-setting game-setting-language ${className}`} aria-label={t.language}
    value={locale} onChange={event => onLanguage(event.target.value)}>
    <option value="es" lang="es">ES</option><option value="en" lang="en">EN</option>
  </select>;
}
