import { cs } from './cs';
import { en } from './en';

export type Lang = 'cs' | 'en';
export const LANGS: readonly Lang[] = ['cs', 'en'];
const KEY = 'geometricka-laborator:lang';
const DICT = { cs, en };

function saved(): Lang {
  try {
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'cs';
  } catch {
    return 'cs';
  }
}

export let lang: Lang = saved();
/** Current strings; a live binding, so callers read it at render time. */
export let t = DICT[lang];

export function setLang(next: Lang) {
  lang = next;
  t = DICT[next];
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // storage unavailable: the choice lasts until reload
  }
}
