import { FiBriefcase, FiCode, FiMail, FiZap } from 'react-icons/fi';
import JourneyIcon from '../components/ui/JourneyIcon.jsx';

export const NAV_CARDS = [
  { id: 'about', to: '/about', labelKey: 'bento.about', Icon: FiCode },
  { id: 'skills', to: '/skills', labelKey: 'bento.skills', Icon: FiZap },
  { id: 'journey', to: '/journey', labelKey: 'bento.journey', Icon: JourneyIcon },
  { id: 'services', to: '/services', labelKey: 'bento.services', Icon: FiBriefcase },
  { id: 'contact', to: '/contact', labelKey: 'bento.contact', Icon: FiMail },
];