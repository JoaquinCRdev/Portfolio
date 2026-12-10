import { useTranslation } from 'react-i18next';
import BentoGrid from '../components/bento/BentoGrid.jsx';

export default function Home({ isRevealed }) {
  const { t } = useTranslation();

  return (
    <main
      className={`portfolio-bento${isRevealed ? ' portfolio-bento--revealed' : ''}`}
      aria-label={t('home.aria')}
      aria-hidden={!isRevealed}
    >
      <div className="portfolio-bento__inner">
        <BentoGrid />
      </div>
    </main>
  );
}