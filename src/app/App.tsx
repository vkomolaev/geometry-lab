import { useEffect, useState } from 'react';
import { LANGS, type Lang, lang as initialLang, setLang, t } from './i18n';
import { GameScreen } from '../features/game/GameScreen';
import { LessonScreen } from '../features/learning/LessonScreen';
import { TestScreen } from '../features/test/TestScreen';
import { ROUTES, type Route, useHashRoute } from './useHashRoute';

const label = (r: Route) => ({ hra: { title: t.nav.game, hint: t.modeHint.game }, vyuka: { title: t.nav.learning, hint: t.modeHint.learning }, test: { title: t.nav.test, hint: t.modeHint.test } })[r];

export function App() {
  const route = useHashRoute();
  const [lang, setLangState] = useState<Lang>(initialLang);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.appName;
  }, [lang]);
  const choose = (l: Lang) => { setLang(l); setLangState(l); };
  return (
    <div className="shell">
      <a className="skip" href="#obsah">{t.skipToContent}</a>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <strong>{t.appName}</strong>
            <span>{t.tagline}</span>
          </div>
        </div>
        <div className="topbar-end">
          <nav aria-label={t.aria.modes}>
            {ROUTES.map((r) => (
              <a key={r} href={`#/${r}`} aria-current={r === route ? 'page' : undefined}>
                {label(r).title}
              </a>
            ))}
          </nav>
          <div className="lang-switch" role="group" aria-label={t.aria.language}>
            {LANGS.map((l) => (
              <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => choose(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>
      {/* remount on language change so strings held in component state are re-read */}
      <main key={lang} id="obsah" className="stage">
        <div className="stage-head">
          <h1>{label(route).title}</h1>
          <p className="hint">({label(route).hint})</p>
        </div>
        {route === 'hra' ? <GameScreen /> : route === 'vyuka' ? <LessonScreen /> : <TestScreen />}
      </main>
      <footer className="footer">
        <section>
          <h2>{t.footer.disclaimerTitle}</h2>
          <p>{t.footer.disclaimer}</p>
        </section>
        <section>
          <h2>{t.footer.sourcesTitle}</h2>
          <p>{t.footer.sources}</p>
        </section>
      </footer>
    </div>
  );
}
