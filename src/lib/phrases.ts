/**
 * A dozen phrases worth learning before a trip, for the languages most travellers meet. Shown on country
 * pages ("Say it in Japanese"), on Resources → Tools → Phrases, and given to Ask AI by country_info.
 * Pure data, no React, so API code can import it.
 *
 * `say` is the phrase in Latin letters (romanised where the language has its own script), `script` the
 * native writing where it differs, `sounds` a rough English-speaker pronunciation (stressed syllable in
 * capitals). Written December 2026; kept to plain, polite, standard forms that work across a country.
 */

export type PhraseKey = 'hello' | 'bye' | 'please' | 'thanks' | 'yes' | 'no' | 'sorry' | 'english' | 'understand' | 'howmuch' | 'toilet' | 'bill' | 'cheers';

export type Phrase = { say: string; script?: string; sounds: string; note?: string };

export type PhraseLanguage = {
  id: string;
  name: string;
  /** The language's own name for itself. */
  native: string;
  /** ISO codes of countries where travellers will mostly hear it, main country first. */
  countries: string[];
  tip: string;
  phrases: Partial<Record<PhraseKey, Phrase>>;
};

export const PHRASE_ORDER: { key: PhraseKey; en: string }[] = [
  { key: 'hello', en: 'Hello' },
  { key: 'thanks', en: 'Thank you' },
  { key: 'please', en: 'Please' },
  { key: 'sorry', en: 'Excuse me / sorry' },
  { key: 'yes', en: 'Yes' },
  { key: 'no', en: 'No' },
  { key: 'bye', en: 'Goodbye' },
  { key: 'english', en: 'Do you speak English?' },
  { key: 'understand', en: 'I don’t understand' },
  { key: 'howmuch', en: 'How much is it?' },
  { key: 'toilet', en: 'Where is the toilet?' },
  { key: 'bill', en: 'The bill, please' },
  { key: 'cheers', en: 'Cheers!' },
];

/** The handful shown on a country page before "All phrases". */
export const SHORT_LIST: PhraseKey[] = ['hello', 'thanks', 'please', 'sorry', 'howmuch', 'bill'];

const p = (say: string, sounds: string, script?: string, note?: string): Phrase => ({ say, sounds, ...(script ? { script } : {}), ...(note ? { note } : {}) });

export const PHRASE_LANGUAGES: PhraseLanguage[] = [
  {
    id: 'spanish',
    name: 'Spanish',
    native: 'Español',
    countries: ['ES', 'MX', 'AR', 'CO', 'PE', 'CL', 'CR', 'EC', 'GT', 'CU', 'DO', 'UY', 'PA', 'BO', 'PY', 'HN', 'NI', 'SV', 'VE', 'PR'],
    tip: 'Spanish is spoken a little differently from Spain to Mexico to Argentina, but these phrases work everywhere. In Spain, “c” before e or i and “z” sound like the “th” in “think”. Say “buenos días” or “buenas tardes” when you walk into a shop.',
    phrases: {
      hello: p('Hola', 'OH-lah'),
      thanks: p('Gracias', 'GRAH-syahs'),
      please: p('Por favor', 'por fah-VOR'),
      sorry: p('Perdón', 'pehr-DOHN'),
      yes: p('Sí', 'see'),
      no: p('No', 'noh'),
      bye: p('Adiós', 'ah-DYOHS'),
      english: p('¿Habla inglés?', 'AH-blah een-GLAYS'),
      understand: p('No entiendo', 'noh ehn-TYEHN-doh'),
      howmuch: p('¿Cuánto cuesta?', 'KWAN-toh KWEHS-tah'),
      toilet: p('¿Dónde está el baño?', 'DOHN-deh ehs-TAH el BAH-nyoh'),
      bill: p('La cuenta, por favor', 'lah KWEHN-tah por fah-VOR'),
      cheers: p('¡Salud!', 'sah-LOOD'),
    },
  },
  {
    id: 'french',
    name: 'French',
    native: 'Français',
    countries: ['FR', 'BE', 'CH', 'MC', 'LU', 'SN', 'CI', 'MG', 'HT', 'PF'],
    tip: 'Always start with “bonjour” (or “bonsoir” in the evening) before asking anything, in a shop, a café or at a ticket desk. Skipping it comes across as rude, and saying it makes people much more willing to help, even in English.',
    phrases: {
      hello: p('Bonjour', 'bohn-ZHOOR'),
      thanks: p('Merci', 'mehr-SEE'),
      please: p('S’il vous plaît', 'seel voo PLEH'),
      sorry: p('Excusez-moi', 'ex-kew-zay-MWAH'),
      yes: p('Oui', 'wee'),
      no: p('Non', 'nohn'),
      bye: p('Au revoir', 'oh ruh-VWAHR'),
      english: p('Parlez-vous anglais ?', 'par-lay VOO ahn-GLEH'),
      understand: p('Je ne comprends pas', 'zhuh nuh kohm-PRAHN pah'),
      howmuch: p('C’est combien ?', 'say kohm-BYAN'),
      toilet: p('Où sont les toilettes ?', 'oo sohn lay twah-LET'),
      bill: p('L’addition, s’il vous plaît', 'lah-dee-SYOHN seel voo PLEH'),
      cheers: p('Santé !', 'sahn-TAY'),
    },
  },
  {
    id: 'italian',
    name: 'Italian',
    native: 'Italiano',
    countries: ['IT', 'SM', 'VA'],
    tip: '“Ciao” is for friends; with strangers say “buongiorno” (good morning) until mid-afternoon and “buonasera” (good evening) after. In a restaurant you usually have to ask for the bill: it won’t come until you do.',
    phrases: {
      hello: p('Buongiorno', 'bwohn-JOR-noh'),
      thanks: p('Grazie', 'GRAHT-syeh'),
      please: p('Per favore', 'pehr fah-VOH-reh'),
      sorry: p('Mi scusi', 'mee SKOO-zee'),
      yes: p('Sì', 'see'),
      no: p('No', 'noh'),
      bye: p('Arrivederci', 'ah-ree-veh-DEHR-chee'),
      english: p('Parla inglese?', 'PAR-lah een-GLEH-zeh'),
      understand: p('Non capisco', 'nohn kah-PEES-koh'),
      howmuch: p('Quanto costa?', 'KWAN-toh KOH-stah'),
      toilet: p('Dov’è il bagno?', 'doh-VEH eel BAH-nyoh'),
      bill: p('Il conto, per favore', 'eel KOHN-toh pehr fah-VOH-reh'),
      cheers: p('Salute!', 'sah-LOO-teh', undefined, 'Or “cin cin” (chin chin)'),
    },
  },
  {
    id: 'portuguese',
    name: 'Portuguese',
    native: 'Português',
    countries: ['PT', 'BR', 'CV', 'AO', 'MZ'],
    tip: '“Thank you” depends on who is speaking: men say “obrigado”, women say “obrigada”. Portugal and Brazil sound quite different, and a few words change: the toilet is the “casa de banho” in Portugal and the “banheiro” in Brazil.',
    phrases: {
      hello: p('Olá', 'oh-LAH'),
      thanks: p('Obrigado / Obrigada', 'oh-bree-GAH-doo / oh-bree-GAH-dah'),
      please: p('Por favor', 'poor fah-VOR'),
      sorry: p('Desculpe', 'dish-KOOLP'),
      yes: p('Sim', 'seeng'),
      no: p('Não', 'nowng'),
      bye: p('Adeus', 'ah-DAY-oosh', undefined, 'In Brazil, “tchau” (chow)'),
      english: p('Fala inglês?', 'FAH-lah een-GLAYSH'),
      understand: p('Não entendo', 'nowng ehn-TEHN-doo'),
      howmuch: p('Quanto custa?', 'KWAN-too KOOSH-tah'),
      toilet: p('Onde é a casa de banho?', 'OHN-deh eh ah KAH-zah deh BAH-nyoo', undefined, 'In Brazil, “Onde fica o banheiro?”'),
      bill: p('A conta, por favor', 'ah KOHN-tah poor fah-VOR'),
      cheers: p('Saúde!', 'sah-OO-deh'),
    },
  },
  {
    id: 'german',
    name: 'German',
    native: 'Deutsch',
    countries: ['DE', 'AT', 'CH', 'LI', 'LU'],
    tip: 'Use the polite “Sie” form with anyone you don’t know, as these phrases do. In Bavaria and Austria you’ll often hear “Grüß Gott” (grooss got) for hello. “Bitte” is a useful word: please, you’re welcome and “here you go”.',
    phrases: {
      hello: p('Guten Tag', 'GOO-ten tahk', undefined, 'Or just “Hallo”'),
      thanks: p('Danke', 'DAHN-keh'),
      please: p('Bitte', 'BIT-teh'),
      sorry: p('Entschuldigung', 'ent-SHOOL-dee-goong'),
      yes: p('Ja', 'yah'),
      no: p('Nein', 'nine'),
      bye: p('Auf Wiedersehen', 'owf VEE-der-zayn', undefined, 'Casual: “Tschüss” (chooss)'),
      english: p('Sprechen Sie Englisch?', 'SHPREH-khen zee ENG-lish'),
      understand: p('Ich verstehe nicht', 'ikh fer-SHTAY-eh nikht'),
      howmuch: p('Wie viel kostet das?', 'vee feel KOS-tet dahs'),
      toilet: p('Wo ist die Toilette?', 'voh ist dee twah-LET-teh'),
      bill: p('Die Rechnung, bitte', 'dee REKH-noong BIT-teh'),
      cheers: p('Prost!', 'prohst'),
    },
  },
  {
    id: 'dutch',
    name: 'Dutch',
    native: 'Nederlands',
    countries: ['NL', 'BE', 'SR'],
    tip: 'Almost everyone in the Netherlands speaks excellent English, but a “dank u wel” goes down well. In Belgium, Dutch (Flemish) is spoken in the north, French in the south, and both in Brussels.',
    phrases: {
      hello: p('Hallo', 'HAH-loh', undefined, 'Or “Goedendag” (KHOO-den-dahkh)'),
      thanks: p('Dank u wel', 'dahnk ew vel'),
      please: p('Alstublieft', 'AHL-stew-bleeft'),
      sorry: p('Pardon', 'par-DON'),
      yes: p('Ja', 'yah'),
      no: p('Nee', 'nay'),
      bye: p('Tot ziens', 'tot zeens'),
      english: p('Spreekt u Engels?', 'spraykt ew ENG-els'),
      understand: p('Ik begrijp het niet', 'ik buh-KHRAYP ut neet'),
      howmuch: p('Hoeveel kost het?', 'HOO-fayl kost ut'),
      toilet: p('Waar is het toilet?', 'vahr is ut twah-LET'),
      bill: p('De rekening, alstublieft', 'duh RAY-kuh-ning AHL-stew-bleeft'),
      cheers: p('Proost!', 'prohst'),
    },
  },
  {
    id: 'greek',
    name: 'Greek',
    native: 'Ελληνικά',
    countries: ['GR', 'CY'],
    tip: 'Watch out for yes and no: “nai” (yes) sounds like “nay”, and “ochi” is no. “Parakalo” means please, you’re welcome and “can I help you?”. Greek question marks look like semicolons (;).',
    phrases: {
      hello: p('Yia sas', 'YAH sahs', 'Γεια σας'),
      thanks: p('Efcharistó', 'ef-khah-ree-STOH', 'Ευχαριστώ'),
      please: p('Parakaló', 'pah-rah-kah-LOH', 'Παρακαλώ'),
      sorry: p('Signómi', 'see-GHNOH-mee', 'Συγγνώμη'),
      yes: p('Nai', 'neh', 'Ναι'),
      no: p('Óchi', 'OH-hee', 'Όχι'),
      bye: p('Antío', 'ahn-DEE-oh', 'Αντίο'),
      english: p('Miláte angliká?', 'mee-LAH-teh ahng-glee-KAH', 'Μιλάτε αγγλικά;'),
      understand: p('Den katalavéno', 'dhen kah-tah-lah-VEH-noh', 'Δεν καταλαβαίνω'),
      howmuch: p('Póso káni?', 'POH-soh KAH-nee', 'Πόσο κάνει;'),
      toilet: p('Pou íne i toualéta?', 'poo EE-neh ee too-ah-LEH-tah', 'Πού είναι η τουαλέτα;'),
      bill: p('To logariasmó, parakaló', 'toh loh-ghahr-yahz-MOH pah-rah-kah-LOH', 'Το λογαριασμό, παρακαλώ'),
      cheers: p('Yia mas!', 'YAH mahs', 'Γεια μας!'),
    },
  },
  {
    id: 'croatian',
    name: 'Croatian',
    native: 'Hrvatski',
    countries: ['HR'],
    tip: 'English is widely spoken on the coast, but a “hvala” is always appreciated. Neighbouring Bosnian, Serbian and Montenegrin are very close, so these phrases are understood across the region.',
    phrases: {
      hello: p('Dobar dan', 'DOH-bar dahn', undefined, 'Casual: “Bok”'),
      thanks: p('Hvala', 'HVAH-lah'),
      please: p('Molim', 'MOH-leem'),
      sorry: p('Oprostite', 'oh-PROH-stee-teh'),
      yes: p('Da', 'dah'),
      no: p('Ne', 'neh'),
      bye: p('Doviđenja', 'doh-vee-JEH-nyah'),
      english: p('Govorite li engleski?', 'GOH-voh-ree-teh lee EN-gleh-skee'),
      understand: p('Ne razumijem', 'neh rah-ZOO-mee-yem'),
      howmuch: p('Koliko košta?', 'KOH-lee-koh KOSH-tah'),
      toilet: p('Gdje je WC?', 'gdyeh yeh veh-TSEH'),
      bill: p('Račun, molim', 'RAH-choon MOH-leem'),
      cheers: p('Živjeli!', 'ZHEE-vyeh-lee'),
    },
  },
  {
    id: 'czech',
    name: 'Czech',
    native: 'Čeština',
    countries: ['CZ'],
    tip: 'Czech puts the stress on the first syllable of every word. “Prosím” is the all-purpose word for please, you’re welcome and “pardon?”. When you toast, look the other person in the eye.',
    phrases: {
      hello: p('Dobrý den', 'DOH-bree den', undefined, 'Casual: “Ahoj” (AH-hoy)'),
      thanks: p('Děkuji', 'DYEH-koo-yee'),
      please: p('Prosím', 'PROH-seem'),
      sorry: p('Promiňte', 'PROH-meen-teh'),
      yes: p('Ano', 'AH-noh'),
      no: p('Ne', 'neh'),
      bye: p('Na shledanou', 'NAH skhleh-dah-noh-oo'),
      english: p('Mluvíte anglicky?', 'MLOO-vee-teh AHN-glits-kee'),
      understand: p('Nerozumím', 'NEH-roh-zoo-meem'),
      howmuch: p('Kolik to stojí?', 'KOH-lik toh STOH-yee'),
      toilet: p('Kde je toaleta?', 'gdeh yeh TOH-ah-leh-tah'),
      bill: p('Zaplatím, prosím', 'ZAH-plah-teem PROH-seem', undefined, 'Literally “I’ll pay, please”'),
      cheers: p('Na zdraví!', 'NAH zdrah-vee'),
    },
  },
  {
    id: 'turkish',
    name: 'Turkish',
    native: 'Türkçe',
    countries: ['TR'],
    tip: 'Turkish is written in Latin letters and said the way it’s spelled: “ş” is “sh”, “ç” is “ch”, and the dotless “ı” is a short “uh”. Shopkeepers often offer tea; it’s fine to accept even if you don’t buy.',
    phrases: {
      hello: p('Merhaba', 'MEHR-hah-bah'),
      thanks: p('Teşekkür ederim', 'teh-shek-KEWR eh-deh-reem'),
      please: p('Lütfen', 'LEWT-fen'),
      sorry: p('Affedersiniz', 'ahf-feh-DEHR-see-neez'),
      yes: p('Evet', 'eh-VET'),
      no: p('Hayır', 'HAH-yuhr'),
      bye: p('Hoşça kalın', 'HOSH-chah kah-luhn', undefined, 'Said by the one leaving'),
      english: p('İngilizce biliyor musunuz?', 'een-gee-LEEZ-jeh bee-lee-YOR moo-soo-nooz'),
      understand: p('Anlamıyorum', 'ahn-lah-MUH-yo-room'),
      howmuch: p('Ne kadar?', 'neh kah-DAHR'),
      toilet: p('Tuvalet nerede?', 'too-vah-LET neh-reh-deh'),
      bill: p('Hesap, lütfen', 'heh-SAHP LEWT-fen'),
      cheers: p('Şerefe!', 'sheh-reh-FEH'),
    },
  },
  {
    id: 'arabic',
    name: 'Arabic',
    native: 'العربية',
    countries: ['AE', 'EG', 'MA', 'JO', 'SA', 'QA', 'OM', 'TN', 'LB', 'BH', 'KW'],
    tip: 'Spoken Arabic varies a lot from Morocco to the Gulf, but the greeting “as-salaam alaykum” (peace be upon you) and “shukran” work everywhere. Use your right hand to eat, pay and pass things. In Morocco and Tunisia French is widely spoken too; in the Gulf, English is everywhere.',
    phrases: {
      hello: p('As-salaam alaykum', 'as-sah-LAHM ah-LAY-koom', 'السلام عليكم', 'Reply: “wa alaykum as-salaam”'),
      thanks: p('Shukran', 'SHOOK-rahn', 'شكرا'),
      please: p('Min fadlak', 'min FAD-lak', 'من فضلك', 'To a woman: “min fadlik”'),
      sorry: p('Law samaht', 'law sah-MAHT', 'لو سمحت', 'To a woman: “law samahti”'),
      yes: p('Na’am', 'NAH-am', 'نعم'),
      no: p('La', 'lah', 'لا'),
      bye: p('Ma’a as-salaama', 'MAH-ah sah-LAH-mah', 'مع السلامة'),
      english: p('Hal tatakallam al-ingliziyya?', 'hal ta-ta-KAL-lam al-in-glee-ZEE-yah', 'هل تتكلم الإنجليزية؟'),
      understand: p('La afham', 'lah AF-ham', 'لا أفهم'),
      howmuch: p('Bikam hadha?', 'BEE-kam HAA-dha', 'بكم هذا؟'),
      toilet: p('Ayna al-hammam?', 'AY-nah al-ham-MAAM', 'أين الحمام؟'),
      bill: p('Al-hisaab, min fadlak', 'al-hee-SAAB min FAD-lak', 'الحساب من فضلك'),
    },
  },
  {
    id: 'hindi',
    name: 'Hindi',
    native: 'हिन्दी',
    countries: ['IN'],
    tip: 'English is widely used in India, especially in cities and hotels, and dozens of other languages are spoken by region (Tamil, Bengali, Marathi and more). “Namaste” with palms pressed together works almost everywhere. Add “ji” after a name or “haan” (yes) to sound respectful: “haan ji”.',
    phrases: {
      hello: p('Namaste', 'nuh-muh-STAY', 'नमस्ते'),
      thanks: p('Dhanyavaad', 'DHUN-yuh-vaad', 'धन्यवाद', 'Also “shukriya”'),
      please: p('Kripya', 'KRIP-yah', 'कृपया', 'In everyday speech many people just say “please”'),
      sorry: p('Maaf kijiye', 'maaf KEE-jee-yay', 'माफ़ कीजिए'),
      yes: p('Haan', 'haan', 'हाँ'),
      no: p('Nahin', 'nuh-HEEN', 'नहीं'),
      bye: p('Phir milenge', 'fir mi-LEN-gay', 'फिर मिलेंगे', 'Literally “we’ll meet again”'),
      english: p('Kya aap English bolte hain?', 'kyah aap ING-lish BOL-tay hain'),
      understand: p('Mujhe samajh nahin aaya', 'MOO-jhay suh-MUJH nuh-HEEN AA-yaa'),
      howmuch: p('Kitne ka hai?', 'KIT-nay kaa hai', 'कितने का है?'),
      toilet: p('Toilet kahaan hai?', 'TOY-let kuh-HAAN hai'),
      bill: p('Bill de dijiye', 'bill day DEE-jee-yay'),
    },
  },
  {
    id: 'thai',
    name: 'Thai',
    native: 'ภาษาไทย',
    countries: ['TH'],
    tip: 'End almost every sentence with “khrap” if you’re a man or “kha” if you’re a woman: it makes anything polite. Thai is tonal, so don’t worry if people smile at your attempts. A slight bow with palms together (the wai) answers a wai.',
    phrases: {
      hello: p('Sawasdee khrap / kha', 'sah-wah-DEE krahp / kah', 'สวัสดีครับ / ค่ะ', 'Also used for goodbye'),
      thanks: p('Khop khun khrap / kha', 'kop-KOON krahp / kah', 'ขอบคุณครับ / ค่ะ'),
      please: p('Khor…', 'kor', 'ขอ…', 'Put before what you’re asking for: “khor nam” = water, please'),
      sorry: p('Khor thot', 'kor TOHT', 'ขอโทษ'),
      yes: p('Chai', 'chai', 'ใช่'),
      no: p('Mai chai', 'mai chai', 'ไม่ใช่'),
      bye: p('La gon', 'lah gon', 'ลาก่อน'),
      english: p('Phut phasa angkrit dai mai?', 'poot pah-SAH ahng-GRIT dai mai', 'พูดภาษาอังกฤษได้ไหม'),
      understand: p('Mai khao jai', 'mai cow jai', 'ไม่เข้าใจ'),
      howmuch: p('Tao rai?', 'tow-RAI', 'เท่าไหร่'),
      toilet: p('Hong nam yu thi nai?', 'hong NAHM yoo tee NAI', 'ห้องน้ำอยู่ที่ไหน'),
      bill: p('Check bin', 'chek bin', 'เช็คบิล'),
      cheers: p('Chon kaew!', 'chon GAEW', 'ชนแก้ว'),
    },
  },
  {
    id: 'vietnamese',
    name: 'Vietnamese',
    native: 'Tiếng Việt',
    countries: ['VN'],
    tip: 'Vietnamese uses Latin letters with tone marks; the marks change the meaning, so pointing at the written phrase works when your tone doesn’t. Northern (Hanoi) and southern (Ho Chi Minh City) accents differ noticeably.',
    phrases: {
      hello: p('Xin chào', 'sin chow'),
      thanks: p('Cảm ơn', 'gahm uhn'),
      please: p('Làm ơn', 'lahm uhn'),
      sorry: p('Xin lỗi', 'sin loy'),
      yes: p('Vâng', 'vuhng', undefined, 'In the south, “dạ” (yah)'),
      no: p('Không', 'khohng'),
      bye: p('Tạm biệt', 'tahm byet'),
      english: p('Bạn có nói tiếng Anh không?', 'bahn kaw noy tyeng ahn khohng'),
      understand: p('Tôi không hiểu', 'toy khohng hyew'),
      howmuch: p('Bao nhiêu tiền?', 'bow nyew tyen'),
      toilet: p('Nhà vệ sinh ở đâu?', 'nyah vay sing uh dow'),
      bill: p('Tính tiền', 'ting tyen'),
      cheers: p('Một, hai, ba, dô!', 'moht, hai, bah, yo', undefined, '“One, two, three, drink!”'),
    },
  },
  {
    id: 'indonesian',
    name: 'Indonesian',
    native: 'Bahasa Indonesia',
    countries: ['ID'],
    tip: 'Indonesian is one of the easier languages to pick up: no tones, Latin letters, and words said as they’re spelled. Malay, spoken in Malaysia, is very close. In Bali, people also speak Balinese among themselves.',
    phrases: {
      hello: p('Halo', 'HAH-loh', undefined, 'Or “selamat pagi” (good morning)'),
      thanks: p('Terima kasih', 'teh-REE-mah KAH-see'),
      please: p('Tolong', 'TOH-long', undefined, 'When asking for help; “silakan” when offering'),
      sorry: p('Permisi', 'per-MEE-see', undefined, '“Maaf” (mah-AHF) for sorry'),
      yes: p('Ya', 'yah'),
      no: p('Tidak', 'TEE-dah'),
      bye: p('Sampai jumpa', 'SAHM-pai JOOM-pah'),
      english: p('Bisa bahasa Inggris?', 'BEE-sah bah-HAH-sah ING-gris'),
      understand: p('Saya tidak mengerti', 'SAH-yah TEE-dah meng-ER-tee'),
      howmuch: p('Berapa harganya?', 'beh-RAH-pah har-GAH-nyah'),
      toilet: p('Di mana toilet?', 'dee MAH-nah TOY-let'),
      bill: p('Minta bon', 'MIN-tah bon'),
      cheers: p('Bersulang!', 'ber-SOO-lahng'),
    },
  },
  {
    id: 'japanese',
    name: 'Japanese',
    native: '日本語',
    countries: ['JP'],
    tip: '“Sumimasen” is the most useful word you can learn: excuse me, sorry, and even a light thank you, and the way to call staff in a restaurant. Say “itadakimasu” before a meal and “gochisōsama deshita” after it.',
    phrases: {
      hello: p('Konnichiwa', 'kohn-nee-chee-wah', 'こんにちは'),
      thanks: p('Arigatō gozaimasu', 'ah-ree-GAH-toh goh-zai-mahs', 'ありがとうございます'),
      please: p('Onegaishimasu', 'oh-neh-gai-shee-mahs', 'お願いします', 'When asking for something'),
      sorry: p('Sumimasen', 'soo-mee-mah-sen', 'すみません'),
      yes: p('Hai', 'hai', 'はい'),
      no: p('Iie', 'ee-eh', 'いいえ'),
      bye: p('Sayōnara', 'sah-YOH-nah-rah', 'さようなら'),
      english: p('Eigo o hanasemasu ka?', 'AY-go oh hah-nah-seh-mahs kah', '英語を話せますか？'),
      understand: p('Wakarimasen', 'wah-kah-ree-mah-sen', 'わかりません'),
      howmuch: p('Ikura desu ka?', 'ee-koo-rah dess kah', 'いくらですか？'),
      toilet: p('Toire wa doko desu ka?', 'toy-reh wah doh-koh dess kah', 'トイレはどこですか？'),
      bill: p('Okaikei onegaishimasu', 'oh-kai-kay oh-neh-gai-shee-mahs', 'お会計お願いします'),
      cheers: p('Kanpai!', 'kahn-pai', '乾杯'),
    },
  },
  {
    id: 'korean',
    name: 'Korean',
    native: '한국어',
    countries: ['KR'],
    tip: 'Korean has polite and casual forms; these are the polite ones, safe with anyone. Hangul, the alphabet, can be learned in an afternoon and helps with menus and signs. “Jeogiyo” (excuse me) is how you call staff in a restaurant.',
    phrases: {
      hello: p('Annyeonghaseyo', 'ahn-nyong-hah-seh-yo', '안녕하세요'),
      thanks: p('Gamsahamnida', 'kahm-sah-hahm-nee-dah', '감사합니다'),
      please: p('Juseyo', 'joo-seh-yo', '주세요', 'After what you want: “mul juseyo” = water, please'),
      sorry: p('Jeogiyo', 'juh-gee-yo', '저기요', '“Joesonghamnida” (chweh-song-hahm-nee-dah) for sorry'),
      yes: p('Ne', 'neh', '네'),
      no: p('Aniyo', 'ah-nee-yo', '아니요'),
      bye: p('Annyeonghi gyeseyo', 'ahn-nyong-hee gyeh-seh-yo', '안녕히 계세요', 'When you leave; to someone leaving, “annyeonghi gaseyo”'),
      english: p('Yeongeo haseyo?', 'yuhng-uh hah-seh-yo', '영어 하세요?'),
      understand: p('Moreugesseoyo', 'moh-reu-geh-ssuh-yo', '모르겠어요', 'I don’t know / don’t understand'),
      howmuch: p('Eolmayeyo?', 'uhl-mah-yeh-yo', '얼마예요?'),
      toilet: p('Hwajangsil eodiyeyo?', 'hwah-jahng-shil uh-dee-yeh-yo', '화장실 어디예요?'),
      bill: p('Gyesanhae juseyo', 'gyeh-sahn-heh joo-seh-yo', '계산해 주세요'),
      cheers: p('Geonbae!', 'guhn-beh', '건배'),
    },
  },
  {
    id: 'mandarin',
    name: 'Mandarin Chinese',
    native: '中文',
    countries: ['CN', 'TW', 'SG'],
    tip: 'Mandarin has four tones that change the meaning, so expect a few puzzled looks and keep the written characters handy to show. Taiwan uses traditional characters (謝謝 rather than 谢谢). Hong Kong and Macau mostly speak Cantonese.',
    phrases: {
      hello: p('Nǐ hǎo', 'nee how', '你好'),
      thanks: p('Xièxie', 'shyeh-shyeh', '谢谢'),
      please: p('Qǐng', 'ching', '请'),
      sorry: p('Bù hǎoyìsi', 'boo how-ee-suh', '不好意思'),
      yes: p('Duì', 'dway', '对', 'Literally “right”; Mandarin has no single word for yes'),
      no: p('Bù shì', 'boo shir', '不是'),
      bye: p('Zàijiàn', 'dzai-jyen', '再见'),
      english: p('Nǐ huì shuō Yīngyǔ ma?', 'nee hway shwaw ying-yoo mah', '你会说英语吗？'),
      understand: p('Wǒ tīng bù dǒng', 'waw ting boo dong', '我听不懂'),
      howmuch: p('Duōshao qián?', 'dwaw-shaow chyen', '多少钱？'),
      toilet: p('Xǐshǒujiān zài nǎlǐ?', 'shee-show-jyen dzai nah-lee', '洗手间在哪里？'),
      bill: p('Mǎidān', 'my-dahn', '买单'),
      cheers: p('Gānbēi!', 'gahn-bay', '干杯'),
    },
  },
];

const BY_ID = new Map(PHRASE_LANGUAGES.map((l) => [l.id, l]));

/** A language by id ("japanese"). */
export const phraseLanguage = (id: string | undefined | null) => (id ? BY_ID.get(id) : undefined);

/** Phrase languages for a country, the main one first (a country is main where it is listed first). */
export function phraseLanguagesFor(code: string): PhraseLanguage[] {
  const c = code.toUpperCase();
  return PHRASE_LANGUAGES.filter((l) => l.countries.includes(c)).sort((a, b) => a.countries.indexOf(c) - b.countries.indexOf(c));
}

export const phrasesHref = (id: string) => `/resources/tools/phrases?lang=${id}`;

/** One-line text form for Ask AI: "Hello = Konnichiwa (kohn-nee-chee-wah); …". */
export function phrasesText(l: PhraseLanguage, keys: PhraseKey[] = PHRASE_ORDER.map((x) => x.key)): string {
  return keys
    .map((k) => {
      const ph = l.phrases[k];
      const en = PHRASE_ORDER.find((x) => x.key === k)?.en;
      return ph ? `${en} = ${ph.say}${ph.script ? ` ${ph.script}` : ''} (${ph.sounds})` : '';
    })
    .filter(Boolean)
    .join('; ');
}
