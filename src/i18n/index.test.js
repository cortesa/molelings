import { describe, expect, it } from 'vitest';
import { currentEffort } from '../game/effort.js';
import { LEVELS, SHAFT_TURN, SHAFT_BRIDGE } from '../game/levels.js';
import { layoutForScreen } from '../game/portrait.js';
import { SKILL_CATALOG, SKILL_IDS } from '../game/skills/catalog.js';
import { copy, levelCopy, localeFromSettings, messageCopy } from './index.js';

it('honours the lobby URL, otherwise matching the browser’s language list', () => {
  expect(localeFromSettings('?embed=1&lang=en', ['es-ES'])).toBe('en');
  expect(localeFromSettings('?lang=es-MX', ['en-US'])).toBe('es');
  expect(localeFromSettings('?lang=fr', ['fr-CA', 'en-GB'])).toBe('en');
  expect(localeFromSettings('', ['es-ES', 'en'])).toBe('es');
  expect(localeFromSettings('', ['fr-CA'])).toBe('es');
});

describe.each(['es', 'en'])('%s localization', locale => {
  it('covers every UI key, skill message and effort label', () => {
    expect(Object.keys(copy[locale].ui)).toEqual(Object.keys(copy.es.ui));
    expect(Object.keys(copy[locale].skills)).toEqual(SKILL_IDS);
    for (const id of SKILL_IDS) {
      expect(copy[locale].skills[id][0]).toBeTruthy();
      expect(messageCopy({ key: id }, locale)).toBeTruthy();
      if (SKILL_CATALOG[id].effort) expect(copy[locale].effort[id]).toBeTruthy();
    }
    expect(copy[locale].effort[currentEffort({ crew: [] }).action]).toBeTruthy();
    expect(messageCopy({ key: 'tunnel', active: true }, locale)).not.toBe(messageCopy({ key: 'tunnel' }, locale));
    expect(messageCopy({ key: 'nukeActive' }, locale)).toBe(copy[locale].ui.nukeActive);
  });

  it('translates all levels, portrait maps and both shaft variants', () => {
    for (const def of [...LEVELS, SHAFT_TURN, SHAFT_BRIDGE]) {
      for (const portrait of [false, true]) {
        for (const roll of [.1, .9]) {
          const text = levelCopy(layoutForScreen(def, portrait, () => roll), locale);
          for (const field of ['title', 'hint', 'boardLabel']) expect(text[field]).toBeTruthy();
        }
      }
    }
    expect(levelCopy(SHAFT_TURN, locale).hint).not.toBe(levelCopy(SHAFT_BRIDGE, locale).hint);
    expect(levelCopy(LEVELS[0], locale).boardLabel)
      .not.toBe(levelCopy(layoutForScreen(LEVELS[0], true), locale).boardLabel);
  });
});
