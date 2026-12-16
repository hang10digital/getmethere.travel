import { commonsThumb } from './city-photos';

/**
 * Cover photos for the Ask AI "Points how-to" / tool cards that point at a page rather than an article
 * (the articles carry their own covers). One photo, one place: every file here is used only here
 * (npm run check:covers). Keyed by the page path without its query.
 */
const COVERS: Record<string, { file: string; path: string }> = {
  '/rewards/sweet-spots': { file: 'Qatar Airways Boeing 777-200LR Business Class cabin Beltyukov.jpg', path: '6/67' }, // Alex Beltyukov, CC BY-SA 3.0
  '/rewards/bonuses': { file: 'Open Pink Gifft Box with White Ribbon.JPG', path: '5/57' }, // Jpquidores, CC BY-SA 3.0
  '/rewards/transfers': { file: 'Passport and AirFrance Boarding Pass (53928563481).jpg', path: 'f/f4' }, // Tony Webster, CC BY-SA 2.0
  '/rewards/tools/transfers': { file: 'ROC Passport and China Airlines Taipei-Okinawa boarding passes 20110415.jpg', path: 'd/d8' }, // ahead4220, CC BY-SA 2.0
  '/rewards/cards': { file: 'MTA Launches OMNY.jpg', path: '5/5b' }, // MTA, CC BY 2.0
  '/rewards/airlines': { file: 'United airplane tail fin and logo.jpg', path: '6/65' }, // Runner1928, CC BY-SA 4.0
  '/rewards/hotels': { file: 'JR Central Towers Marriott Associa Hotel Lobby 2014.jpg', path: 'c/ca' }, // Wpcpey, CC BY-SA 4.0
  '/how-to/currency': { file: 'Euro Series Banknotes (2019).jpg', path: '0/0b' }, // PawełMM, CC BY-SA 3.0
  '/resources/tools/weather': { file: 'Dusk Sunset Sky.jpg', path: 'b/b1' }, // CC0
  '/resources/tools/trip-cost': { file: 'Czk- coins and banknotes.JPG', path: '3/34' }, // Erictorres-2002, CC BY-SA 3.0
};

/** The cover for a how-to card's page, or undefined (the article's own cover, or the gradient). */
export const howtoPageCover = (path: string, width = 960): string | undefined => {
  const c = COVERS[path.split('?')[0]];
  return c ? commonsThumb(c.file, c.path, width) : undefined;
};
