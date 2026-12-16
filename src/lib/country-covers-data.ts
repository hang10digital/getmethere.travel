import type { CuratedCover } from './city-covers-data';

/**
 * A hand-picked cover for each country with a written guide: a landscape or sight the country is known for
 * that is NOT one of its cities' covers (one photo, one place: Japan shows Mount Fuji, Tokyo keeps Tokyo
 * Tower). Freely licensed Wikimedia Commons files, credited on the page. Keys are ISO codes.
 * Countries without a pick show their flag on a plain band instead of borrowing a city's photo.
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
  AU: { file: "Uluru at Sunset in November 2018.jpg", path: 'd/d6', artist: "Riley Boughton", license: 'CC BY-SA 4.0' },
  GR: { file: "Roussanou Monastery, Meteora.jpg", path: 'd/de', artist: "Bernard Gagnon", license: 'CC BY-SA 4.0' },
  CA: { file: "Peyto Lake-Banff NP-Canada.jpg", path: '9/91', artist: "Tobias Alt", license: 'CC BY-SA 4.0' },
};
