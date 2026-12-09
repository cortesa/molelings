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

export function GearIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" shapeRendering="crispEdges">
    <path fill="currentColor" fillRule="evenodd"
      d="M10 1h4v4l2 1 3-3 3 3-3 3 1 1h3v4h-3l-1 2 3 3-3 3-3-3-2 1v3h-4v-3l-2-1-3 3-3-3 3-3-1-2H1v-4h3l1-2-3-3 3-3 3 3 2-1zM10 8h4l2 2v4l-2 2h-4l-2-2v-4z" />
  </svg>;
}

export function SettingsOptions({ sound, onToggleSound, locale, onLanguage, t }) {
  return <div className="settings-options">
    <div className="settings-row"><span>{t.sound}</span>
      <SoundButton enabled={sound} onToggle={onToggleSound} t={t} />
    </div>
    <div className="settings-row"><span>{t.language}</span>
      <LanguageSelect locale={locale} onLanguage={onLanguage} t={t} />
    </div>
  </div>;
}
