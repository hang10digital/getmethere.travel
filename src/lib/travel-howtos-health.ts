import { YELLOW_FEVER_ALL } from './entry-check';
import { countryByCode } from './countries';
import type { TravelHowto } from './travel-howtos';

/**
 * Data health batch 9, part 2 (December 18, 2026): jet lag, medicine, driving, drones, yellow fever and food and
 * water. Every fact was read on the page in `sources` on HEALTH_READ (CDC Yellow Book, State Department, Japan's
 * health ministry, Singapore's HSA, AAA, FAA, UK CAA, EASA). Joined into CHECKED_HOWTOS.
 */

export const HEALTH_READ = '2026-12-18';

const names = (codes: string[]) => codes.map((c) => countryByCode(c)?.name ?? c).join(', ');

// ---------------------------------------------------------------- Jet lag

const jetLag: TravelHowto = {
  id: 'jet-lag',
  group: 'trip',
  title: 'How to beat jet lag: light, sleep, melatonin and a plan by direction',
  blurb: 'Why flying east is harder, how many days it takes to adjust, when to get daylight and when to avoid it, the melatonin dose the CDC suggests, naps, caffeine and how to shift your sleep before you go.',
  cover: { file: 'Sunset_from_a_plane_(Unsplash).jpg', path: 'c/c1', credit: 'Paul-Vincent Roll, CC0' },
  keywords: ['jet lag', 'jetlag', 'jet-lag', 'time zone', 'time zones', 'sleep on the plane', 'sleep on a plane', 'melatonin', 'melatonin dose', 'red-eye', 'red eye', 'overnight flight', 'tired after flight', 'adjust to time', 'how long does jet lag last', 'jet lag east', 'jet lag west'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: HEALTH_READ,
  glance: [
    { icon: 'clock', label: 'Starts at', value: '2+ time zones' },
    { icon: 'plane', label: 'East', value: 'About 1 hour a day' },
    { icon: 'plane', label: 'West', value: 'About 1.5 hours a day' },
    { icon: 'moon', label: 'Melatonin', value: '0.5–1 mg is often enough' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Jet lag comes from crossing **two or more time zones**: your body clock stays on home time and catches up slowly, about **1 hour a day flying east** and **1.5 hours a day flying west**. West is easier because the body clock naturally runs a little longer than 24 hours, so it’s easier to stay up later than to sleep earlier.' },
        { kind: 'p', text: 'Light is the strongest lever: after flying east get bright morning light and avoid evening light; after flying west avoid bright early-morning light.' },
      ],
    },
    {
      heading: 'How long it takes',
      blocks: [
        {
          kind: 'bars',
          items: [3, 6, 9].map((z) => ({ label: `${z} time zones`, value: z, second: Math.round(z / 1.5) })),
          legend: ['Flying east', 'Flying west'],
          suffix: ' days',
          note: 'Rough days to adjust at the CDC’s average rates: 1 hour a day east, 1.5 hours a day west. People vary.',
        },
        { kind: 'tip', title: 'Plan your own trip', text: '[Jet lag planner](/resources/tools/jet-lag): your time zones and direction, with a day-by-day plan.' },
      ],
    },
    {
      heading: 'Before you fly',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Shift your sleep 2–3 days ahead', text: 'Move bedtime 1 hour a day: earlier before flying east, later before flying west.' },
            { title: 'Set your watch on boarding', text: 'Eat and sleep on board as if you were already there.' },
            { title: 'Go easy on alcohol', text: 'It can help you fall asleep but breaks up sleep, and adds to dehydration.' },
          ],
        },
      ],
    },
    {
      heading: 'The first days there',
      blocks: [
        {
          kind: 'table',
          head: ['', 'After flying east', 'After flying west'],
          rows: [
            ['Light', 'Bright light early in the morning; avoid it in the evening', 'Avoid bright early-morning light'],
            ['Sleep', 'Bedtime earlier than you’re used to', 'Stay up to a local bedtime'],
            ['Melatonin', 'Early evening, body-clock time', 'Usually not needed'],
          ],
          note: 'CDC Yellow Book, jet lag disorder, read December 18, 2026.',
        },
        {
          kind: 'cards',
          items: [
            { icon: 'moon', title: 'Nap short', tag: '20–30 min', text: 'Short naps help you stay alert; longer ones get in the way of night sleep.' },
            { icon: 'utensils', title: 'Caffeine by day', tag: 'Stop 6h before bed', text: 'Caffeine lasts about 5 hours in the body, so stop at least 6 hours before bedtime.' },
            { icon: 'sun', title: 'Easy first day', tag: 'Plan it', text: 'Keep day one light: a walk outside, a long lunch, an early night.' },
          ],
        },
      ],
    },
    {
      heading: 'Melatonin and sleeping pills',
      blocks: [
        { kind: 'p', text: 'The CDC says **0.5 to 1 mg of melatonin is often enough**, and doses above 5 mg aren’t recommended. Taken at the wrong time (body-clock midnight to 5 a.m.) it works less well. In the US it’s a supplement, not FDA-regulated, so what’s in the bottle can differ from the label.' },
        { kind: 'warn', title: 'Ask a doctor about sleeping pills', text: 'Prescription sleep medicines can help some travellers, but antihistamines and long-acting sedatives are best avoided. Melatonin needs a prescription in some countries: check before you pack it ([medicine abroad](/how-to/medication-abroad)).' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'How long does jet lag last?', a: 'About a day for each time zone flying east and a little less flying west: the body clock shifts about 1 hour a day east and 1.5 hours a day west.' },
            { q: 'Is jet lag worse flying east or west?', a: 'East. It’s harder to fall asleep earlier than to stay up later.' },
            { q: 'How much melatonin for jet lag?', a: '0.5 to 1 mg is often enough, according to the CDC; doses above 5 mg aren’t recommended.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/tools/jet-lag', icon: 'moon', title: 'Jet lag planner', note: 'How long it lasts and how to beat it.' },
    { href: '/resources/tools/world-clock', icon: 'globe', title: 'World clock', note: 'The time at home and where you’re going.' },
    { href: '/how-to/long-haul-flights', icon: 'plane', title: 'Surviving a long-haul flight', note: 'Seats, sleep and staying comfortable.' },
  ],
  sources: [{ label: 'CDC Yellow Book: jet lag disorder', url: 'https://cdc.gov/yellow-book/hcp/travel-air-sea/jet-lag-disorder.html' }],
};

// ---------------------------------------------------------------- Medicine abroad

const medication: TravelHowto = {
  id: 'medication-abroad',
  group: 'before',
  title: 'Taking medication abroad: Japan, the UAE, Singapore and the rules that catch travellers',
  blurb: 'Some US prescriptions are illegal elsewhere: Adderall in Japan, ADHD and anxiety medicines in the UAE without a permit. How much you can bring, the permits and how far ahead to apply, and how to pack medicine for a trip.',
  cover: { file: 'Detail_facade_Engel_Apotheke_-_Vienna.jpg', path: '7/7d', credit: 'Alberto Fernandez Fernandez, CC BY' },
  keywords: ['medication', 'medicine', 'medicines', 'prescription', 'prescriptions', 'pills', 'insulin', 'adderall', 'adderall japan', 'codeine', 'sudafed', 'controlled drugs', 'bring medicine', 'pharmacy abroad', 'cbd', 'syringes', 'epipen', 'yunyu kakunin-sho', 'medicine japan', 'medicine dubai', 'medicine singapore'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: HEALTH_READ,
  glance: [
    { icon: 'x', label: 'Japan', value: 'Adderall is illegal' },
    { icon: 'clip', label: 'UAE', value: 'Permit for controlled medicines' },
    { icon: 'clock', label: 'Singapore', value: 'Apply 2+ weeks ahead' },
    { icon: 'luggage', label: 'Pack it', value: 'Carry-on, original box' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'A medicine that’s routine at home can be illegal or need a permit somewhere else, and **a US prescription doesn’t change that**: travellers have been arrested and detained for it. Check each country on your trip on its health ministry’s site, apply for any permit weeks ahead, and carry medicine in its original packaging with the prescription.' },
      ],
    },
    {
      heading: 'Japan',
      blocks: [
        { kind: 'p', text: 'The State Department says medicines routinely prescribed in the US, **including Adderall, are illegal in Japan**, and that CBD may be too, depending on its THC. Japan strictly bans importing stimulants and narcotics; a patient can bring them only with permission granted before arriving.' },
        {
          kind: 'table',
          head: ['Medicine', 'Bring without paperwork'],
          rows: [
            ['Prescription medicines', 'Up to 1 month’s supply'],
            ['Self-injection kits, pre-filled syringes', 'Up to 1 month’s supply'],
            ['Creams and other external medicines', 'Up to 24 of each'],
            ['Other medicines (over the counter)', 'Up to 2 months’ supply'],
          ],
          note: 'Japan’s Ministry of Health, Labour and Welfare, read December 18, 2026. More than this needs an Import Confirmation (Yunyu Kakunin-sho), received before you leave; Japan’s US embassy says to apply at least two weeks ahead.',
        },
      ],
    },
    {
      heading: 'United Arab Emirates',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Controlled medicines (opiates, antidepressants, anti-anxiety and ADHD medicines among them) need a **special permit** before you travel.',
            'Medicines not on the pre-approved list are applied for on the Emirates Drug Establishment portal.',
            'Carry a prescription issued in the last 3 months and a medical report from the last year, both stamped by the clinic.',
            '**CBD is not allowed, even with a prescription.** Poppy seeds are banned too.',
          ],
        },
        { kind: 'warn', title: 'Without the papers', text: 'The State Department says you may be refused entry or prosecuted.' },
      ],
    },
    {
      heading: 'Singapore',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Up to **3 months’ supply** of a medicine that isn’t prohibited, with a copy of the prescription or a doctor’s letter. More than 3 months isn’t allowed.',
            'Controlled medicines need **HSA approval: apply at least 2 weeks before** you arrive.',
            'Not allowed: cannabis products, medicated chewing gum, stem-cell products, and nicotine products bought abroad.',
          ],
        },
      ],
    },
    {
      heading: 'Packing medicine',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Keep it in your **carry-on**: a lost bag shouldn’t mean missed doses.',
            'Use the **original packaging** with the pharmacy label.',
            'Bring the prescription or a doctor’s letter listing the generic names and doses.',
            'Liquid medicine over 3.4 oz is allowed through US security: take it out to be screened.',
            'Pack a few days extra in case of delays.',
          ],
        },
        { kind: 'tip', title: 'Time zones and doses', text: 'For time-sensitive medicines (insulin, the pill, seizure medicines), ask your pharmacist how to shift the schedule across time zones.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Can I take Adderall to Japan?', a: 'No. The State Department says Adderall is illegal in Japan, even with a US prescription. Ask your doctor about alternatives well before the trip.' },
            { q: 'How much medicine can I bring to Japan?', a: 'Up to a month’s supply of prescription medicine and two months of over-the-counter medicine without paperwork. More needs an Import Confirmation before you leave.' },
            { q: 'Can I take CBD abroad?', a: 'Not to the UAE, even with a prescription, and possibly not to Japan. Leave it at home.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/carry-on-rules', icon: 'luggage', title: 'Carry-on rules', note: 'Medicine and liquids through security.' },
    { href: '/resources/countries', icon: 'globe', title: 'Travel advisories and visas', note: 'Every country’s entry rules.' },
    { href: '/how-to/travel-insurance', icon: 'shield', title: 'Travel insurance', note: 'Medical cover abroad.' },
  ],
  sources: [
    { label: 'US State Department: Japan', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Japan.html' },
    { label: 'Japan MHLW: bringing medicines for personal use', url: 'https://www.mhlw.go.jp/english/policy/health-medical/pharmaceuticals/01.html' },
    { label: 'Embassy of Japan in the US: bringing medications', url: 'https://www.us.emb-japan.go.jp/itpr_en/bringing-medications-to-japan.html' },
    { label: 'US State Department: United Arab Emirates', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/UnitedArabEmirates.html' },
    { label: 'Singapore HSA: travelling with medication', url: 'https://www.hsa.gov.sg/travelling-with-medication-and-medical-devices/personal-medications/' },
    { label: 'TSA: travelling with medication', url: 'https://www.tsa.gov/travel/frequently-asked-questions/i-am-traveling-medication-are-there-any-requirements-i-should-be' },
  ],
};

// ---------------------------------------------------------------- Driving abroad

const driving: TravelHowto = {
  id: 'driving-abroad',
  group: 'before',
  title: 'Driving abroad: International Driving Permits, insurance and local rules',
  blurb: 'Do you need an International Driving Permit? Where to get one ($20 from AAA), where it’s required (Japan), why your US car insurance may not cover you, Mexico’s insurance rule, and camera fines in Italy’s old towns.',
  cover: { file: 'Brenner-Autobahn_mit_der_Europabrücke_bei_Patsch.jpg', path: '3/33', credit: 'Ralf Pfeifer, CC BY-SA' },
  keywords: ['driving abroad', 'drive abroad', 'international driving permit', 'idp', 'idp aaa', 'driving permit', 'drive in europe', 'drive in japan', 'drive in mexico', 'drive in italy', 'ztl', 'drive on the left', 'tolls', 'vignette', 'speed cameras', 'driving licence', "driver's license abroad", 'mexican car insurance'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: HEALTH_READ,
  glance: [
    { icon: 'clip', label: 'IDP', value: '$20 from AAA or AATA' },
    { icon: 'x', label: 'Japan', value: 'IDP required' },
    { icon: 'shield', label: 'Mexico', value: 'Mexican insurance required' },
    { icon: 'check', label: 'Carry', value: 'Your US licence too' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'An **International Driving Permit (IDP)** translates your licence; you carry it with your US licence. In the US only **AAA and the American Automobile Touring Alliance (AATA)** issue them, so ignore other sellers. AAA charges $20 and the permit is recognised in about 150 countries.' },
      ],
    },
    {
      heading: 'Getting an IDP',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Online', text: 'At AAA-IDP.com with a phone photo ($20 + $10 photo fee + shipping). Allow 5 business days plus shipping.' },
            { title: 'In person', text: 'At a AAA branch with two passport photos. Best if you need it within 7 business days.' },
            { title: 'By mail', text: 'Form, two signed passport photos, $20 and a copy of both sides of your licence.' },
          ],
        },
        { kind: 'note', title: 'Not too early', text: 'AAA won’t issue an IDP more than 6 months before the date you want it to start.' },
      ],
    },
    {
      heading: 'Country rules for US drivers',
      blocks: [
        {
          kind: 'table',
          head: ['Country', 'What the State Department says'],
          rows: [
            ['**Japan**', 'Short-term visitors must have an IDP from AAA or AATA, got before arriving. IDPs from the internet or other groups aren’t valid'],
            ['**Mexico**', 'US licences are valid. Mexican car insurance is required for all vehicles; uninsured drivers in an accident may be arrested, whoever is at fault'],
            ['**Italy**', 'Cameras fine cars driving into permit-only historic town centres; fines are sent to your home in the US'],
          ],
          note: 'Each country’s page on travel.state.gov, read December 18, 2026. AAA notes Hungary recognises an IDP but not a US licence, and Spain requires a translation.',
        },
        { kind: 'warn', title: 'Your US insurance may not cover you', text: 'The State Department warns US auto insurance may not cover you abroad, and even where it does, may not meet local rules. Check with your insurer and read the rental company’s cover.' },
      ],
    },
    {
      heading: 'Before you drive',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Licence and IDP (where needed) in the car, plus your passport.',
            'Insurance that’s valid in that country, from your insurer, card or the rental company.',
            'Read up on local traffic laws: speed limits, right of way, alcohol limits.',
            'Always wear a seatbelt.',
          ],
        },
        { kind: 'tip', title: 'Rental car cover', text: 'Some cards cover damage to a rental car: see [credit card travel insurance](/how-to/card-trip-protection) and [rental car companies compared](/how-to/rental-car-companies).' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Where do I get an International Driving Permit in the US?', a: 'Only from AAA or AATA. AAA charges $20, online, in person or by mail.' },
            { q: 'Do I need an IDP for Japan?', a: 'Yes. Short-term visitors need an IDP from AAA or AATA, obtained before arriving.' },
            { q: 'Does my US car insurance work in Mexico?', a: 'Mexican car insurance is required for all vehicles, so buy a Mexican policy.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/rental-car-companies', icon: 'car', title: 'Rental car companies compared', note: 'Hidden fees and who charges what.' },
    { href: '/how-to/card-trip-protection', icon: 'wallet', title: 'Card rental car cover', note: 'When your card covers the car.' },
    { href: '/resources/tools/drive-time', icon: 'car', title: 'Drive time', note: 'How long the drive is.' },
  ],
  sources: [
    { label: 'US State Department: driving and road safety abroad', url: 'https://travel.state.gov/content/travel/en/international-travel/before-you-go/driving-and-road-safety.html' },
    { label: 'AAA: International Driving Permit', url: 'https://www.aaa.com/vacation/idpf.html' },
    { label: 'US State Department: Japan', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Japan.html' },
    { label: 'US State Department: Mexico', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Mexico.html' },
    { label: 'US State Department: Italy', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Italy.html' },
  ],
};

// ---------------------------------------------------------------- Drones

const drones: TravelHowto = {
  id: 'drone-rules',
  group: 'before',
  title: 'Travelling with a drone: US, UK and EU rules for visitors',
  blurb: 'What you need to fly a drone on holiday: the FAA’s TRUST test and 250 g registration at home, the UK’s Flyer ID and Operator ID (from 100 g), EU registration for visitors, and packing drone batteries.',
  cover: { file: 'Drone_with_GoPro_digital_camera_mounted_underneath_-_22_April_2013.jpg', path: 'd/d2', credit: 'Don McCullough, CC BY' },
  keywords: ['drone', 'drones', 'dji', 'fly a drone', 'drone rules', 'drone laws', 'drone registration', 'drone batteries', 'aerial photos', 'dji mini', 'flyer id', 'operator id', 'trust test', 'drone uk', 'drone europe', 'drone abroad'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: HEALTH_READ,
  glance: [
    { icon: 'check', label: 'US', value: 'TRUST test; register 250 g+' },
    { icon: 'clip', label: 'UK', value: 'UK IDs, even for visitors' },
    { icon: 'globe', label: 'EU', value: 'Register in your first country' },
    { icon: 'luggage', label: 'Batteries', value: 'Carry-on only' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Every country sets its own drone rules, and **your US registration doesn’t carry over**. The UK wants its own IDs from visitors; the EU wants you to register in the first EU country you fly in, which then covers the rest. Drone batteries are spare lithium batteries: carry-on only.' },
      ],
    },
    {
      heading: 'United States (FAA, recreational flyers)',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Pass the free online **TRUST** test and carry proof when you fly.',
            '**Register** a drone of 250 g (0.55 lb) or more, carry proof, and mark the number on the outside.',
            'Registered drones must broadcast **Remote ID**, unless flown at an FAA-recognised identification area.',
            'Stay at or below **400 ft** in uncontrolled airspace and keep the drone in sight.',
            'Near airports (controlled airspace) you need FAA authorisation first, through LAANC or DroneZone.',
          ],
        },
      ],
    },
    {
      heading: 'United Kingdom',
      blocks: [
        {
          kind: 'table',
          head: ['Drone', 'Flyer ID', 'Operator ID'],
          rows: [
            ['250 g to under 25 kg', 'Required', 'Required'],
            ['100 g to under 250 g, with a camera', 'Required', 'Required'],
            ['100 g to under 250 g, no camera', 'Required', 'Optional'],
            ['Under 100 g', 'Recommended', 'Optional'],
          ],
          note: 'UK Civil Aviation Authority, read December 18, 2026. The CAA doesn’t recognise overseas registrations: visitors get both IDs from the CAA before flying.',
        },
      ],
    },
    {
      heading: 'European Union',
      blocks: [
        { kind: 'p', text: 'Non-EU visitors register as a drone operator with the aviation authority of the **first EU (EASA) country they’ll fly in**; that registration then works in the other EASA countries. You also take the online drone pilot training and exam for the European certificate, offered in English by some authorities.' },
        { kind: 'note', title: 'Local bans', text: 'Cities, national parks and sites often restrict drones on top of national rules. Check the local authority before you fly.' },
      ],
    },
    {
      heading: 'Flying with the drone',
      blocks: [
        {
          kind: 'checklist',
          items: [
            'Spare drone batteries go in your carry-on, never checked, with terminals protected.',
            'Batteries over 100 Wh need airline approval, and from January 1, 2027 IATA bans power banks over 100 Wh.',
            'The drone itself can go in checked or cabin bags; check your airline.',
          ],
        },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Do I need to register my DJI Mini in the UK?', a: 'Yes if it has a camera: drones from 100 g with a camera need a Flyer ID and an Operator ID from the CAA, even for visitors.' },
            { q: 'Does my FAA registration work abroad?', a: 'No. The UK doesn’t recognise overseas registrations, and the EU wants you to register in the first country you fly in.' },
            { q: 'Can I check drone batteries?', a: 'No. Spare lithium batteries go in the cabin only.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/carry-on-rules', icon: 'luggage', title: 'Carry-on rules', note: 'Batteries and power banks.' },
    { href: '/how-to/adapters-and-power-banks', icon: 'plug', title: 'Adapters and power banks', note: 'Charging abroad.' },
  ],
  sources: [
    { label: 'FAA: recreational flyers', url: 'https://www.faa.gov/uas/recreational_flyers' },
    { label: 'UK CAA: registering to fly drones', url: 'https://www.caa.co.uk/drones/open-category/getting-started-with-drones-and-model-aircraft/registering-to-fly-drones-and-model-aircraft/' },
    { label: 'EASA: travelling with drones', url: 'https://www.easa.europa.eu/en/light/topics/travelling-drones' },
    { label: 'FAA PackSafe: lithium batteries', url: 'https://www.faa.gov/hazmat/packsafe/lithium-batteries' },
    { label: 'IATA: DGR 68th edition significant changes', url: 'https://www.iata.org/contentassets/852fbcbda9c540b893adee66e9ad81ad/dgr-68-en-significant-changes.pdf' },
  ],
};

// ---------------------------------------------------------------- Yellow fever and health entry rules

const healthEntry: TravelHowto = {
  id: 'health-entry-rules',
  group: 'before',
  title: 'Yellow fever certificates and health rules for entry: which countries ask',
  blurb: 'The 21 countries that want proof of yellow fever vaccination from every traveller, when the certificate becomes valid, why one dose now lasts for life, medical waivers, and malaria and other vaccines to ask a travel clinic about.',
  cover: { file: 'Yellow_fever_vaccine.jpg', path: '8/82', credit: 'Dvortygirl, CC BY-SA' },
  keywords: ['yellow fever', 'yellow fever certificate', 'yellow card', 'vaccination certificate', 'vaccine', 'vaccines', 'vaccinations', 'jabs', 'shots for travel', 'travel clinic', 'malaria', 'malaria tablets', 'icvp', 'health entry', 'proof of vaccination', 'do i need vaccines'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: HEALTH_READ,
  glance: [
    { icon: 'clip', label: 'Required by', value: `${YELLOW_FEVER_ALL.length} countries, from all` },
    { icon: 'clock', label: 'Valid from', value: '10 days after the jab' },
    { icon: 'check', label: 'Lasts', value: 'For life' },
    { icon: 'users', label: 'Age', value: 'From 9 months' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Most travel vaccines are advice. **Yellow fever** is the exception: some countries won’t let you in without the yellow International Certificate of Vaccination or Prophylaxis (ICVP), and more ask for it if you arrive from a country with yellow fever. Get the jab at least **10 days before you arrive**; one dose now counts for life.' },
      ],
    },
    {
      heading: 'Countries that ask every traveller',
      blocks: [
        {
          kind: 'table',
          head: ['Region', 'Countries'],
          rows: [
            ['Africa', names(YELLOW_FEVER_ALL.filter((c) => !['BO', 'GF'].includes(c)))],
            ['The Americas', names(['BO', 'GF'])],
          ],
          note: 'CDC Yellow Book table 4.21.4, last reviewed September 2024, read December 18, 2026. Many more countries ask only if you arrive from a country with yellow fever: check each country’s embassy.',
        },
        { kind: 'note', title: 'We flag it on your trips', text: 'If a trip includes one of these countries, your trip page and Trip check tell you, with an Add to To do button.' },
      ],
    },
    {
      heading: 'Getting the certificate',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Get it at least 10 days before you arrive', text: 'A completed certificate is valid from 10 days after the first dose.' },
            { title: 'One dose lasts for life', text: 'A completed ICVP is valid for life, and countries can’t require a new dose because the last one was more than 10 years ago.' },
            { title: 'Go to an approved clinic', text: 'Only registered yellow fever centres can give it and sign the card.' },
            { title: 'Carry the original', text: 'Keep the yellow card with your passport.' },
          ],
        },
        { kind: 'warn', title: 'Can’t have the vaccine?', text: 'Only medical reasons count. The doctor fills in the certificate’s medical contraindication section and gives you a signed, dated waiver letter. Some countries don’t accept waivers: check with the embassy.' },
        { kind: 'p', text: 'The vaccine is recommended from 9 months old in risk areas; babies of 6 to 8 months and adults 60 and over need a doctor’s judgement, and under 6 months it isn’t given.' },
      ],
    },
    {
      heading: 'Other vaccines and malaria',
      blocks: [
        { kind: 'p', text: 'There’s no malaria entry rule, but tablets and bite prevention matter in risk areas. The CDC lists yellow fever and malaria advice country by country: see a travel clinic 4 to 6 weeks before a trip to the tropics with that page open.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Which countries require a yellow fever certificate?', a: `From every arriving traveller: ${names(YELLOW_FEVER_ALL)}. Many more if you arrive from a yellow fever country.` },
            { q: 'Does the yellow fever vaccine expire?', a: 'No. A completed certificate is valid for life.' },
            { q: 'How long before travel should I get it?', a: 'At least 10 days before you arrive: the certificate is valid from day 10.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/resources/countries', icon: 'globe', title: 'Travel advisories and visas', note: 'Every country’s entry rules.' },
    { href: '/how-to/medication-abroad', icon: 'clip', title: 'Medicine abroad', note: 'Prescriptions that need permits.' },
    { href: '/how-to/food-and-water-safety', icon: 'utensils', title: 'Food and water safety', note: 'Staying well on the trip.' },
  ],
  sources: [
    { label: 'CDC Yellow Book: yellow fever', url: 'https://www.cdc.gov/yellow-book/hcp/travel-associated-infections-diseases/yellow-fever.html' },
    { label: 'CDC Yellow Book: yellow fever and malaria information, by country', url: 'https://www.cdc.gov/yellow-book/hcp/preparing-international-travelers/yellow-fever-vaccine-and-malaria-prevention-information-by-country.html' },
  ],
};

// ---------------------------------------------------------------- Food and water

const foodWater: TravelHowto = {
  id: 'food-and-water-safety',
  group: 'trip',
  title: 'Food and water safety abroad, and what to do about travellers’ diarrhoea',
  blurb: 'What to eat and drink where tap water isn’t safe, ice, street food and fruit, how common travellers’ diarrhoea is (30–70% on a two-week trip), how long it lasts, rehydration and loperamide doses, and when to see a doctor.',
  cover: { file: 'Street_food_vendor_in_Cambodia.jpg', path: 'f/fc', credit: 'Oliver Spalt, CC BY' },
  keywords: ['tap water', 'drink the water', 'safe to drink', 'street food', 'food poisoning', 'travellers diarrhea', "traveler's diarrhea", 'travelers diarrhea', 'travellers diarrhoea', 'delhi belly', 'upset stomach', 'ice cubes', 'salad abroad', 'imodium', 'loperamide', 'pepto bismol', 'oral rehydration'],
  checked: 'December 2026',
  updated: 'December 2026',
  read: HEALTH_READ,
  glance: [
    { icon: 'info', label: 'How common', value: '30–70% in two weeks' },
    { icon: 'clock', label: 'Usually lasts', value: '2–7 days' },
    { icon: 'check', label: 'Safe drinks', value: 'Sealed or carbonated' },
    { icon: 'x', label: 'Skip', value: 'Ice, salads, raw food' },
  ],
  sections: [
    {
      heading: 'The short answer',
      blocks: [
        { kind: 'p', text: 'Where tap water may be unsafe, drink **factory-sealed bottled water, canned or carbonated drinks, or hot tea and coffee**; skip ice unless you know it’s made with safe water. Eat food that’s fully cooked and served hot, and fruit you peel yourself. Even so, **30% to 70%** of travellers get diarrhoea on a two-week trip, depending on where and when.' },
      ],
    },
    {
      heading: 'What to eat and drink',
      blocks: [
        {
          kind: 'compare',
          good: { title: 'Usually safe', items: ['Food fully cooked and served hot', 'Fruit you peel yourself, rinsed in safe water', 'Pasteurised milk', 'Sealed bottled, canned or carbonated drinks', 'Tea and coffee made with boiled water'] },
          poor: { title: 'Riskier', items: ['Salads and raw vegetables', 'Raw or undercooked meat, fish, shellfish and eggs', 'Unpasteurised milk and juice', 'Ice made with tap water', 'Street food (fully cooked and hot is safest)'] },
        },
        { kind: 'tip', title: 'Wipe the can', text: 'Wipe and dry the outside of a can or bottle before you drink from it. Alcohol in a drink doesn’t make contaminated ice safe.' },
        { kind: 'p', text: 'Where the tap water isn’t safe, keep it out of your mouth in the shower too. Hand sanitiser with at least 60% alcohol helps when you can’t wash with soap.' },
      ],
    },
    {
      heading: 'If you get ill',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Drink to replace what you lose', text: 'Oral rehydration salts in about 1 litre of boiled or treated water; for mild cases any drink you like, including sports drinks.' },
            { title: 'Loperamide for mild cases', text: 'The CDC’s dose: 4 mg to start, then 2 mg after each loose stool, no more than 16 mg in 24 hours. Not with bloody diarrhoea or a fever.' },
            { title: 'See a doctor', text: 'With a fever or blood, if it stops you doing anything, or if it lasts more than 2 weeks. A doctor may prescribe an antibiotic, which shortens it by 1 to 2 days.' },
          ],
        },
        { kind: 'table', head: ['Cause', 'Usually lasts'], rows: [['Virus', '2–3 days'], ['Bacteria (untreated)', '3–7 days'], ['Parasites (untreated)', 'Weeks to months']], note: 'CDC Yellow Book, travellers’ diarrhoea, read December 18, 2026.' },
        { kind: 'note', title: 'Bismuth (Pepto-Bismol)', text: 'Taken to prevent it, bismuth subsalicylate cut cases by about half in studies in Mexico. It isn’t for children under 12, pregnancy, aspirin allergy, gout, kidney problems or people on blood thinners. Evidence for probiotics is inconclusive.' },
      ],
    },
    {
      heading: 'Questions people ask',
      blocks: [
        {
          kind: 'faq',
          items: [
            { q: 'Is ice safe abroad?', a: 'Only if you’re reasonably sure it was made with safe water. Ask for drinks without ice where tap water isn’t safe.' },
            { q: 'How long does travellers’ diarrhoea last?', a: 'Viral cases 2–3 days, bacterial ones 3–7 days untreated. See a doctor if it lasts more than 2 weeks.' },
            { q: 'How much Imodium (loperamide) can I take?', a: 'The CDC’s dose is 4 mg first, then 2 mg after each loose stool, up to 16 mg a day; not with a fever or blood.' },
          ],
        },
      ],
    },
  ],
  tools: [
    { href: '/how-to/health-entry-rules', icon: 'clip', title: 'Yellow fever and health rules', note: 'Vaccines and entry certificates.' },
    { href: '/how-to/travel-insurance', icon: 'shield', title: 'Travel insurance', note: 'Medical cover abroad.' },
    { href: '/resources/tools/emergency', icon: 'phone', title: 'Emergency numbers', note: 'Police, ambulance and fire.' },
  ],
  sources: [
    { label: 'CDC Yellow Book: food and water precautions', url: 'https://cdc.gov/yellow-book/hcp/preparing-international-travelers/food-and-water-precautions-for-travelers.html' },
    { label: 'CDC Yellow Book: travelers’ diarrhea', url: 'https://www.cdc.gov/yellow-book/hcp/preparing-international-travelers/travelers-diarrhea.html' },
  ],
};

export const HEALTH_HOWTOS: TravelHowto[] = [jetLag, medication, driving, drones, healthEntry, foodWater];
