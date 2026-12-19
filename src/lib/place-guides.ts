/**
 * Written guides for places (sights, museums, parks), shown on the place's own page above the travellers'
 * section. Pure data, safe for API functions (content-page.ts reads it for crawler HTML).
 *
 * Guides are keyed by Wikidata id, not by our slug, so a guide finds its place even when the catalog row
 * was named after a sample plan ("Eiffel Tower second floor") or is renamed later.
 *
 * Sizes (Mark, 2026-12-18): Short / Regular / Full with no word limits; each place aims for the size its
 * fame calls for (placeSize in content-levels.ts). Icons (Eiffel Tower, Statue of Liberty) are Full.
 *
 * The strict standard (data-health.md): every fact read on the listed pages on the `read` date, at least
 * one of them official (the site that runs the place, or a government page). Prices and hours change, so
 * they carry the page they came from; nothing is written from memory.
 */
import type { LearnBlock } from './rewards-learn';
import type { LineIconName } from '@/components/line-icon';

export type PlaceGuideSize = 'short' | 'regular' | 'full';

export type PlaceGuide = {
  /** Wikidata id of the place ("Q243"). */
  q: string;
  /** The place's proper name, for headings ("Eiffel Tower"). */
  name: string;
  size: PlaceGuideSize;
  /** One or two sentences: what it is and why people go. */
  blurb: string;
  /** At a glance: a few words each (hours, price from, time needed, getting there). */
  glance: { icon: LineIconName; label: string; value: string }[];
  sections: { heading: string; blocks: LearnBlock[] }[];
  /** Every page a fact came from. The first official one is listed first. */
  sources: { label: string; url: string; official?: boolean }[];
  /** The day every source was read (ISO date). */
  read: string;
};

export const PLACE_GUIDES: PlaceGuide[] = [
  {
    q: 'Q243',
    name: 'Eiffel Tower',
    size: 'full',
    blurb:
      'Gustave Eiffel\u2019s 330-metre wrought iron tower, built for the 1889 World\u2019s Fair and the most-visited paid monument in the world. You can climb or ride to the second floor and take a lift to the top platform, 276 m up; the gardens and esplanade underneath are free.',
    glance: [
      { icon: 'banknote', label: 'Adult tickets', value: '€15.20 stairs to 2nd floor, €37.70 lift to the top (from Jan 11, 2027)' },
      { icon: 'calendar', label: 'Book ahead', value: 'Lift tickets up to 90 days ahead, stairs up to 60' },
      { icon: 'clock', label: 'Hours', value: '9:30 am to midnight, last ascent 10:45 pm (week of Dec 19, 2026)' },
      { icon: 'shield', label: 'Security', value: 'Allow 15–20 minutes; ID for every ticket holder' },
      { icon: 'train', label: 'Nearest stations', value: 'RER C Champ de Mars–Tour Eiffel (5 min), Metro 6 Bir-Hakeim (11 min)' },
      { icon: 'up', label: 'Height', value: '330 m; top platform 276 m' },
    ],
    sections: [
      {
        heading: 'Tickets and prices',
        blocks: [
          {
            kind: 'p',
            text: 'There are four ways up: lift or stairs to the second floor, and lift or stairs-then-lift to the top. The top is only reached by lift, changing at the second floor. Official tickets are sold at ticket.toureiffel.paris and at the tower\u2019s ticket offices at the same price; combo packages (champagne, brunch, guided tours) are online only.',
          },
          {
            kind: 'table',
            head: ['Ticket', 'Adult', 'Youth 12\u201324', 'Child 4\u201311 / disabled'],
            rows: [
              ['**Stairs to 2nd floor**', '€15.20', '€7.60', '€4.00'],
              ['**Lift to 2nd floor**', '€24.10', '€12.10', '€6.20'],
              ['**Stairs to 2nd + lift to top**', '€28.80', '€14.40', '€7.20'],
              ['**Lifts to the top**', '€37.70', '€18.90', '€9.40'],
            ],
            note: '2027 prices, for visits from January 11, 2027. Until then: stairs to 2nd €14.80, lift to 2nd €23.50, stairs + lift to top €28.00, lifts to top €36.70 (adults). Under 4s go free but need their own free ticket. The disabled rate covers the visitor with a disability card and one companion.',
          },
          {
            kind: 'table',
            head: ['Package (2027)', 'Adult', 'Youth 12\u201324'],
            rows: [
              ['Top by lift + a glass of champagne', '€61.70', '€33.40'],
              ['Guided tour, 2nd floor + top', '€67.70', '€48.90'],
              ['Top by lift + brunch at Madame Brasserie', '€122.70', '€103.90'],
            ],
          },
          {
            kind: 'tip',
            title: 'Sold out online?',
            text: 'Same-day e-tickets sometimes appear online, and the ticket offices sell on-site tickets once online slots are gone. June to September, school holidays and public holidays are busiest, so book as soon as your dates open.',
          },
        ],
      },
      {
        heading: 'Getting in',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Come at your ticket time', text: 'Join the "Visitors with tickets" line under the tower at the time on your e-ticket.' },
              { title: 'Entrance 1 (South) or 2 (East)', text: 'Security takes 10 to 20 minutes. Then lift ticket holders go to the green kiosk, stairs ticket holders to the blue one.' },
              { title: 'Have ID and a PDF ticket', text: 'Every ticket holder, children included, needs valid ID. Wallet-app passes are not accepted: open the PDF and turn your screen brightness up.' },
              { title: 'Start high, work down', text: 'The tower suggests going to the top or the second floor first, then coming down level by level.' },
            ],
          },
          {
            kind: 'warn',
            title: 'Leave big bags behind',
            text: 'Large luggage and pets (except service animals) are not allowed, and there is no left-luggage office. Bags may be searched. The top can be closed in bad weather or at peak times, and the stairs sometimes close at 6 pm.',
          },
        ],
      },
      {
        heading: 'Stairs or lift?',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'route', title: 'Stairs', text: 'About \u20ac9 cheaper than the lift to the second floor. Over 300 steps to the first floor and over 300 more to the second, about 15\u201320 minutes a level. Book up to 60 days ahead.' },
              { icon: 'up', title: 'Lift', text: 'The only way to the top platform, and the way up for anyone with limited mobility. Book up to 90 days ahead.' },
            ],
          },
          {
            kind: 'note',
            title: 'Accessibility',
            text: 'The first floor and the lower part of the second floor are wheelchair accessible by lift. The top and the stairs are closed to people with reduced mobility or on crutches, for safety reasons.',
          },
        ],
      },
      {
        heading: 'What is on each level',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'utensils', title: 'First floor, 57 m', text: 'Madame Brasserie, Thierry Marx\u2019s restaurant (book separately), a buffet and shops. A glass floor was added here in the 2014 refurbishment.' },
              { icon: 'eye', title: 'Second floor', text: 'The best views of Paris\u2019s rooftops, Le Jules Verne, Fr\u00e9d\u00e9ric Anton\u2019s fine-dining restaurant about 125 m up, Pierre Herm\u00e9\u2019s macaron bar on the lower level, a buffet and shops.' },
              { icon: 'up', title: 'Top, 276 m', text: 'The highest public observation deck in the European Union, with a champagne bar (also alcohol-free drinks).' },
            ],
          },
          {
            kind: 'p',
            text: 'On the esplanade at ground level you will find the west-pillar information desk, free Wi-Fi, toilets with a baby-changing table, buffets and shops. There are seven shops in all across the esplanade and the first two floors.',
          },
        ],
      },
      {
        heading: 'Getting there',
        blocks: [
          {
            kind: 'table',
            head: ['Station', 'Line', 'Walk'],
            rows: [
              ['Champ de Mars\u2013Tour Eiffel', 'RER C', '5 min'],
              ['Bir-Hakeim', 'Metro 6', '11 min'],
              ['\u00c9cole Militaire', 'Metro 8', '16 min'],
              ['Trocad\u00e9ro', 'Metro 9', '22 min'],
            ],
            note: 'Buses 30, 42, 69, 82 and 86 stop within a 10-minute walk. Covered parking: Quai Branly\u2013Tour Eiffel. V\u00e9lib\u2019 bike stations are nearby.',
          },
        ],
      },
      {
        heading: 'History in brief',
        blocks: [
          {
            kind: 'p',
            text: 'Engineers Maurice Koechlin and \u00c9mile Nouguier of Gustave Eiffel\u2019s company sketched the tower in 1884, and architect Stephen Sauvestre reshaped it. Work started on January 28, 1887, as the centrepiece of the 1889 Exposition Universelle marking the centenary of the French Revolution. Leading artists signed a protest against it; Eiffel answered by comparing it to the pyramids. It opened to the public in May 1889, and nearly 30,000 people climbed the 1,710 steps to the top before the lifts started on May 26.',
          },
          {
            kind: 'table',
            head: ['Year', 'What happened'],
            rows: [
              ['1887', 'Foundations begin on January 28'],
              ['1889', 'Opens for the World\u2019s Fair; tallest structure in the world'],
              ['1909', 'Due to be taken down, but kept for its use as a radio mast'],
              ['1930', 'The Chrysler Building in New York overtakes it'],
              ['2002', '200 millionth visitor on November 28'],
              ['2014', 'Glass floor added on the first level'],
            ],
          },
          {
            kind: 'p',
            text: 'The ironwork alone weighs 7,300 tonnes, made from 18,038 parts. Its square base is 125 m on each side. The tower\u2019s operator says it receives more than 6.3 million visitors a year.',
          },
        ],
      },
      {
        heading: 'Questions people ask',
        blocks: [
          {
            kind: 'faq',
            items: [
              { q: 'Can you walk to the top of the Eiffel Tower?', a: 'No. Stairs go to the second floor; the top is only reached by lift from there.' },
              { q: 'How far ahead can I book?', a: 'Lift tickets open 90 days ahead and stairs tickets 60 days ahead, on ticket.toureiffel.paris.' },
              { q: 'Is it free to go under the tower?', a: 'Yes. The gardens and esplanade are free; you only pay to go up.' },
              { q: 'How much does it cost to go to the top?', a: '\u20ac37.70 for an adult by lift, or \u20ac28.80 if you take the stairs to the second floor first (2027 prices from January 11, 2027).' },
              { q: 'Do babies need a ticket?', a: 'Children under 4 go free, but each needs a free ticket.' },
              { q: 'Is there a cloakroom?', a: 'No. There is no left-luggage office, and large bags are not allowed.' },
            ],
          },
        ],
      },
    ],
    sources: [
      { label: 'Tour Eiffel: prices and times', url: 'https://www.toureiffel.paris/en/rates-opening-times', official: true },
      { label: 'Tour Eiffel: 2027 fares (PDF)', url: 'https://www.toureiffel.paris/sites/default/files/2026-10/tarifs_2027_en.pdf', official: true },
      { label: 'Tour Eiffel: planning a smooth visit', url: 'https://www.toureiffel.paris/en/planning-smooth-visit', official: true },
      { label: 'Tour Eiffel: restaurants and shops', url: 'https://www.toureiffel.paris/en/restaurants-shops', official: true },
      { label: 'Wikipedia: Eiffel Tower', url: 'https://en.wikipedia.org/wiki/Eiffel_Tower' },
    ],
    read: '2026-12-19',
  },
  {
    q: 'Q9202',
    name: 'Statue of Liberty',
    size: 'full',
    blurb:
      'The copper statue France gave the United States, dedicated on October 28, 1886, stands on Liberty Island in New York Harbor. One ferry ticket covers Liberty Island, its free museum and the Ellis Island immigration museum; the pedestal and crown need limited tickets booked ahead.',
    glance: [
      { icon: 'banknote', label: 'Ferry ticket', value: 'Adults $26, seniors 62+ $23, kids 4–12 $17, under 4 free' },
      { icon: 'tag', label: 'Pedestal or crown', value: 'Limited, online only, +$0.30 a ticket' },
      { icon: 'route', label: 'Ferries from', value: 'The Battery (Manhattan) or Liberty State Park (Jersey City)' },
      { icon: 'clock', label: 'Allow', value: 'Most of a day for both islands; start before 2 pm' },
      { icon: 'calendar', label: 'Closed', value: 'Thanksgiving Day and Christmas Day (no ferries)' },
      { icon: 'up', label: 'Height', value: '305 ft 1 in (93 m), ground to torch' },
    ],
    sections: [
      {
        heading: 'Tickets: which one to book',
        blocks: [
          {
            kind: 'p',
            text: 'Statue City Cruises is the only company the National Park Service allows to sell tickets and run ferries to Liberty and Ellis Islands. Every ticket is a ferry ticket; what changes is how far into the statue you can go. The islands themselves charge no entry fee, so an America the Beautiful park pass does not help here.',
          },
          {
            kind: 'table',
            head: ['Ticket', 'What you get', 'Adult price'],
            rows: [
              ['**General Admission**', 'Ferry, Liberty Island grounds, Statue of Liberty Museum, Ellis Island museum, audio tour', '$26'],
              ['**Pedestal**', 'All of the above plus the top of the pedestal (215 steps, or the elevator)', '$26.30'],
              ['**Crown**', 'All of the above plus the crown (162 more steps, no elevator)', '$26.30'],
              ['**Ellis Hard Hat Tour**', 'Add-on: 90-minute guided tour of the abandoned hospital complex, ages 13+', '+$55'],
            ],
            note: 'Prices from the NPS fee table: seniors 62+ pay $23, children 4–12 $17, under 4 free. The pedestal and crown add $0.30 for anyone 4 or older.',
          },
          {
            kind: 'warn',
            title: 'Make sure your ticket lands on the island',
            text: 'Statue City Cruises is the only official seller (statuecitycruises.com, or 1-877-LADYTIX / 1-877-523-9849). Resellers such as Tiqets sell the same ferry ticket but may charge more, and the park warns about boat trips that pass the statue without landing.',
          },
          {
            kind: 'tip',
            title: 'Book the crown months ahead',
            text: 'Crown tickets usually open 3–4 months ahead and sell out first. When pedestal and crown are gone, General Admission is the only ticket left. Same-day pedestal tickets at the ticket offices are "extremely limited", and none are sold on Liberty Island.',
          },
        ],
      },
      {
        heading: 'Getting there',
        blocks: [
          {
            kind: 'cards',
            items: [
              {
                icon: 'pin',
                title: 'The Battery, Manhattan',
                text: 'Ticket office in Castle Clinton, 1 Battery Place, at the southern tip of Manhattan. Ferries stop at Liberty Island first. No parking of its own: paid lots on West Street and South Street, a few meters on Battery Place.',
              },
              {
                icon: 'pin',
                title: 'Liberty State Park, New Jersey',
                text: '1 Audrey Zapp Drive, Jersey City. Ferries stop at Ellis Island first. Plenty of paid parking, with accessible spaces and level paths near the boat.',
              },
            ],
          },
          {
            kind: 'p',
            text: 'The time on your ticket is when you may join the security line, not when the boat leaves. Everyone goes through airport-style screening before boarding, and in summer, at weekends and on holidays the line can take an hour or more. Private boats may not dock at either island, and pets stay home (service animals are welcome).',
          },
          {
            kind: 'note',
            title: 'Fewer boats in winter',
            text: 'Statue City Cruises runs seasonal timetables. Between November 30 and December 18, 2026 it ran 3 boats from The Battery and 1 from Liberty State Park; from December 19, 2026 to January 4, 2027 it runs 4 and 2. The service does not run on Thanksgiving Day or Christmas Day.',
          },
        ],
      },
      {
        heading: 'Inside the statue: pedestal and crown',
        blocks: [
          {
            kind: 'steps',
            items: [
              {
                title: 'Pedestal: 215 steps or the elevator',
                text: 'About 10 storeys up to the observation balcony at the top of Richard Morris Hunt\u2019s granite pedestal, with views across New York Harbor. There is a second security check before you go in.',
              },
              {
                title: 'Crown: 162 more steps',
                text: 'A tight double-helix spiral staircase inside the statue, roughly another 10 floors, with no elevator. On the way you see Gustave Eiffel\u2019s iron framework. Crown visits are limited to 10 minutes.',
              },
              {
                title: 'Torch: closed since 1916',
                text: 'A 40-foot ladder inside the arm leads to the torch. It was shut after the Black Tom explosion of July 30, 1916 damaged the arm, and has stayed closed. Webcams on the torch show the view instead.',
              },
            ],
          },
          {
            kind: 'checklist',
            items: [
              'Crown: up to 4 tickets an order, and one crown ticket per person every 6 months.',
              'Crown: everyone but minors shows photo ID at the Castle Clinton or Liberty State Park booth to collect tickets and wristbands.',
              'Crown: children must be at least 42 in (1.1 m) tall, walk on their own, and stay with an adult.',
              'Crown: bring only a phone, camera, medicine and water in a plastic bottle. Bags of any kind, keys, pens, umbrellas, tripods and food are not allowed.',
              'Pedestal: no food, backpacks (including backpack-style purses), suitcases, strollers, laptops, long umbrellas or tripods. Clear plastic water bottles are fine.',
              'Lockers next to the second screening building take a 25\u00a2 deposit (quarters only, change machines take $1 and $5 bills) and hold about 12 \u00d7 12 \u00d7 18 in.',
            ],
          },
          {
            kind: 'warn',
            title: 'The crown climb is hard work',
            text: 'The park advises against it if you have heart or breathing problems, limited mobility, claustrophobia, a fear of heights or vertigo. Anyone who changes their mind can stop at the top of the pedestal; rangers are always there.',
          },
        ],
      },
      {
        heading: 'What else is on the islands',
        blocks: [
          {
            kind: 'cards',
            items: [
              {
                icon: 'image',
                title: 'Statue of Liberty Museum',
                text: 'Free to everyone on Liberty Island. Opened May 16, 2019: 26,000 sq ft of exhibits, an immersive theatre, and the original 1886 torch, taken down in 1984.',
              },
              {
                icon: 'mic',
                title: 'Ranger and audio tours',
                text: 'Free 35-minute ranger walks of the grounds start at the flagpole. The audio tour comes with every ticket, in 12 languages, with a family version for ages 6–10, an audio-described version and ASL tours.',
              },
              {
                icon: 'users',
                title: 'Ellis Island museum',
                text: 'The National Museum of Immigration tells the story of about 12 million immigrants who came through between 1892 and 1954, in a Great Hall restored in 1986. Two big repair projects are under way, so some exhibits may be closed.',
              },
            ],
          },
          {
            kind: 'p',
            text: 'Food stands on both islands are run by Evelyn Hill, Inc. You may bring snacks, but large coolers do not get through security. At the western end of Liberty Island, statues by Phillip Ratner honour five people behind the monument: Bartholdi, Eiffel, Laboulaye, Joseph Pulitzer and Emma Lazarus.',
          },
        ],
      },
      {
        heading: 'Plan the day',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Take an early ferry', text: 'The park recommends it if you want both islands; Statue City Cruises says arriving after 2 pm will not leave enough time for both.' },
              { title: 'Get your tickets ready', text: 'Screenshot or download mobile tickets and charge your phone. Pedestal ticket buyers who collect in person show photo ID and the card they paid with.' },
              { title: 'Liberty Island', text: 'Pedestal or crown at your ticket time, the museum, and a walk around the statue with the audio tour.' },
              { title: 'Ellis Island', text: 'Ferries from The Battery go on to Ellis Island; from Liberty State Park the order is reversed.' },
            ],
          },
        ],
      },
      {
        heading: 'History in brief',
        blocks: [
          {
            kind: 'p',
            text: 'The idea came from the French abolitionist \u00c9douard de Laboulaye in 1865: a monument to American independence and to the end of slavery. The French paid for the statue and the Americans for the pedestal. Sculptor Fr\u00e9d\u00e9ric Auguste Bartholdi designed it, Gustave Eiffel built the iron frame inside, and Richard Morris Hunt designed the pedestal, set inside the star-shaped walls of Fort Wood, an army post from 1807\u20131811.',
          },
          {
            kind: 'p',
            text: 'The pedestal ran out of money until Joseph Pulitzer\u2019s New York World raised $102,000 from about 120,000 donors in 1885, 80% of it in gifts of under a dollar. The statue arrived in crates on the French ship Is\u00e8re on June 17, 1885, and it was dedicated on October 28, 1886, with President Grover Cleveland speaking. Emma Lazarus\u2019s sonnet "The New Colossus" ("Give me your tired, your poor\u2026") was written to raise pedestal money and went up on a plaque in 1903.',
          },
          {
            kind: 'table',
            head: ['Year', 'What happened'],
            rows: [
              ['1886', 'Dedicated on October 28; the copper is brown and takes about 30 years to turn green'],
              ['1916', 'Black Tom explosion damages the arm; the torch closes for good'],
              ['1924', 'Declared a national monument'],
              ['1956', 'Bedloe\u2019s Island renamed Liberty Island'],
              ['1984', 'UNESCO World Heritage Site; closed for restoration'],
              ['1986', 'Reopens for its centennial on July 4'],
              ['2001', 'Closed after September 11; pedestal reopens 2004, crown 2009'],
              ['2019', 'New Statue of Liberty Museum opens'],
            ],
          },
        ],
      },
      {
        heading: 'Facts and figures',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'up', title: '305 ft 1 in', text: 'Ground to the tip of the flame (about 93 m), roughly a 22-storey building, and New York\u2019s tallest structure in 1886.' },
              { icon: 'shield', title: '3/32 in of copper', text: 'The skin is about 2.5 mm thick, two pennies together, hung on a cast iron and stainless steel frame.' },
              { icon: 'compass', title: 'Faces southeast', text: 'Toward ships arriving from the Atlantic. A broken chain lies at her feet, hidden from the ground.' },
            ],
          },
          {
            kind: 'p',
            text: 'Her official name is Liberty Enlightening the World. The tablet reads July IV MDCCLXXVI (July 4, 1776). Today\u2019s torch is the second: a copper flame covered in 24-carat gold.',
          },
        ],
      },
      {
        heading: 'Questions people ask',
        blocks: [
          {
            kind: 'faq',
            items: [
              { q: 'Is the Statue of Liberty in New York or New Jersey?', a: 'Liberty Island is federal land run by the National Park Service, under New York State jurisdiction. Ferries leave from both New York and New Jersey.' },
              { q: 'Can you go up into the torch?', a: 'No. The torch has been closed to visitors since 1916. The highest you can go is the crown.' },
              { q: 'Is there an elevator to the crown?', a: 'No. An elevator goes to the pedestal, but the crown is 162 steps up a narrow spiral staircase.' },
              { q: 'Do I need a ticket just to see it?', a: 'You can see the statue from the shore at The Battery or Liberty State Park for free. Landing on Liberty Island needs a Statue City Cruises ferry ticket, bought from them or a reseller.' },
              { q: 'Is the Statue of Liberty on Ellis Island?', a: 'No. It stands on Liberty Island; Ellis Island, with the immigration museum, is a separate island on the same ferry route.' },
              { q: 'Can I bring a bag?', a: 'Yes onto the islands, after screening. Not into the pedestal or crown: use the 25\u00a2 lockers by the second screening building.' },
            ],
          },
        ],
      },
    ],
    sources: [
      { label: 'NPS: Plan your visit', url: 'https://www.nps.gov/stli/planyourvisit/index.htm', official: true },
      { label: 'NPS: Ticket options and fees', url: 'https://www.nps.gov/stli/planyourvisit/fees.htm', official: true },
      { label: 'NPS: Visit the crown', url: 'https://www.nps.gov/stli/planyourvisit/visit-the-crown.htm', official: true },
      { label: 'NPS: Visit the pedestal', url: 'https://www.nps.gov/stli/planyourvisit/visiting-the-pedestal.htm', official: true },
      { label: 'NPS: Frequently asked questions', url: 'https://www.nps.gov/stli/faqs.htm', official: true },
      { label: 'NPS: Things to do', url: 'https://www.nps.gov/stli/planyourvisit/things2do.htm', official: true },
      { label: 'NPS: Directions', url: 'https://www.nps.gov/stli/planyourvisit/directions.htm', official: true },
      { label: 'NPS: Ellis Island, plan your visit', url: 'https://www.nps.gov/elis/planyourvisit/index.htm', official: true },
      { label: 'Statue City Cruises: schedule', url: 'https://statuecitycruises.com/plan-your-visit/schedule', official: true },
      { label: 'Wikipedia: Statue of Liberty', url: 'https://en.wikipedia.org/wiki/Statue_of_Liberty' },
    ],
    read: '2026-12-19',
  },
  {
    q: 'Q10285',
    name: 'Colosseum',
    size: 'full',
    blurb:
      'The largest amphitheatre the Romans ever built, finished in AD 80 and once filled with an estimated 50,000 to 80,000 spectators. One timed ticket covers the Colosseum plus the Roman Forum and Palatine Hill next door; arena, underground and attic visits cost a little more.',
    glance: [
      { icon: 'banknote', label: 'Tickets', value: '€18 standard, €24 Full Experience' },
      { icon: 'clock', label: 'Winter hours', value: '8:30 am–4:30 pm, last entry 3:30 pm (to Feb 28, 2027)' },
      { icon: 'calendar', label: 'Booking', value: 'Opens 30 days ahead; timed entry, name on ticket' },
      { icon: 'gift', label: 'Free days', value: 'First Sunday of each month, Apr 25, Jun 2, Nov 4' },
      { icon: 'train', label: 'Metro', value: 'Colosseo station, lines B and C' },
      { icon: 'x', label: 'Closed', value: 'December 25 and January 1' },
    ],
    sections: [
      {
        heading: 'Tickets: which one to book',
        blocks: [
          {
            kind: 'p',
            text: 'The Colosseum, the Roman Forum and the Palatine Hill are run together by the Parco archeologico del Colosseo and share one ticket system at ticketing.colosseo.it. Every Colosseum ticket also gets you into the Forum and Palatine. What changes is which parts of the amphitheatre you can stand in, and how long the ticket lasts.',
          },
          {
            kind: 'table',
            head: ['Ticket', 'In the Colosseum', 'Forum & Palatine', 'Full price'],
            rows: [
              ['**Colosseum, Forum and Palatine (24h)**', 'First and second levels, terraces, museum; 75 minutes', 'One entry within 24 hours of your slot', '€18'],
              ['**24h Only Arena**', 'The arena floor only, 20 minutes', 'One entry within 24 hours of your slot', '€18'],
              ['**Full Experience Arena**', 'Arena, first and second levels, museum; 90 minutes', 'One entry, the day before or after too, plus the SUPER sites', '€24'],
              ['**Full Experience Underground and Arena**', 'Arena and the underground (hypogeum), subject to availability; 90 minutes', 'As above', '€24, or €32 with an educational tour'],
              ['**Full Experience Attic**', 'All three levels and the attic, up steep steps; 90 minutes', 'As above', '€24'],
              ['**Forum Pass SUPER**', 'Not included', 'Forum, Palatine, Imperial Fora and the SUPER sites', 'See colosseo.it'],
            ],
            note: 'Prices from colosseo.it. EU citizens from 18 until their 25th birthday pay €2 on these tickets; Roma Pass holders pay €11.50 for the 24h tickets. SUPER sites include Santa Maria Antiqua, the Curia Iulia, the Domus Tiberiana rooms and the House of Augustus (closed Mondays).',
          },
          {
            kind: 'tip',
            title: 'Pick the Full Experience if you can',
            text: 'For €6 more than the standard ticket you stand on the arena floor (or go down into the underground or up to the attic), get 90 minutes inside instead of 75, and have two days to see the Forum and Palatine.',
          },
          {
            kind: 'warn',
            title: 'Tickets carry your name',
            text: 'Each ticket is issued in the holder\u2019s name, and you show ID with it at the entrance. For visits from May 9, 2026 you can change the name only once, until midnight seven days before the visit, and only for a typo, a mixed-up ticket type or a serious documented reason.',
          },
        ],
      },
      {
        heading: 'Booking and getting in',
        blocks: [
          {
            kind: 'steps',
            items: [
              { title: 'Book on the official site', text: 'Tickets go on sale at ticketing.colosseo.it 30 days before the visit, and a time slot is compulsory for the Colosseum.' },
              { title: 'Arrive 15 minutes early', text: 'The Colosseum time cannot be changed, and arena and underground slots do not wait for latecomers. The receipt on your phone is your ticket; no need to print.' },
              { title: 'Forum and Palatine, before or after', text: 'Enter at the Arch of Titus, Largo della Salara Vecchia, Via del Tulliano, Via del Foro Romano or Via di San Gregorio. The Forum and Palatine open at 9:00 am, half an hour after the Colosseum.' },
            ],
          },
          {
            kind: 'note',
            title: 'Free first Sundays',
            text: 'Entry is free on the first Sunday of every month and on April 25, June 2 and November 4. Free tickets cannot be booked online: they are handed out in order of arrival at the Piazza del Colosseo and Largo della Salara Vecchia ticket offices, so expect queues.',
          },
          {
            kind: 'p',
            text: 'Booking problems go to helpdesk@ticketcolosseo.com, which answers in 48 to 72 hours; for problems on the day, call +39 06 21115843. Small dogs (5\u201310 kg) may come into the open areas of the Forum and Palatine in a carrier, but not into the Colosseum. Groups are capped at 25 people including the guide.',
          },
        ],
      },
      {
        heading: 'Opening hours',
        blocks: [
          {
            kind: 'table',
            head: ['Dates', 'Open', 'Last entry'],
            rows: [['Oct 25, 2026 \u2013 Feb 28, 2027', '8:30 am \u2013 4:30 pm', '3:30 pm']],
            note: 'The Colosseum opens at 8:30 am; the Roman Forum, Palatine and Domus Aurea at 9:00 am. Closed December 25, 2026 and January 1, 2027. Hours change with the season, so check colosseo.it for spring and summer times.',
          },
        ],
      },
      {
        heading: 'What you see inside',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'eye', title: 'The arena', text: 'Originally a wooden floor covered in sand (harena in Latin, hence the word). Arena tickets take you out onto the floor itself, where the games were held.' },
              { icon: 'down', title: 'The hypogeum', text: 'Tunnels and rooms under the arena, added under Domitian, where lifts and pulleys raised animals and scenery to the surface.' },
              { icon: 'up', title: 'The attic', text: 'The top of the stands, above the third level, reached by steep steps. A lift is kept for visitors with documented difficulty climbing stairs.' },
            ],
          },
          {
            kind: 'p',
            text: 'The building is an oval 189 m long and 156 m wide, with an outer wall 48 m high. Around the top, 240 stone brackets once held the velarium, a canvas awning sailors rigged to shade the crowd. Eighty numbered entrances let tens of thousands of people in and out quickly, much like a modern stadium.',
          },
        ],
      },
      {
        heading: 'More on the same ticket',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'map', title: 'Roman Forum', text: 'The centre of ancient Rome\u2019s public life, with the Roman Forum Museum and, on the Full Experience and SUPER tickets, Santa Maria Antiqua and the Curia Iulia senate house.' },
              { icon: 'sun', title: 'Palatine Hill', text: 'The hill of the emperors\u2019 palaces, with the Palatine Museum (lower floor), the House of Augustus (closed Mondays) and the Aula Isiaca and Loggia Mattei.' },
              { icon: 'image', title: 'Domus Aurea', text: 'Nero\u2019s Golden House, on its own booking: Friday to Sunday, every 15 minutes, last admission 3:30 pm, entrance on Via della Domus Aurea. Closed the first Sunday of the month.' },
            ],
          },
        ],
      },
      {
        heading: 'History in brief',
        blocks: [
          {
            kind: 'p',
            text: 'Emperor Vespasian began the amphitheatre around AD 70\u201372 on the site of the lake in Nero\u2019s palace gardens, paid for with spoils from the siege of Jerusalem. His son Titus finished it in AD 80 and opened it with games in which, by Dio Cassius\u2019s account, over 9,000 wild animals were killed. It hosted gladiator fights, animal hunts, executions and staged battles; early accounts even describe it filled with water.',
          },
          {
            kind: 'table',
            head: ['Year', 'What happened'],
            rows: [
              ['AD 80', 'Completed under Titus, with inaugural games'],
              ['217', 'Fire destroys the wooden upper levels; repairs last until about 240'],
              ['c. 435', 'Last recorded gladiator fights'],
              ['1349', 'Great earthquake brings down the outer south side; the stone is reused across Rome'],
              ['2007', 'Named one of the New 7 Wonders of the World'],
            ],
          },
          {
            kind: 'p',
            text: 'Its proper name is the Flavian Amphitheatre, after the family of emperors who built it. Every Good Friday the Pope leads a torchlit Way of the Cross that starts around the Colosseum, and the building appears on Italy\u2019s 5-cent coin.',
          },
        ],
      },
      {
        heading: 'Questions people ask',
        blocks: [
          {
            kind: 'faq',
            items: [
              { q: 'How long do you get inside the Colosseum?', a: '75 minutes on the standard 24h ticket, 90 minutes on the Full Experience tickets, then you must leave. The arena-only visit lasts 20 minutes.' },
              { q: 'Is the Roman Forum included?', a: 'Yes. Every Colosseum ticket includes one entry to the Roman Forum and Palatine, within 24 hours of your slot on the standard ticket, or across two days on the Full Experience.' },
              { q: 'Can I go into the underground?', a: 'Yes, with the Full Experience Underground and Arena ticket (\u20ac24, or \u20ac32 with an educational tour), subject to availability.' },
              { q: 'Is it free on Sundays?', a: 'Only the first Sunday of each month (plus April 25, June 2 and November 4), with tickets handed out on the day at the ticket offices.' },
              { q: 'Do I need to print my ticket?', a: 'No. Show the receipt on your phone, along with an ID that matches the name on the ticket.' },
              { q: 'How many people did it hold?', a: 'An estimated 50,000 to 80,000, with an average crowd of around 65,000.' },
            ],
          },
        ],
      },
    ],
    sources: [
      { label: 'Parco archeologico del Colosseo: opening times and tickets', url: 'https://colosseo.it/en/opening-times-and-tickets/', official: true },
      { label: 'Colosseo: 24h Colosseum, Roman Forum and Palatine', url: 'https://colosseo.it/en/tickets/24h-colosseum-roman-forum-and-palatine/', official: true },
      { label: 'Colosseo: Full Experience Arena', url: 'https://colosseo.it/en/tickets/full-experience-arena/', official: true },
      { label: 'Colosseo: Full Experience Underground and Arena', url: 'https://colosseo.it/en/tickets/full-experience-underground-arena/', official: true },
      { label: 'Colosseo: Full Experience Attic', url: 'https://colosseo.it/en/tickets/full-experience-attic/', official: true },
      { label: 'Colosseo: 24h Only Arena', url: 'https://colosseo.it/en/tickets/24h-only-arena/', official: true },
      { label: 'Wikipedia: Colosseum', url: 'https://en.wikipedia.org/wiki/Colosseum' },
      { label: 'Wikipedia: Colosseo metro station', url: 'https://en.wikipedia.org/wiki/Colosseo_(Rome_Metro)' },
    ],
    read: '2026-12-19',
  },
];

const BY_Q = new Map(PLACE_GUIDES.map((g) => [g.q, g]));

export function placeGuide(q: string | null | undefined): PlaceGuide | null {
  return q ? (BY_Q.get(q) ?? null) : null;
}

/** Verified = read on a date with at least one official page; sourced = read, no official page yet. */
export function placeGuideConfidence(g: PlaceGuide): 'verified' | 'sourced' {
  return g.read && g.sources.some((s) => s.official) ? 'verified' : 'sourced';
}

/** Plain text of a guide, for Ask AI and crawler descriptions. */
export function placeGuideText(g: PlaceGuide): string {
  const out: string[] = [g.blurb, ...g.glance.map((x) => `${x.label}: ${x.value}`)];
  for (const s of g.sections) {
    out.push(s.heading);
    for (const b of s.blocks) {
      if (b.kind === 'p') out.push(b.text);
      else if (b.kind === 'tip' || b.kind === 'warn' || b.kind === 'note') out.push(`${b.title}: ${b.text}`);
      else if (b.kind === 'steps') out.push(...b.items.map((i) => `${i.title}: ${i.text}`));
      else if (b.kind === 'cards') out.push(...b.items.map((i) => `${i.title}: ${i.text}`));
      else if (b.kind === 'table') out.push(b.head.join(' | '), ...b.rows.map((r) => r.join(' | ')));
      else if (b.kind === 'checklist') out.push(...b.items);
      else if (b.kind === 'faq') out.push(...b.items.map((i) => `${i.q} ${i.a}`));
    }
  }
  return out
    .join('\n')
    .replace(/\*\*/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}
