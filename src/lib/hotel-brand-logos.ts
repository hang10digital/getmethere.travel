/**
 * Logos for the hotel groups and their brands, checked by eye in December 2026. Two sources, like the
 * wallet's program logos (wallet-art.ts):
 * - Wikimedia Commons wordmarks (C/U below), served from upload.wikimedia.org.
 * - The brand site's own icon through Google's favicon service (F), only where the brand's site has
 *   its own icon rather than the parent group's (Marriott, Hyatt, Wyndham and Choice brand sites
 *   mostly show the parent's, so those brands use a Commons wordmark or a monogram instead).
 * The marks are their owners' trademarks, used only to name the brand. A brand with no logo here, or
 * whose logo fails to load, shows a monogram in the group's colour.
 */

/** A Commons SVG or large PNG, as a 500px PNG thumbnail. `path` is "4/44/Marriott_Logo.svg". */
export const C = (path: string) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/500px-${path.split('/').pop()}${path.endsWith('.svg') ? '.png' : ''}`;
/** A small Commons PNG, as is. */
const U = (path: string) => `https://upload.wikimedia.org/wikipedia/commons/${path}`;
/** The site's own icon. */
export const F = (domain: string) => `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;

/** Group id → logo. */
export const GROUP_LOGOS: Record<string, string> = {
  'four-seasons': F('fourseasons.com'),
  'mandarin-oriental': F('mandarinoriental.com'),
  aman: F('aman.com'),
  rosewood: F('rosewood.com'),
  peninsula: F('peninsula.com'),
  'shangri-la': F('shangri-la.com'),
  belmond: F('belmond.com'),
  kempinski: F('kempinski.com'),
  jumeirah: F('jumeirah.com'),
  minor: F('minorhotels.com'),
  melia: C('4/42/Meli%C3%A1_2011_logo.svg'),
  marriott: C('4/44/Marriott_Logo.svg'),
  hilton: F('hilton.com'),
  hyatt: C('9/91/Hyatt_Logo.svg'),
  ihg: F('ihg.com'),
  accor: F('group.accor.com'),
  radisson: C('c/c1/Radisson_logo.svg'),
  wyndham: C('f/fa/Wyndham_Hotels_%26_Resorts_logo.svg'),
  choice: C('e/e1/Choice_Hotels_logo.svg'),
  'best-western': F('bestwestern.com'),
  omni: F('omnihotels.com'),
};

/** Group id → colour for its monograms. */
export const GROUP_COLORS: Record<string, string> = {
  'four-seasons': '#3B3B3B', 'mandarin-oriental': '#4A3C3A', aman: '#8C7B66', rosewood: '#2F3B2F', peninsula: '#1A1A1A',
  'shangri-la': '#B08D57', belmond: '#111111', kempinski: '#0E1B3D', jumeirah: '#3A3A3A', minor: '#13233F', melia: '#222222',
  marriott: '#A70023', hilton: '#104C97', hyatt: '#1C3F75', ihg: '#2E6B3A', accor: '#1E1852', radisson: '#4A4A4A',
  wyndham: '#0066B3', choice: '#E36F1E', 'best-western': '#003C7E', omni: '#1F1F1F',
};

/** Brand name (as in hotel-brand-data.ts) → logo. */
export const BRAND_LOGOS: Record<string, string> = {
  // Aman, Rosewood, Shangri-La, Belmond, Jumeirah
  Aman: F('aman.com'),
  Janu: F('janu.com'),
  Rosewood: F('rosewood.com'),
  'Shangri-La': F('shangri-la.com'),
  Kerry: F('kerryhotels.com'),
  JEN: F('hoteljen.com'),
  Belmond: F('belmond.com'),
  Jumeirah: F('jumeirah.com'),
  // Minor
  Anantara: F('anantara.com'),
  'NH Collection': F('nh-collection.com'),
  'NH Hotels': F('nh-hotels.com'),
  Tivoli: U('1/1f/Tivoli_logo.png'),
  Avani: F('avanihotels.com'),
  nhow: F('nhow-hotels.com'),
  Oaks: F('oakshotels.com'),
  // Meliá
  'Meliá': C('4/42/Meli%C3%A1_2011_logo.svg'),
  // Marriott
  'The Ritz-Carlton': F('ritzcarlton.com'),
  'St. Regis': F('stregis.com'),
  'W Hotels': F('whotels.com'),
  EDITION: F('editionhotels.com'),
  Westin: C('8/87/Westin_Hotels_%26_Resorts_logo.svg'),
  'Marriott Hotels': C('b/b3/Marriott_hotels_logo14.svg'),
  Sheraton: C('5/59/Sheraton_%281%29.svg'),
  'Le Méridien': C('6/6a/LeMeridien.svg'),
  Renaissance: C('4/4e/RenaissanceHotelsNew.svg'),
  'Four Points': C('6/6c/Four_Points_Logo_neu.svg'),
  'Delta Hotels': C('7/72/Delta_Hotels_logo.svg'),
  'AC Hotels': C('b/bf/ACHotels.svg'),
  citizenM: U('a/a6/CitizenM_logo_transparent.png'),
  Element: C('1/16/Element_inspired_by_westin_Logo.svg'),
  'Residence Inn': C('d/db/Residence_Inn_logo.svg'),
  'SpringHill Suites': C('f/fe/SpringHill_Suites_logo.svg'),
  'TownePlace Suites': C('e/e6/TownePlace_Suites_logo.svg'),
  'Autograph Collection': F('autographcollection.com'),
  Courtyard: C('3/34/Courtyard_by_Marriott_logo.svg'),
  Aloft: C('1/14/Aloft_Hotels_logo.svg'),
  Moxy: C('0/0e/Moxy_Hotels_logo.svg'),
  Fairfield: U('7/79/Fairfield_by_Marriott_logo.png'),
  // Hilton
  'Waldorf Astoria': F('waldorfastoria.com'),
  Conrad: F('conradhotels.com'),
  LXR: F('lxrhotels.com'),
  Hilton: F('hilton.com'),
  'Curio Collection': U('3/32/Curio_Collection_logo.png'),
  Canopy: F('canopybyhilton.com'),
  'Tapestry Collection': F('tapestrycollection.com'),
  DoubleTree: F('doubletree.com'),
  'Embassy Suites': F('embassysuites.com'),
  Hampton: F('hamptoninn.com'),
  'Homewood Suites': F('homewoodsuites.com'),
  Spark: F('sparkbyhilton.com'),
  'Hilton Garden Inn': U('4/44/HGI-Logo-Color_HR.png'),
  'Home2 Suites': C('c/c2/Home2_Suites_by_Hilton_logo.svg'),
  Tru: C('e/e2/Tru_by_Hilton_logo.svg'),
  // Hyatt
  Alila: C('1/1b/Alila_Hotels_and_Resorts_logo.svg'),
  'Grand Hyatt': C('7/7a/Grand_Hyatt_logo.svg'),
  'Hyatt Place': C('c/ce/Hyatt_Place_logo.svg'),
  // IHG
  'Six Senses': F('sixsenses.com'),
  Regent: F('regenthotels.com'),
  InterContinental: F('intercontinental.com'),
  Kimpton: F('kimptonhotels.com'),
  'Hotel Indigo': F('hotelindigo.com'),
  voco: F('vocohotels.com'),
  'Crowne Plaza': C('8/80/Crowne_Plaza_logo.svg'),
  'Holiday Inn': F('holidayinn.com'),
  'Holiday Inn Express': F('hiexpress.com'),
  'Staybridge Suites': C('c/c8/Staybridge_Suites_logo.svg'),
  // Accor
  Raffles: F('raffles.com'),
  Fairmont: C('0/0b/Fairmont_Logo.svg'),
  Sofitel: C('6/6a/Sofitel_logo.svg'),
  MGallery: F('mgallery.com'),
  Pullman: F('pullmanhotels.com'),
  'Swissôtel': F('swissotel.com'),
  'Mövenpick': C('5/53/M%C3%B6venpick_Logo.svg'),
  Novotel: F('novotel.com'),
  Mercure: F('mercure.com'),
  ibis: F('ibis.com'),
  '25hours': F('25hours-hotels.com'),
  Rixos: F('rixos.com'),
  // Radisson
  'Radisson Collection': C('d/dd/Radisson_Collection_logo.svg'),
  'Radisson Blu': C('e/ef/Radisson_Blu_logo.svg'),
  Radisson: C('c/c1/Radisson_logo.svg'),
  'Radisson RED': C('2/27/Radisson_Red_logo.svg'),
  'Park Plaza': C('7/76/Park_Plaza_logo.svg'),
  'Park Inn': C('b/b7/Park_Inn_by_Radisson_logo.svg'),
  // Wyndham
  Wyndham: C('f/fa/Wyndham_Hotels_%26_Resorts_logo.svg'),
  Ramada: C('e/e0/Ramada_Worldwide_logo.svg'),
  'Days Inn': C('d/de/Days-inn-1.svg'),
  'Super 8': C('8/83/Super_8.svg'),
  Microtel: C('7/7c/Microtel.svg'),
  // Choice
  Cambria: C('b/b8/Cambria_new_logo.jpg'),
  'Sleep Inn': C('0/0d/Sleep_in_2019.svg'),
  'Quality Inn': U('1/19/Quality_Inn_Logo.png'),
  Clarion: C('2/21/Clarion_Logo.png'),
  'Country Inn & Suites': C('3/30/Country_Inn_%26_Suites_Radisson_logo.svg'),
  // Added Dec 2026: brands whose own site has its own icon (the rest still use a monogram)
  'Burj Al Arab': F('burj-al-arab.com'),
  'JW Marriott': F('jwmarriott.com'),
  'Tribute Portfolio': F('tributeportfolio.com'),
  'Design Hotels': F('designhotels.com'),
  Motto: F('mottobyhilton.com'),
  Graduate: F('graduatehotels.com'),
  'Gaylord Hotels': F('gaylordhotels.com'),
  'EVEN Hotels': F('evenhotels.com'),
  avid: F('avidhotels.com'),
  Garner: F('garnerhotels.com'),
  'Atwell Suites': F('atwellsuites.com'),
  'Candlewood Suites': F('candlewoodsuites.com'),
  // Best Western
  WorldHotels: C('5/57/WorldHotels_logo.svg'),
  'Best Western': F('bestwestern.com'),
  Aiden: F('aidenhotels.com'),
};
