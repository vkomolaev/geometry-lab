import { describe, expect, it } from 'vitest';
import { LESSON_STEPS } from '../features/learning/steps';
import { cs } from './cs';
import { en } from './en';
import * as i18n from './i18n';

describe('i18n', () => {
  it('defaults to Czech and switches the live strings', () => {
    expect(i18n.lang).toBe('cs');
    expect(i18n.t).toBe(cs);
    i18n.setLang('en');
    expect(i18n.t).toBe(en);
    i18n.setLang('cs');
  });

  it('has a text for every lesson step and every test rule in both languages', () => {
    for (const d of [cs, en]) expect(d.lesson.steps).toHaveLength(LESSON_STEPS.length);
    expect(en.test.rules).toHaveLength(cs.test.rules.length);
  });
});
