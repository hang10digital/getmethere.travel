import type { CuratedCover } from './city-covers-data';

/**
 * A hand-picked cover for each country with a written guide: a landscape or sight the country is known for
 * that is NOT one of its cities' covers (one photo, one place: Japan shows Mount Fuji, Tokyo keeps Tokyo
 * Tower). Freely licensed Wikimedia Commons files, credited on the page. Keys are ISO codes.
 * Every country has one: the first ten were picked with their written guides; the rest (December 2026) are each
 * country's best-known sight or landscape (South Africa and Antarctica added 2026-12-17, when every country was listed), found through Wikidata (World Heritage Sites by fame, or the sight
 * named by hand) and Commons search, and checked by eye. A country without a pick would show its flag instead.
 * Check with: npm run check:covers.
 */
export const COUNTRY_COVERS: Record<string, CuratedCover> = {
  JP: { file: "12-Chureito-pagoda-and-Mount-Fuji-Japan (29677439878).jpg", path: '7/71', artist: "Dang Son", license: 'CC0' },
  MX: { file: "Chichen Itza Castillo y Plataforma de Jaguares y Aguilas.jpg", path: 'd/d3', artist: "Álvaro de la Paz Franco", license: 'CC0' },
  GB: { file: "Old Man of Storr, Isle of Skye, Scotland - Diliff.jpg", path: 'e/e8', artist: "Diliff", license: 'CC BY-SA 3.0' },
  PT: { file: "Vallée du Douro - vignoble de porto.JPG", path: '1/1e', artist: "PRA", license: 'CC BY 3.0' },
  IT: { file: "Cypress avenue at Via Cassia in Val d'Orcia.jpg", path: '7/73', artist: "Enrico Pighetti", license: 'CC BY 2.0' },
  FR: { file: "Mont St Michel at sunrise.jpg", path: '0/0d', artist: "Lynx1211", license: 'CC BY-SA 4.0' },
  ES: { file: "Ronda Spain Puente-Nuevo-de-Ronda-01.jpg", path: 'f/f9', artist: "CEphoto, Uwe Aranas", license: 'CC BY-SA 3.0' },
  ZA: { file: "Blyde River Canyon, Mpumalanga, South Africa (20328002030).jpg", path: 'd/d2', artist: "South African Tourism", license: 'CC BY 2.0' },
  AQ: { file: "00 2322 Antarctica - Lemaire Channel.jpg", path: 'f/f6', artist: "W. Bulach", license: 'CC BY-SA 4.0' },
  AU: { file: "Uluru at Sunset in November 2018.jpg", path: 'd/d6', artist: "Riley Boughton", license: 'CC BY-SA 4.0' },
  GR: { file: "Roussanou Monastery, Meteora.jpg", path: 'd/de', artist: "Bernard Gagnon", license: 'CC BY-SA 4.0' },
  CA: { file: "Peyto Lake-Banff NP-Canada.jpg", path: '9/91', artist: "Tobias Alt", license: 'CC BY-SA 4.0' },
  AD: { file: "Pyrenees in Andorra (5).jpg", path: '0/0f', artist: "Krzysztof Golik", license: 'CC BY-SA 4.0' }, // Pyrenees in Andorra
  AE: { file: "Dubai skyline 2015 (crop).jpg", path: '4/43', artist: "Tim.Reckmann", license: 'CC BY-SA 3.0' }, // Burj Khalifa
  AF: { file: "Françoise Foliot - Afghanistan 152.jpg", path: 'e/ea', artist: "Françoise Foliot", license: 'CC BY-SA 4.0' }, // Shahr-e Zuhak, Bamyan
  AG: { file: "Shirley Heights - Antigua.jpg", path: '7/78', artist: "Tomhennigan", license: 'Public domain' }, // Antigua Naval Dockyard and Related Archaeological Sites
  AL: { file: "Beach in Pogradec.jpg", path: '5/5e', artist: "Pudelek", license: 'CC BY-SA 3.0' }, // Natural and Cultural Heritage of the Ohrid region
  AM: { file: "Monasterio Khor Virap, Armenia, 2016-10-01, DD 25.jpg", path: '6/6e', artist: "Diego Delso", license: 'CC BY-SA 4.0' }, // Khor Virap
  AO: { file: "Kalandula Falls C.jpg", path: 'b/b5', artist: "Zorglub", license: 'CC BY-SA 3.0' }, // Kalandula Falls
  AR: { file: "Fitz Roy 2.jpg", path: '7/7a', artist: "Prissantenbär", license: 'Public domain' }, // Monte Fitz Roy
  AT: { file: "Wien - Schloss Schönbrunn.JPG", path: 'c/c9', artist: "C.Stadler/Bwag", license: 'CC BY-SA 4.0' }, // Schönbrunn Palace
  AW: { file: "Mangrove tree (Conocarpus erectus) at Eagle Beach, Aruba 2019.jpg", path: 'd/d3', artist: "SIryn", license: 'CC BY-SA 4.0' }, // Divi tree, Eagle Beach
  AZ: { file: "Palace of Shaki Khans (Şəki xan sarayı).jpg", path: '5/52', artist: "Petar Milošević", license: 'CC BY-SA 4.0' }, // Palace of Shaki Khans
  BA: { file: "Mostar Old Town Panorama 2007.jpg", path: 'd/d7', artist: "Ramirez", license: 'CC BY-SA 4.0' }, // Stari Most
  BB: { file: "Bathsheba, Barbados 08.jpg", path: '1/1d', artist: "Postdlf", license: 'CC BY-SA 3.0' }, // Bathsheba, Barbados
  BD: { file: "পাহাড়পুর বৌদ্ধ বিহার 22.jpg", path: 'a/a3', artist: "Abdulmominbd", license: 'CC BY-SA 4.0' }, // 
  BE: { file: "Brusel Grand-Place radnice 1a.jpg", path: '2/22', artist: "VitVit", license: 'CC BY-SA 4.0' }, // Grand-Place
  BF: { file: "Tiebele village in Burkina Faso 02.jpg", path: 'a/ac', artist: "Alexander Leisser", license: 'CC BY-SA 4.0' }, // Royal Court of Tiébélé
  BG: { file: "Rila Monastery, August 2013.jpg", path: '4/46', artist: "Raggatt2000", license: 'CC BY-SA 3.0' }, // Rila Monastery
  BH: { file: "Bahrain Fort 7.jpg", path: '5/56', artist: "Peter", license: 'CC BY 2.0' }, // Bahrain Fort
  BI: { file: "Lake Tanganyika.jpg", path: '6/61', artist: "Orrling", license: 'CC BY-SA 3.0' }, // Lake Tanganyika
  BJ: { file: "Ganvie2.jpg", path: 'e/e9', artist: "Manu25 at French Wikipedia", license: 'CC BY-SA 3.0' }, // Ganvie
  BM: { file: "Horseshoebay.Bermuda.JPG", path: '1/1c', artist: "Ekem", license: 'CC BY-SA 3.0' }, // Horseshoe Bay Beach
  BN: { file: "Sultan Omar Ali Saifuddin Mosque 02.jpg", path: '5/59', artist: "sam garza", license: 'CC BY 2.0' }, // Omar Ali Saifuddien Mosque
  BO: { file: "Isla Taquile, 2023 (038).jpg", path: '0/01', artist: "Draceane", license: 'CC BY-SA 4.0' }, // Lake Titicaca
  BR: { file: "Redentor Over Clouds 1.jpg", path: '1/1b', artist: "Donatas Dabravolskas", license: 'CC BY-SA 4.0' }, // Christ the Redeemer
  BS: { file: "Tropic of Cancer, Little Exuma, Bahamas - 26826892000.jpg", path: '8/8c', artist: "Venture Minimalists", license: 'Public domain' }, // Exuma
  BT: { file: "Punakha - 55396866020.jpg", path: '2/2e', artist: "xiquinhosilva", license: 'CC BY 4.0' }, // Punakha Dzong
  BW: { file: "Okavango11.jpg", path: '6/61', artist: "Teo Gómez", license: 'Public domain' }, // Okavango Delta
  BY: { file: "Mir Castle 2018.jpg", path: '6/65', artist: "Sergey Sebelev", license: 'CC BY-SA 4.0' }, // Mir Castle Complex
  BZ: { file: "Laughing Bird Caye panorama.jpg", path: '4/43', artist: "Kaldari", license: 'CC0' }, // Laughing Bird Caye
  CD: { file: "Virunga 01.jpg", path: '0/07', artist: "Ad Meskens", license: 'CC BY-SA 3.0' }, // Virunga National Park
  CF: { file: "Manovo.jpg", path: '3/34', artist: "Garoa larrañeta", license: 'CC BY-SA 4.0' }, // Manovo-Gounda St. Floris National Park
  CG: { file: "Primage2.jpg", path: '1/18', artist: "Leighcn", license: 'CC BY-SA 4.0' }, // Odzala-Kokoua National Park
  CH: { file: "Castle of Chillon N.jpg", path: '6/61', artist: "Zacharie Grossen", license: 'CC BY-SA 3.0' }, // Chillon Castle
  CI: { file: "Basilique notre Dame de la Paix de Yamoussoukro 16.jpg", path: 'd/dc', artist: "Didierwiki", license: 'CC0' }, // Basilica of Our Lady of Peace of Yamoussoukro
  CK: { file: "Aitutaki from top 2006.jpg", path: '5/51', artist: "Mr Bullitt", license: 'CC BY 2.5' }, // Aitutaki
  CL: { file: "00 126 2685 Vulcano Osorno Chile.jpg", path: 'f/f2', artist: "W. Bulach", license: 'CC BY-SA 4.0' }, // Osorno (volcano)
  CM: { file: "Le Char des Dieux - Fako Mountain - Mount Cameroon National Park - Région du Sud-ouest.jpg", path: '8/86', artist: "Eric Joel MAMA NKE", license: 'CC BY-SA 4.0' }, // Mount Cameroon
  CN: { file: "Badaling China Great-Wall-of-China-06.jpg", path: '4/4f', artist: "CEphoto, Uwe Aranas", license: 'CC BY-SA 3.0' }, // Great Wall of China
  CO: { file: "Cascadas Manto de La Virgen - Caño Cristales - La Macarena - Meta - Colombia.jpg", path: 'e/e7', artist: "Gicaman", license: 'CC BY-SA 4.0' }, // Caño Cristales
  CR: { file: "הפארק הלאומי מנואל אנטוניו קוסטה ריקה חוף הים 07.jpg", path: '0/0a', artist: "Hanay", license: 'CC BY-SA 4.0' }, // Manuel Antonio National Park
  CU: { file: "Viñales Valley.jpg", path: 'c/ca', artist: "Severin.stalder", license: 'CC BY-SA 3.0' }, // Viñales Valley
  CV: { file: "Cidade Velha-Bord de mer (2).jpg", path: '1/18', artist: "Ji-Elle", license: 'CC BY-SA 3.0' }, // Cidade Velha
  CW: { file: "Handelskade Willemstad.jpg", path: '6/64', artist: "Rodry 1", license: 'CC BY-SA 3.0' }, // Historic Area of Willemstad, Inner City and Harbour, Curaçao
  CY: { file: "Roca de Afrodita, Chipre, 2021-12-10, DD 65.jpg", path: '9/9a', artist: "Diego Delso", license: 'CC BY-SA 4.0' }, // Petra tou Romiou
  CZ: { file: "Castello (9572386406).jpg", path: 'e/ee', artist: "szerenka", license: 'CC BY-SA 2.0' }, // Český Krumlov Castle
  DE: { file: "Neuschwanstein Castle 2024-02.jpg", path: '3/3c', artist: "Wilfredo Rodríguez", license: 'CC0' }, // Neuschwanstein Castle
  DJ: { file: "Lake Assal 1-Djibouti.jpg", path: '3/3a', artist: "Fishercd", license: 'Public domain' }, // Lake Assal (Djibouti)
  DK: { file: "Kronborg April 2026 06.jpg", path: '5/59', artist: "ArildV", license: 'CC BY-SA 4.0' }, // Kronborg
  DM: { file: "Valley of desolation.jpg", path: '0/0b', artist: "Nelro", license: 'Public domain' }, // Morne Trois Pitons National Park
  DO: { file: "Saona-playa.JPG", path: 'e/eb', artist: "Mihai mad", license: 'CC BY-SA 3.0' }, // Saona Island
  DZ: { file: "Tassili Desert Algeria.jpg", path: 'f/fd', artist: "magharebia", license: 'CC BY 2.0' }, // Tassili n'Ajjer
  EC: { file: "Panorama quilotoa crater lake ecuador.jpg", path: '2/29', artist: "Annom", license: 'Public domain' }, // Quilotoa
  EE: { file: "Old Town of Tallinn, Tallinn, Estonia - panoramio (58).jpg", path: 'e/ed', artist: "Ben Bender", license: 'CC BY-SA 3.0' }, // Tallinn Old Town
  EG: { file: "Pyramids of the Giza Necropolis.jpg", path: '9/96', artist: "KennyOMG", license: 'CC BY-SA 4.0' }, // Giza pyramid complex
  ER: { file: "Fiat tagliero, 08.JPG", path: '4/45', artist: "sailko", license: 'CC BY-SA 3.0' }, // Fiat Tagliero Building
  ET: { file: "Simienské hory.jpg", path: 'c/ce', artist: "Ondřej Žváček", license: 'CC BY 2.5' }, // Simien Mountains National Park
  FI: { file: "Suomenlinna.jpg", path: 'd/da', artist: "Michal Pise, Michal.Pise", license: 'CC BY 2.0' }, // Suomenlinna
  FJ: { file: "Mamanuca Islands - panoramio (1).jpg", path: '8/89', artist: "ogwen", license: 'CC BY-SA 3.0' }, // Mamanuca Islands
  FM: { file: "Nan madol.jpg", path: 'c/c3', artist: "NOAA", license: 'Public domain' }, // Nan Madol
  FO: { file: "Gásadalur (51256491640).jpg", path: 'd/d0', artist: "Mike Maguire", license: 'CC BY 2.0' }, // Gásadalur
  GA: { file: "Gabon Loango National Park Elephant with offspring.jpeg", path: 'd/d4', artist: "Kurt Dundy", license: 'CC BY 3.0' }, // Loango National Park
  GD: { file: "St. George's Inner Harbour.JPG", path: 'e/e0', artist: "dpursoo", license: 'CC BY-SA 3.0' }, // St. George’s
  GE: { file: "Gergeti Trinity Church and Mt. Kazbeg 01.jpg", path: '8/8a', artist: "Braveheart", license: 'CC BY-SA 4.0' }, // Gergeti Trinity Church
  GF: { file: "ILES et BAGNE 037.JPG", path: '9/90', artist: "davric", license: 'Public domain' }, // Îles du Salut
  GH: { file: "Cape Coast Castle, Cape Coast, Ghana.JPG", path: 'a/a0', artist: "Rjruiziii", license: 'CC BY-SA 3.0' }, // Cape Coast Castle
  GI: { file: "Rock-of-Gibraltar-2011.jpg", path: '8/8e', artist: "Acediscovery", license: 'CC BY 4.0' }, // Rock of Gibraltar
  GL: { file: "Greenland Ilulissat1.jpg", path: '7/74', artist: "", license: 'CC BY-SA 3.0' }, // Ilulissat Icefjord
  GM: { file: "Wassu stone circle.jpg", path: '8/84', artist: "Ikiwaner", license: 'CC BY-SA 3.0' }, // Wassu Stone Circles
  GN: { file: "Mount Nimba Strict Nature Reserve-123989.jpg", path: '4/44', artist: "Guy Debonnet", license: 'CC BY-SA 3.0 igo' }, // Mount Nimba Strict Nature Reserve
  GP: { file: "Guadeloupe 114 - Sommet de la Soufrière 1467m - Guadeloupe.jpg", path: 'e/e9', artist: "No machine-readable author provided. Ofol assumed (based on", license: 'CC BY 2.5' }, // La Grande Soufrière
  GQ: { file: "Pico Basilé.jpg", path: '1/15', artist: "Serge Moons", license: 'CC BY-SA 3.0' }, // Pico Basilé
  GT: { file: "Tikal 3.jpg", path: '7/75', artist: "Mundo Maya", license: 'CC BY-SA 4.0' }, // Tikal
  GU: { file: "Two Lovers Point 2025.jpg", path: '5/58', artist: "Gage Skidmore", license: 'CC BY-SA 4.0' }, // Two Lovers Point
  GW: { file: "Rubane.jpg", path: 'e/e6', artist: "Mooonswimmer", license: 'CC BY-SA 4.0' }, // Bijagós Islands
  GY: { file: "Kaieteur Falls Guyana (2) 2007.jpg", path: 'e/e6', artist: "Bill Cameron", license: 'CC BY-SA 3.0' }, // Kaieteur Falls
  HK: { file: "Tian Tan Buddha by Beria.jpg", path: '1/13', artist: "Béria Lima de Rodríguez", license: 'CC BY-SA 3.0' }, // Tian Tan Buddha
  HN: { file: "Rio platano.jpg", path: 'c/c6', artist: "Hjvannes", license: 'CC BY-SA 3.0' }, // Río Plátano Biosphere Reserve
  HR: { file: "Plitvice Lakes National Park (2).jpg", path: '9/9d', artist: "Pablo BM", license: 'CC BY 2.0' }, // Plitvice Lakes National Park
  HT: { file: "Citadelle Laferrière Aerial View.jpg", path: 'd/d4', artist: "SPC Gibran Torres, United States Army", license: 'Public domain' }, // Citadelle Laferrière
  HU: { file: "20190502 Zamek w Budapeszcie 0647 1862 DxO.jpg", path: '3/35', artist: "Jakub Hałun", license: 'CC BY-SA 4.0' }, // Buda Castle
  ID: { file: "Mount Bromo closeup on sunrise 2.jpg", path: '8/8b', artist: "Hugo van den Bos", license: 'CC BY 2.0' }, // Mount Bromo
  IE: { file: "Ireland Cliffs of Moher BW 2025-09-11 14-27-51.jpg", path: '1/13', artist: "Berthold Werner", license: 'CC BY-SA 4.0' }, // Cliffs of Moher
  IL: { file: "ISR-2016-Masada-View from cablecar 01.jpg", path: '7/75', artist: "Godot13", license: 'CC BY-SA 4.0' }, // Masada
  IN: { file: "Taj Mahal (Edited).jpeg", path: '1/1d', artist: "Yann; edited by Jim Carter", license: 'CC BY-SA 4.0' }, // Taj Mahal
  IQ: { file: "Ancient ziggurat at Ali Air Base Iraq 2005.jpg", path: '9/93', artist: "Hardnfast", license: 'CC BY 3.0' }, // Ziggurat of Ur
  IR: { file: "Naghshe Jahan Square Isfahan modified2.jpg", path: 'f/f6', artist: "Arad Mojtahedi", license: 'CC BY-SA 3.0' }, // Naqsh-e Jahan Square
  IS: { file: "Skogafoss-02-2018-gje.jpg", path: '3/3b', artist: "Gerd Eichmann", license: 'CC BY-SA 4.0' }, // Skógafoss
  JM: { file: "Dunns River Falls climb.JPG", path: '4/41', artist: "Breakyunit", license: 'CC BY-SA 3.0' }, // Dunn's River Falls
  JO: { file: "Al-Khazneh (The Treasury) 2, Petra, Jordan.jpg", path: '4/40', artist: "Vyacheslav Argenberg", license: 'CC BY 4.0' }, // Petra
  KE: { file: "Mount kenya.JPG", path: '2/25', artist: "Ruud Zwart", license: 'CC BY-SA 2.5 nl' }, // Mount Kenya
  KG: { file: "Ала-Арча сверху (1).jpg", path: '6/69', artist: "Nikolai Bulykin", license: 'CC BY-SA 4.0' }, // Ala Archa
  KH: { file: "03 Prasat Preah Vihear-nX-06478.jpg", path: 'f/ff', artist: "PsamatheM", license: 'CC BY-SA 4.0' }, // Preah Vihear Temple
  KI: { file: "South Tarawa from the air.jpg", path: 'b/b5', artist: "Photo taken by Government of Kiribati employee in the", license: 'CC BY 3.0' }, // South Tarawa
  KM: { file: "Old harbour Moroni Comoros.jpg", path: '0/06', artist: "Radosław Botev", license: 'CC BY 3.0 pl' }, // Moroni old harbour
  KN: { file: "Karibik, St. Kitts - Brimstone Hill Fortress National Park - UNESCO World Heritage Site - panoramio (1).jpg", path: '2/29', artist: "giggel", license: 'CC BY 3.0' }, // Brimstone Hill Fortress National Park
  KP: { file: "Juche Tower from the other side of Taedong river.jpg", path: '9/9c', artist: "David Clayton Ellsworth", license: 'CC BY-SA 4.0' }, // Juche Tower
  KR: { file: "Geungnakjeon, Bulguksa 01.jpg", path: '5/51', artist: "Bernard Gagnon", license: 'CC0' }, // Bulguksa
  KW: { file: "Kuwait towers.jpg", path: 'd/df', artist: "Mikael Lindmark", license: 'CC BY-SA 2.5 se' }, // Kuwait Towers
  KY: { file: "Resorts on Seven Mile Beach, Grand Cayman.jpg", path: 'd/df', artist: "RoadTripWarrior", license: 'CC BY-SA 3.0' }, // Seven Mile Beach (Grand Cayman)
  KZ: { file: "Charyn Canyon, Kazakhstan 03.jpg", path: 'b/b0', artist: "Bgag", license: 'CC0' }, // Charyn Canyon
  LA: { file: "Kuang Si Falls and a turquoise water pool in Luang Prabang province Laos.jpg", path: '0/05', artist: "Basile Morin", license: 'CC BY-SA 4.0' }, // Kuang Si Falls
  LB: { file: "Temple of Bacchus.jpg", path: '0/0a', artist: "Saadedine AL SAIDI", license: 'CC BY-SA 4.0' }, // Baalbek
  LC: { file: "Pitonpair.JPG", path: 'a/ac', artist: "", license: 'CC BY-SA 3.0' }, // Pitons (Saint Lucia)
  LI: { file: "Château de Vaduz - 2022.jpg", path: 'b/b2', artist: "Christian David", license: 'CC BY-SA 4.0' }, // Vaduz Castle
  LK: { file: "Sigiriya.jpg", path: 'c/c7', artist: "Bernard Gagnon", license: 'CC BY-SA 3.0' }, // Sigiriya
  LR: { file: "Zwergflusspferd - Pygmy Hippopotamus - Hexaprotodon liberiensis.jpg", path: '4/48', artist: "Raimond Spekking", license: 'CC BY-SA 4.0' }, // Sapo National Park
  LS: { file: "Maletsunyanefalls.JPG", path: '8/8d', artist: "BagelBelt", license: 'Public domain' }, // Maletsunyane Falls
  LT: { file: "Trakai Island Castle, 2007.jpg", path: 'e/e6', artist: "Ana", license: 'CC BY-SA 2.0' }, // Trakai Island Castle
  LU: { file: "Burg Vianden 2009.jpg", path: '0/0f', artist: "Roland Struwe", license: 'CC BY-SA 3.0 de' }, // Vianden Castle
  LV: { file: "Riga (33844464828).jpg", path: '2/2f', artist: "Jorge Franganillo", license: 'CC BY 2.0' }, // Vecrīga
  LY: { file: "Leptis Magna (29) (8288918733).jpg", path: '3/33', artist: "joepyrek", license: 'CC BY-SA 2.0' }, // Leptis Magna
  MA: { file: "Ait Ben Haddou 3.jpg", path: '1/1f', artist: "Wonker", license: 'CC BY 2.0' }, // Aït Benhaddou
  MC: { file: "Le casino de Monte-Carlo.JPG", path: 'f/f3', artist: "Fruitpunchline", license: 'CC BY-SA 4.0' }, // Monte Carlo Casino
  MD: { file: "Orhei Vechi 08.JPG", path: 'a/af', artist: "Julian Nyča", license: 'CC BY-SA 4.0' }, // Orheiul Vechi
  ME: { file: "Sveti Stefan (06).jpg", path: '4/48', artist: "Marcin Konsek", license: 'CC BY-SA 4.0' }, // Sveti Stefan
  MG: { file: "Baobab Avenue Morondava Madagascar - panoramio.jpg", path: 'e/e4', artist: "Hiroki Ogawa", license: 'CC BY 3.0' }, // Avenue of the Baobabs
  MH: { file: "Marshall Islands (9811274503).jpg", path: 'b/b1', artist: "Keith Polya", license: 'CC BY 2.0' }, // Marshall Islands atoll
  MK: { file: "Church of St. John at Kaneo 6.jpg", path: '4/4a', artist: "kallerna", license: 'CC BY-SA 4.0' }, // Church of St. John at Kaneo
  ML: { file: "Djenné.jpg", path: 'd/d7', artist: "Devriese", license: 'CC BY 3.0' }, // Djenné
  MM: { file: "Old Bagan, Myanmar, Bagan plains at sunset.jpg", path: '6/6c', artist: "Vyacheslav Argenberg", license: 'CC BY 4.0' }, // Bagan
  MN: { file: "Gorkhi-Terelj National Park.jpg", path: 'b/b6', artist: "Chongkian", license: 'CC BY-SA 4.0' }, // Gorkhi-Terelj National Park
  MO: { file: "Macau - Ruins of Saint Paul's (Ank Kumar) 08.jpg", path: '4/4b', artist: "Ank Kumar", license: 'CC BY-SA 4.0' }, // Ruins of St. Paul’s
  MQ: { file: "La Pelée vue du Carbet.jpg", path: '1/16', artist: "", license: 'Public domain' }, // Mount Pelée
  MR: { file: "مسجد شنقيط التاريخي.jpg", path: '1/11', artist: "Mohamed Natti", license: 'CC BY-SA 4.0' }, // 
  MT: { file: "Malta, 2010 - panoramio - Bengt Nyman (23).jpg", path: '2/29', artist: "Bengt Nyman", license: 'CC BY 3.0' }, // Valletta
  MU: { file: "Le Morne Peninsula in Mauritius (53697779236).jpg", path: '1/18', artist: "\"dronepicr\"", license: 'CC BY 2.0' }, // Le Morne Brabant
  MV: { file: "Maldives - aerial view4.jpg", path: '0/0f', artist: "Hotel Kaesong", license: 'CC BY-SA 2.0' }, // Maldives atolls
  MW: { file: "Otter Point, Cape Maclear (Malawi).jpg", path: '8/80', artist: "Hans Hillewaert", license: 'CC BY-SA 4.0' }, // Lake Malawi
  MY: { file: "Kinabalu Sabah Borneo Kampong Kundasang 2.jpg", path: 'f/f7', artist: "kallerna", license: 'CC BY-SA 4.0' }, // Kinabalu Park
  MZ: { file: "Bazaruto-Island-East-Coast-From-South.jpg", path: '6/6f', artist: "Bjørn Christian Tørrissen", license: 'CC BY-SA 3.0' }, // Bazaruto Archipelago
  NA: { file: "2011-02-09 066.JPG", path: '4/41', artist: "Anagoria", license: 'CC BY 3.0' }, // Sossusvlei
  NC: { file: "Nouméa Ile des Pins Upi.JPG", path: 'b/b8', artist: "No machine-readable author provided. Bruno.Menetrier", license: 'Public domain' }, // Île des Pins
  NE: { file: "1997 277-16A Agadez hotel.jpg", path: '4/4a', artist: "Dan Lundberg", license: 'CC BY-SA 2.0' }, // Historic Center of Agadez
  NG: { file: "Zuma rock, Niger. Human face like rock 1.jpg", path: '0/06', artist: "Ekenejt", license: 'CC BY-SA 4.0' }, // Zuma Rock
  NI: { file: "Nicaragua 2017-03-13 (32976253324).jpg", path: '7/75', artist: "Guillaume Baviere", license: 'CC BY-SA 2.0' }, // León Cathedral
  NL: { file: "KinderdijkMolens02.jpg", path: 'f/ff', artist: "Lucas Hirschegger", license: 'CC BY-SA 3.0' }, // Kinderdijk
  NO: { file: "Fiordo de Geiranger desde Flydalsjuvet, Noruega, 2019-09-07, DD 61.jpg", path: '1/16', artist: "Diego Delso", license: 'CC BY-SA 4.0' }, // Geirangerfjord
  NP: { file: "Mount Everest as seen from Drukair2 PLW edit.jpg", path: 'd/d1', artist: "shrimpo1967 derivative work: Papa Lima", license: 'CC BY-SA 2.0' }, // Mount Everest
  NR: { file: "Aerial view of Nauru-mod.jpg", path: 'f/fc', artist: "", license: 'Public domain' }, // Nauru from the air
  NZ: { file: "MilfordSound.jpg", path: '4/42', artist: "Wikikiwiman", license: 'Public domain' }, // Milford Sound
  OM: { file: "Wahiba Sands (12).jpg", path: '9/96', artist: "Andries Oudshoorn", license: 'CC BY-SA 2.0' }, // Wahiba Sands
  PA: { file: "Panama Canal Gatun Locks.jpg", path: 'f/f7', artist: "Stan Shebs", license: 'CC BY-SA 3.0' }, // Panama Canal
  PE: { file: "Montana de colores Cusco (Vinicunca) y Valle Rojo por Inka Time.jpg", path: '3/33', artist: "Christian Morales Callo", license: 'CC BY-SA 4.0' }, // Vinicunca
  PF: { file: "Bora Bora (16542797633).jpg", path: '7/78', artist: "The TerraMar Project", license: 'CC BY 2.0' }, // Bora Bora
  PG: { file: "Mount Wilhelm.jpg", path: '2/2d', artist: "Nomadtales", license: 'CC BY-SA 2.1 au' }, // Mount Wilhelm
  PH: { file: "Chocolate Hills overview.JPG", path: '2/28', artist: "P199", license: 'CC BY-SA 3.0' }, // Chocolate Hills
  PK: { file: "Hunza Valley, view from Eagle's Nest.jpg", path: '4/47', artist: "Alllexxxis", license: 'CC BY-SA 4.0' }, // Hunza Valley
  PL: { file: "Wawel on Wisla.JPG", path: 'b/b0', artist: "Stanislau 93", license: 'CC BY-SA 3.0 pl' }, // Wawel Castle
  PR: { file: "El Yunque in Puerto Rico.jpg", path: 'd/d2', artist: "Šarūnas Burdulis", license: 'CC BY-SA 2.0' }, // El Yunque National Forest
  PS: { file: "Church of the Nativity (7703592746).jpg", path: '6/61', artist: "Neil Ward", license: 'CC BY 2.0' }, // Church of the Nativity
  PW: { file: "Ngerukewid-2016-aerial-view-Luka-Peternel.jpg", path: 'd/d3', artist: "Luka Peternel", license: 'CC BY-SA 4.0' }, // Rock Islands Southern Lagoon
  PY: { file: "J37 730 Jesús de Tavarangüe, colegio.jpg", path: '4/44', artist: "Falk2", license: 'CC BY-SA 4.0' }, // Jesuit Missions of La Santísima Trinidad de Paraná and Jesús de Tavarangue
  QA: { file: "View of the Persian Gulf and the Museum of Islamic Art in Qatar at dusk.jpg", path: 'd/d4', artist: "Alex Sergeev", license: 'CC BY-SA 3.0' }, // Museum of Islamic Art
  RE: { file: "Piton de La Fournaise - Paysage de l'île de La Réunion.jpg", path: '6/65', artist: "Alexandre Péribé", license: 'CC BY-SA 4.0' }, // Piton de la Fournaise
  RO: { file: "Bran Castle TB1.jpg", path: 'b/bb', artist: "Todor Bozhinov", license: 'CC BY-SA 4.0' }, // Bran Castle
  RS: { file: "Studenica monastery (Manastir Studenica) - by Pudelek.jpg", path: '6/60', artist: "Pudelek", license: 'CC BY-SA 3.0' }, // Studenica monastery
  RU: { file: "Kremlin and Red Square.1.jpg", path: 'e/ee', artist: "mos.ru", license: 'CC BY 4.0' }, // Red Square
  RW: { file: "Parc National Des Volcans - Flickr - Dave Proffer (4).jpg", path: 'f/fe', artist: "Dave Proffer", license: 'CC BY 2.0' }, // Volcanoes National Park
  SA: { file: "Qasr al-Bint necropolis, Tomb 21, Hegra (Mada'in Salih), the kingdom's second Nabatean capital after Petra, Saudi Arabia - 53535196660.jpg", path: '3/3f', artist: "Following Hadrian", license: 'CC BY-SA 2.0' }, // Hegra
  SB: { file: "Bonege Beach, Solomon Islands, 2012. Photo- Yvonne Green - DFAT (12783677925).jpg", path: 'd/d7', artist: "Yvonne Green/DFAT", license: 'CC BY 2.0' }, // Bonege Beach
  SC: { file: "Seychelles outer islands 25.08.2009 10-19-35.jpg", path: 'f/f4', artist: "Simisa", license: 'CC BY-SA 3.0' }, // Aldabra
  SD: { file: "Gebel Barkal.jpg", path: '4/4e', artist: "LassiHU", license: 'CC BY-SA 4.0' }, // Jebel Barkal
  SE: { file: "Lapporten over Torneträsk, Norrbotten, Sweden, 2015 April.jpg", path: 'a/a0', artist: "Ximonic", license: 'CC BY-SA 4.0' }, // Lapporten, Abisko
  SG: { file: "Supertree Grove, Gardens by the Bay, Singapore - 20120712-02.jpg", path: '5/5d', artist: "Shiny Things.", license: 'CC BY 2.0' }, // Gardens by the Bay
  SI: { file: "El Castillo de Predjama.JPG", path: '5/5b', artist: "Mariposa.que.vuela", license: 'CC BY-SA 3.0' }, // Predjama Castle
  SK: { file: "SK SN Spis castle 2024 1.jpg", path: '5/5f', artist: "Andrei Stroe", license: 'CC BY-SA 4.0' }, // Spiš Castle
  SL: { file: "Beach in Freetown, Sierra Leone (14176784751).jpg", path: '8/8d', artist: "Erik Cleves Kristensen", license: 'CC BY 2.0' }, // Freetown beaches
  SM: { file: "Fortress of Guaita 2013-09-19.jpg", path: 'a/ac', artist: "Max_Ryazanov", license: 'CC BY-SA 3.0' }, // Guaita
  SN: { file: "Lac Rose in Senegal.jpg", path: 'e/e1', artist: "Arnault", license: 'CC BY-SA 2.0' }, // Lake Retba
  SO: { file: "Laas Geel, 2024.jpg", path: 'c/c6', artist: "Mheidegger", license: 'CC BY 4.0' }, // Laas Geel
  SR: { file: "Amazon jungle from above.jpg", path: 'e/e8', artist: "David Evers", license: 'CC BY 2.0' }, // Central Suriname Nature Reserve
  SS: { file: "Harry Mountain around Dougu Village in the Western Sudan, South Darfur State.jpg", path: '1/17', artist: "FUDOL YOUSUF AHMED HAMID", license: 'CC BY-SA 4.0' }, // Imatong foothills
  ST: { file: "Roça S.João dos Angolares .jpg", path: 'f/f0', artist: "Aspegic1961", license: 'CC BY-SA 4.0' }, // The Roças of Sao Tome and Principe: Colonial Agricultural System and Forced Migration
  SV: { file: "Santa Ana Volcano.USAF.C-130.1.jpg", path: '3/36', artist: "", license: 'Public domain' }, // Santa Ana Volcano
  SY: { file: "Krak des Chevaliers 01.jpg", path: 'c/c5', artist: "Bernard Gagnon", license: 'CC BY-SA 4.0' }, // Krak des Chevaliers
  SZ: { file: "Zabras in Mlilwane Wildlife Sanctuary.jpg", path: '0/00', artist: "Vaiz Ha", license: 'CC BY 2.0' }, // Mlilwane Wildlife Sanctuary
  TC: { file: "Sunset in Grace Bay, Turks and Caicos Islands.jpg", path: '0/08', artist: "Jason Boldero", license: 'CC BY 2.0' }, // Grace Bay
  TD: { file: "Ounianga Serir.jpg", path: '1/18', artist: "Jacques Taberlet", license: 'CC BY-SA 3.0' }, // Lakes of Ounianga
  TG: { file: "Togo Taberma house 02.jpg", path: '6/65', artist: "Erik Kristensen", license: 'CC BY 2.0' }, // Koutammakou
  TH: { file: "KohPhiPhi.JPG", path: 'e/e7', artist: "Luxure", license: 'CC BY 3.0 au' }, // Phi Phi Islands
  TJ: { file: "Iskander-kul, Tajikistan.JPG", path: '2/23', artist: "Rjruiziii", license: 'CC BY-SA 3.0' }, // Iskanderkul
  TL: { file: "Cristo Rei Dili Timor Leste 2.jpg", path: 'a/ab', artist: "Philip Nalangan", license: 'CC BY 4.0' }, // Cristo Rei of Dili
  TM: { file: "Darvasa gas crater panorama.jpg", path: '8/8a', artist: "Tormod Sandtorv", license: 'CC BY-SA 2.0' }, // Darvaza gas crater
  TN: { file: "Anfiteatro, El Jem, Túnez, 2016-09-04, DD 55-66 HDR PAN.jpg", path: '3/36', artist: "Diego Delso", license: 'CC BY-SA 4.0' }, // Amphitheatre of El Jem
  TO: { file: "Haʻamonga.jpg", path: '1/17', artist: "Tauʻolunga", license: 'CC BY-SA 3.0' }, // Haʻamonga ʻa Maui
  TR: { file: "Pamukkale, Denizli 2026 68.jpg", path: '5/5d', artist: "Biologg", license: 'CC BY-SA 4.0' }, // Pamukkale
  TT: { file: "Maracas - panoramio.jpg", path: 'c/c8', artist: "James Roberts (Jampp…", license: 'CC BY-SA 3.0' }, // Maracas Bay
  TV: { file: "Tuvalu Funafuti atoll beach.jpg", path: '4/41', artist: "Stefan Lins", license: 'CC BY-SA 2.0' }, // Funafuti
  TW: { file: "20190417 Taroko Gorge-23.jpg", path: '9/97', artist: "Balon Greyjoy", license: 'CC0' }, // Taroko Gorge
  TZ: { file: "Mt. Kilimanjaro 12.2006.jpg", path: '5/51', artist: "", license: 'CC BY-SA 3.0' }, // Mount Kilimanjaro
  UA: { file: "Києво-Печерська лавра, вид з мосту Патона.jpg", path: '0/0a', artist: "Роман Наумов", license: 'CC BY-SA 4.0' }, // Kyiv Pechersk Lavra
  UG: { file: "Murchison Falls from above.jpg", path: '6/6e', artist: "Oliver Sedlacek", license: 'Public domain' }, // Murchison Falls
  US: { file: "Statue of Liberty and a sightseeing boat, Liberty Island, New York.jpg", path: '9/93', artist: "Christian David", license: 'CC BY-SA 4.0' }, // Statue of Liberty
  UY: { file: "Casapueblo.JPG", path: '6/69', artist: "Talkingheads", license: 'CC BY-SA 3.0' }, // Casapueblo
  UZ: { file: "Registan 01.jpg", path: '4/46', artist: "Bernard Gagnon", license: 'CC0' }, // Registan
  VA: { file: "Basilica di San Pietro in Vaticano September 2015-1a.jpg", path: 'f/f5', artist: "Alvesgaspar", license: 'CC BY-SA 4.0' }, // St. Peter's Basilica
  VC: { file: "Admiralty Bay in Port Elizabeth, Bequia, part of St. Vincent and the Grenadines - panoramio (1).jpg", path: '2/2f', artist: "David Broad", license: 'CC BY 3.0' }, // Admiralty Bay, Bequia
  VE: { file: "Canaima 34.JPG", path: 'b/b3', artist: "Tyraelux", license: 'CC BY-SA 3.0' }, // Canaima National Park
  VG: { file: "Virgin Gorda - The Baths 2.jpg", path: '7/7a', artist: "P. Hughes", license: 'CC BY-SA 4.0' }, // The Baths
  VI: { file: "StJohnTrunkBay.jpg", path: '7/7b', artist: "Ben Whitney", license: 'Public domain' }, // Trunk Bay
  VN: { file: "Citadel Hue.jpg", path: '9/9f', artist: "", license: 'CC BY-SA 2.0' }, // Imperial City of Huế
  VU: { file: "Mount Yasur eruption 2006, Tanna Island, Vanuatu, VAN 0516.jpg", path: '0/06', artist: "Rolf Cosar", license: 'CC BY 2.5' }, // Mount Yasur
  WS: { file: "To Sua Ocean Trench, Upolu, Samoa - August 2016.jpg", path: 'd/d4', artist: "Rickard Törnblad", license: 'CC BY-SA 4.0' }, // To Sua Ocean Trench
  XK: { file: "Visoki Dečani, exterior view (Julian Nyča).jpg", path: '0/0e', artist: "Julian Nyča", license: 'CC BY-SA 4.0' }, // Visoki Dečani
  YE: { file: "مدينة شبام حضرموت.jpg", path: '1/15', artist: "Bkar6190", license: 'CC BY-SA 4.0' }, // Shibam
  ZM: { file: "Cataratas Victoria, Zambia-Zimbabue, 2018-07-27, DD 05.jpg", path: '2/2d', artist: "Diego Delso", license: 'CC BY-SA 4.0' }, // Victoria Falls
  ZW: { file: "Balancing Rocks in Matopos National Park.jpg", path: 'e/e2', artist: "Susan Adams", license: 'CC BY-SA 2.0' }, // Matobo Hills
};
