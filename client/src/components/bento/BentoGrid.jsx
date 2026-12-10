import { NAV_CARDS } from '../../data/bento.js';
import HeroCard from './HeroCard.jsx';
import NavCard from './NavCard.jsx';
import ProfileCard from './ProfileCard.jsx';

export default function BentoGrid() {
  return (
    <div className="bento">
      <HeroCard index={0} />
      <ProfileCard index={1} />
      {NAV_CARDS.map((card, i) => (
        <NavCard key={card.id} {...card} index={i + 2} />
      ))}
    </div>
  );
}