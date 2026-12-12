import { memo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowRight } from 'react-icons/fi';
import useSpotlight from '../../hooks/useSpotlight.js';
import { preloadRoute } from '../../router/routes.js';
import { accentColorForPath } from '../../theme/themes.js';

function NavCard({ id, to, labelKey, Icon, index }) {
  const { t } = useTranslation();
  const onPointerMove = useSpotlight();
  const preload = () => preloadRoute(to);

  return (
    <Link
      to={to}
      className={`bento-card bento-card--link bento-card--${id} nav-card`}
      // --card-rgb: color de la sección de destino, usado en el hover
      style={{ '--i': index, '--card-rgb': accentColorForPath(to) }}
      onPointerMove={onPointerMove}
      onPointerEnter={preload}
      onFocus={preload}
    >
      <span className="nav-card__icon" aria-hidden="true"><Icon /></span>
      <span className="nav-card__divider" aria-hidden="true" />
      <span className="nav-card__label">{t(labelKey)}</span>
      <span className="nav-card__line" aria-hidden="true" />
      <FiArrowRight className="nav-card__arrow" aria-hidden="true" />
    </Link>
  );
}

export default memo(NavCard);