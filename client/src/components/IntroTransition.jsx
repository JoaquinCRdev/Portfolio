import { useEffect, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

const INTRO_HOLD_MS = 3500;
const EXIT_DURATION_MS = 1050;

export default function IntroTransition({ onReveal, onComplete }) {
  const { t } = useTranslation();

  const [isLeaving, setIsLeaving] = useState(false);
  const rootRef = useRef(null);

  // Callbacks en refs: el efecto de timers corre una sola vez
  const revealRef = useRef(onReveal);
  const completeRef = useRef(onComplete);
  revealRef.current = onReveal;
  completeRef.current = onComplete;

  const doneRef = useRef(false);
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    completeRef.current();
  };

  // Bloqueo de scroll
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("intro-scroll-locked");
    return () => html.classList.remove("intro-scroll-locked");
  }, []);

  // Secuencia
  useEffect(() => {
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduced) {
      revealRef.current();
      finish();
      return undefined;
    }

    const leaveTimer = setTimeout(() => {
      setIsLeaving(true);
      revealRef.current();
    }, INTRO_HOLD_MS);

    // Fallback por si transitionend no se dispara
    const fallbackTimer = setTimeout(
      finish,
      INTRO_HOLD_MS + EXIT_DURATION_MS + 250,
    );

    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(fallbackTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTransitionEnd = (e) => {
    if (
      e.target === rootRef.current &&
      e.propertyName === "transform" &&
      isLeaving
    ) {
      finish();
    }
  };

  return (
    <section
      ref={rootRef}
      className={`intro-transition${isLeaving ? " intro-transition--leaving" : ""}`}
      aria-label={t("intro.aria")}
      onTransitionEnd={handleTransitionEnd}
    >
      <div className="intro-transition__atmosphere" aria-hidden="true" />

      <div className="intro-transition__content">
        <h1 className="intro-transition__headline">
          <span className="intro-transition__line intro-transition__line--one">
            {t("intro.line1")}
          </span>
          <span className="intro-transition__line intro-transition__line--accent">
            {t("intro.line2")}
          </span>
          <span className="intro-transition__line intro-transition__line--three">
            {t("intro.line3")}
          </span>
        </h1>

        <p className="intro-transition__supporting-copy">
          <span>{t("intro.copy1")}</span>
          <span>
            <Trans i18nKey="intro.copy2" components={{ em: <em /> }} />
          </span>
        </p>
      </div>

      <div className="intro-transition__edge" aria-hidden="true" />
    </section>
  );
}
