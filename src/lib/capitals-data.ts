/**
 * Capital cities of the UN's 195 countries (one each; the seat of government where it differs from the
 * official capital in everyday travel terms, e.g. Amsterdam, Bern). "CODE Name" per entry.
 */
export const CAPITALS =
  'AF Kabul,AL Tirana,DZ Algiers,AD Andorra la Vella,AO Luanda,AG Saint John’s,AR Buenos Aires,AM Yerevan,AU Canberra,AT Vienna,' +
  'AZ Baku,BS Nassau,BH Manama,BD Dhaka,BB Bridgetown,BY Minsk,BE Brussels,BZ Belmopan,BJ Porto-Novo,BT Thimphu,' +
  'BO Sucre,BA Sarajevo,BW Gaborone,BR Brasília,BN Bandar Seri Begawan,BG Sofia,BF Ouagadougou,BI Gitega,CV Praia,KH Phnom Penh,' +
  'CM Yaoundé,CA Ottawa,CF Bangui,TD N’Djamena,CL Santiago,CN Beijing,CO Bogotá,KM Moroni,CG Brazzaville,CD Kinshasa,' +
  'CR San José,CI Yamoussoukro,HR Zagreb,CU Havana,CY Nicosia,CZ Prague,DK Copenhagen,DJ Djibouti,DM Roseau,DO Santo Domingo,' +
  'EC Quito,EG Cairo,SV San Salvador,GQ Malabo,ER Asmara,EE Tallinn,SZ Mbabane,ET Addis Ababa,FJ Suva,FI Helsinki,' +
  'FR Paris,GA Libreville,GM Banjul,GE Tbilisi,DE Berlin,GH Accra,GR Athens,GD Saint George’s,GT Guatemala City,GN Conakry,' +
  'GW Bissau,GY Georgetown,HT Port-au-Prince,HN Tegucigalpa,HU Budapest,IS Reykjavik,IN New Delhi,ID Jakarta,IR Tehran,IQ Baghdad,' +
  'IE Dublin,IL Jerusalem,IT Rome,JM Kingston,JP Tokyo,JO Amman,KZ Astana,KE Nairobi,KI Tarawa,KP Pyongyang,' +
  'KR Seoul,KW Kuwait City,KG Bishkek,LA Vientiane,LV Riga,LB Beirut,LS Maseru,LR Monrovia,LY Tripoli,LI Vaduz,' +
  'LT Vilnius,LU Luxembourg,MG Antananarivo,MW Lilongwe,MY Kuala Lumpur,MV Malé,ML Bamako,MT Valletta,MH Majuro,MR Nouakchott,' +
  'MU Port Louis,MX Mexico City,FM Palikir,MD Chișinău,MC Monaco,MN Ulaanbaatar,ME Podgorica,MA Rabat,MZ Maputo,MM Naypyidaw,' +
  'NA Windhoek,NR Yaren,NP Kathmandu,NL Amsterdam,NZ Wellington,NI Managua,NE Niamey,NG Abuja,MK Skopje,NO Oslo,' +
  'OM Muscat,PK Islamabad,PW Ngerulmud,PS Ramallah,PA Panama City,PG Port Moresby,PY Asunción,PE Lima,PH Manila,PL Warsaw,' +
  'PT Lisbon,QA Doha,RO Bucharest,RU Moscow,RW Kigali,KN Basseterre,LC Castries,VC Kingstown,WS Apia,SM San Marino,' +
  'ST São Tomé,SA Riyadh,SN Dakar,RS Belgrade,SC Victoria,SL Freetown,SG Singapore,SK Bratislava,SI Ljubljana,SB Honiara,' +
  'SO Mogadishu,ZA Pretoria,SS Juba,ES Madrid,LK Colombo,SD Khartoum,SR Paramaribo,SE Stockholm,CH Bern,SY Damascus,' +
  'TJ Dushanbe,TZ Dodoma,TH Bangkok,TL Dili,TG Lomé,TO Nukuʻalofa,TT Port of Spain,TN Tunis,TR Ankara,TM Ashgabat,' +
  'TV Funafuti,UG Kampala,UA Kyiv,AE Abu Dhabi,GB London,US Washington,UY Montevideo,UZ Tashkent,VU Port Vila,VA Vatican City,' +
  'VE Caracas,VN Hanoi,YE Sanaa,ZM Lusaka,ZW Harare';

/** The world's biggest cities (metro areas of about 10 million or more). "CODE Name" per entry. */
export const MEGACITIES =
  'JP Tokyo,IN Delhi,CN Shanghai,BD Dhaka,BR São Paulo,EG Cairo,MX Mexico City,CN Beijing,IN Mumbai,JP Osaka,' +
  'CN Chongqing,PK Karachi,CD Kinshasa,NG Lagos,TR Istanbul,AR Buenos Aires,IN Kolkata,PH Manila,CN Guangzhou,CN Tianjin,' +
  'BR Rio de Janeiro,PK Lahore,IN Bengaluru,CN Shenzhen,RU Moscow,IN Chennai,CO Bogotá,FR Paris,ID Jakarta,PE Lima,' +
  'TH Bangkok,IN Hyderabad,KR Seoul,JP Nagoya,GB London,CN Chengdu,IR Tehran,VN Ho Chi Minh City,AO Luanda,US New York,' +
  'US Los Angeles,CN Wuhan';

/**
 * Wonders and world-famous sights, matched in the names of plans (lower case words). The first eight are the
 * New Seven Wonders plus the Great Pyramid; the rest are icons.
 */
export const WONDERS: { name: string; match: RegExp }[] = [
  { name: 'Great Wall of China', match: /great wall/ },
  { name: 'Petra', match: /\bpetra\b/ },
  { name: 'Colosseum', match: /colosseum|colosseo/ },
  { name: 'Chichén Itzá', match: /chich[eé]n itz[aá]/ },
  { name: 'Machu Picchu', match: /machu picchu/ },
  { name: 'Taj Mahal', match: /taj mahal/ },
  { name: 'Christ the Redeemer', match: /christ the redeemer|cristo redentor/ },
  { name: 'Pyramids of Giza', match: /pyramids? of giza|giza pyramid|great pyramid/ },
];

export const ICONS: { name: string; match: RegExp }[] = [
  { name: 'Eiffel Tower', match: /eiffel/ },
  { name: 'Statue of Liberty', match: /statue of liberty/ },
  { name: 'Big Ben', match: /big ben|houses of parliament|palace of westminster/ },
  { name: 'Sydney Opera House', match: /sydney opera house/ },
  { name: 'Golden Gate Bridge', match: /golden gate bridge/ },
  { name: 'Burj Khalifa', match: /burj khalifa/ },
  { name: 'Angkor Wat', match: /angkor/ },
  { name: 'Stonehenge', match: /stonehenge/ },
  { name: 'Sagrada Família', match: /sagrada fam[ií]lia/ },
  { name: 'Acropolis', match: /acropolis|parthenon/ },
  { name: 'Mount Fuji', match: /mount fuji|mt\.? fuji|fujisan/ },
  { name: 'Grand Canyon', match: /grand canyon/ },
  { name: 'Niagara Falls', match: /niagara falls/ },
  { name: 'Uluru', match: /uluru|ayers rock/ },
  { name: 'Leaning Tower of Pisa', match: /tower of pisa|leaning tower/ },
  { name: 'Louvre', match: /\blouvre\b/ },
  { name: 'Alhambra', match: /alhambra/ },
  { name: 'Neuschwanstein', match: /neuschwanstein/ },
  { name: 'Hagia Sophia', match: /hagia sophia|ayasofya/ },
  { name: 'Victoria Falls', match: /victoria falls/ },
  { name: 'Iguazu Falls', match: /igua[zç]u/ },
  { name: 'Forbidden City', match: /forbidden city/ },
  { name: 'Times Square', match: /times square/ },
  { name: 'Mount Everest', match: /everest/ },
  { name: 'Sistine Chapel', match: /sistine/ },
  { name: 'Brandenburg Gate', match: /brandenburg gate/ },
  { name: 'Table Mountain', match: /table mountain/ },
  { name: 'Ha Long Bay', match: /ha ?long bay/ },
  { name: 'Galápagos', match: /gal[aá]pagos/ },
];
