import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowLeft } from 'react-icons/fi';
import { PROFILE } from '../../data/profile.js';

export default function SectionShell({ section, className = '', children }) {
  const { t } = useTranslation();
  const title = t(`sections.${section}.title`);

  useEffect(() => {
    document.title = `${title} · ${PROFILE.firstName} ${PROFILE.lastName}`;
  }, [title]);

  return (
    <main className={`section-shell ${className}`.trim()}>
      <Link to="/" className="back-button" aria-label={t('common.back')}>
        <FiArrowLeft aria-hidden="true" />
        <span>{t('common.back')}</span>
      </Link>

      <div className="section-shell__content">{children}</div>
    </main>
  );
}