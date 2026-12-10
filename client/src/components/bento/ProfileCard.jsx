import { useTranslation } from 'react-i18next';
import { FiDownload, FiMapPin } from 'react-icons/fi';
import profilePhoto from '/me.webp';
import { PROFILE } from '../../data/profile.js';

export default function ProfileCard({ index }) {
  const { t } = useTranslation();

  return (
    <article className="bento-card bento-card--profile profile-card" style={{ '--i': index }}>
      <div className="profile-card__photo">
        <img src={profilePhoto} alt={t('profile.photoAlt')} decoding="async" />
        <span className="profile-card__bracket profile-card__bracket--tr" aria-hidden="true" />
        <span className="profile-card__bracket profile-card__bracket--bl" aria-hidden="true" />
      </div>

      <div className="profile-card__info">
        <h2 className="profile-card__name">
          <span>{PROFILE.firstName}</span>
          <span>{PROFILE.lastName}</span>
        </h2>
        <p className="profile-card__role">{t('profile.role')}</p>

        <ul className="profile-card__meta">
          <li><FiMapPin aria-hidden="true" />{t('profile.location')}</li>
          <li><span className="profile-card__status" aria-hidden="true" />{t('profile.availability')}</li>
        </ul>

        <a className="profile-card__cv" href={PROFILE.cvUrl} download>
          <span className="profile-card__cv-content">
            <FiDownload aria-hidden="true" />
            <span className="profile-card__cv-label">{t('profile.downloadCv')}</span>
          </span>
        </a>
      </div>
    </article>
  );
}