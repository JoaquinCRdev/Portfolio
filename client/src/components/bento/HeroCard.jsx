import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowDownRight } from 'react-icons/fi';
import useSpotlight from '../../hooks/useSpotlight.js';
import { preloadRoute } from '../../router/routes.js';
import { accentColorForPath } from '../../theme/themes.js';

const TO = '/projects';

export default function HeroCard({ index }) {
  const { t } = useTranslation();
  const onPointerMove = useSpotlight();
  const preload = () => preloadRoute(TO);

  return (
    <Link
      to={TO}
      className="bento-card bento-card--link bento-card--projects hero-card"
      style={{ '--i': index, '--card-rgb': accentColorForPath(TO) }}
      aria-label={t('bento.projects.aria')}
      onPointerMove={onPointerMove}
      onPointerEnter={preload}
      onFocus={preload}
    >
      <span className="hero-card__dash" aria-hidden="true" />
      <span className="hero-card__title">
        <span>{t('bento.projects.line1')}</span>
        <span className="hero-card__accent">{t('bento.projects.line2')}</span>
      </span>
      <span className="hero-card__subtitle">{t('bento.projects.subtitle')}</span>
      <FiArrowDownRight className="hero-card__arrow" aria-hidden="true" />
    </Link>
  );
}