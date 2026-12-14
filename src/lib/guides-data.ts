/**
 * Long-form written guides to cities and their neighbourhoods, as the starting point. Admins can
 * rewrite them, or write new ones, from the site (kind 'guide' in site_content, same key as here).
 *
 * Keys: "<city key>" for a city's guide, "<city key>|<area slug>" for a neighbourhood's.
 *
 * `dek` is the two or three line standfirst that also shows on the area or city page. `body` is plain
 * text in a tiny Markdown. An optional first "## At a glance" section of "- **Label**: text" lines
 * becomes the quick facts box beside the article instead of a section. "## " starts a section, a blank line starts a paragraph, "- " is a list
 * line, **bold** is bold, and [[Name]] or [[Name|shown text]] links a place or neighbourhood we have a
 * page for (and shows its card under the section). Unknown names are shown as plain text.
 *
 * Facts here were checked against official and encyclopaedic sources in December 2026. Keep to things
 * that don't change often: no prices, opening hours or restaurants that come and go.
 */
export type GuideSeed = {
  /** Shown as the page title. Defaults to "<name> travel guide". */
  title?: string;
  dek: string;
  body: string;
  /** "YYYY-MM": when the facts were last checked. */
  updated: string;
};

export const GUIDE_SEEDS: Record<string, GuideSeed> = {
  'san diego': {
    title: 'San Diego travel guide',
    updated: '2026-12',
    dek: 'Seventy miles of coast, a huge park of museums in the middle of the city and the best Mexican food north of the border. How to split your days between the bay, the beaches and the neighbourhoods, and where to base yourself.',
    body: `## At a glance
- **Best time**: Sep–Oct
- **Whale season**: Dec–Apr
- **Fly into**: SAN, 10 min to downtown
- **Getting around**: Trolley + car
- **Stay in**: By the bay or the beach

## The vibe and who it suits
San Diego is a relaxed, outdoorsy city spread around a deep natural bay, with the Pacific on one side and dry hills and desert behind. It isn't one compact centre. It's a string of very different neighbourhoods and beach towns, each with its own feel, joined by freeways, a trolley and a lot of coastline.

It suits almost anyone who wants sun without extremes: families (the zoo, SeaWorld, calm bay beaches), couples (sunsets, tasting menus, ocean-view hotels), surfers, hikers and craft beer fans. It is less suited to people who want a dense, walk-everywhere city like San Francisco or New York. You will move between areas, and the beaches are a drive or a long bus ride from downtown.

## When to go
The weather is mild all year, which is the whole point. Winters are cool and fresh, with most of the year's little rain falling between December and March. Late spring brings the marine layer locals call **May Gray** and **June Gloom**: grey, cool mornings at the coast that often burn off by afternoon, and sometimes don't.

The warmest, sunniest and busiest stretch is July to October, when the ocean is at its warmest too. September and October are many locals' favourite months: summer weather, fewer families, lower hotel prices. Grey whales pass the coast from about December to April, which is the season for whale-watching boats.

## Events through the year
San Diego has something worth timing a trip around in almost every month. Winter is whale season, when gray whales pass Point Loma on their way to Baja from mid-December to March. Spring brings wildflowers to the desert at Anza-Borrego and the striped hillsides of The Flower Fields in Carlsbad. Summer packs the biggest names into a few weeks: the County Fair in Del Mar, the Big Bay Boom fireworks on the Fourth of July, Pride, Comic-Con and the start of the racing season at Del Mar.

Autumn is calmer, with the Miramar Air Show, apple season up in Julian, Día de los Muertos in Old Town and Fleet Week. December is all about lights: December Nights in Balboa Park, boat parades on the bay and Jungle Bells at the zoo. Plan around **Comic-Con** week in July, though: downtown hotels sell out and prices jump across the city.

## Getting around
San Diego International Airport sits right on the bay, about ten minutes by car from downtown. MTS bus 992 runs from the terminals to downtown, and a free shuttle, the Flyer, links the airport with the Old Town Transit Center, where the trolley and Coaster trains stop.

The **trolley** is good for downtown, Old Town, Mission Valley and the Mexican border at San Ysidro, and the Blue Line runs north to UC San Diego near La Jolla. Buses fill the gaps, but slowly. For the beaches, Balboa Park to the coast, and anything in the hills, most visitors rent a car or use rideshares. Parking is easy in most places and hard in La Jolla, the beach towns on summer weekends and downtown on game nights.

The **Coronado Ferry** crosses the bay from downtown in a few minutes and is the nicest way to reach Coronado.

## Where to stay
- **[[Downtown & Gaslamp]]**: the easiest base for first-timers without a car. Walk to restaurants, bars, the waterfront and the ballpark; the trolley and ferry start here. Lively and noisy at weekends.
- **[[Little Italy]]**: just north of downtown and calmer, with the best restaurant density in the city and quick airport access.
- **[[La Jolla]]**: for ocean views, cliff walks and a quieter, more polished stay. You'll want a car.
- **[[Pacific Beach]]** or **[[Mission Beach]]**: for staying on the sand, surfing and a young, social scene.
- **[[Coronado]]**: for families and couples who want a wide, calm beach and a slower pace, with downtown a ferry ride away.

## See and do
Start with [[Balboa Park]], a 1,200-acre park on the edge of downtown built up for the 1915 Panama-California Exposition. Its Spanish Revival buildings hold more than a dozen museums, gardens and theatres, and the [[San Diego Zoo]] is inside it too. Plan at least a full day for the park and zoo together, or two half days.

On the bay, the aircraft carrier [[USS Midway Museum]] is one of the city's most popular museums, and the [[Maritime Museum of San Diego]] has historic ships you can board a few minutes' walk away. Out on Point Loma, [[Cabrillo National Monument]] marks where Juan Rodríguez Cabrillo landed in 1542, with the old lighthouse, bay views and tide pools at low tide.

[[Old Town San Diego]] is where the city began. The state historic park keeps adobe buildings, small museums and Mexican restaurants together in a few walkable blocks. For the coast, walk the cliffs at [[La Jolla Cove]] to see the sea lions, watch the sunset from [[Sunset Cliffs]], and hike [[Torrey Pines State Natural Reserve]] for the wild coastline north of La Jolla.

Families add [[SeaWorld San Diego]] on Mission Bay or [[LEGOLAND California]] in Carlsbad, about forty minutes north. For local culture, see the murals of [[Chicano Park]] in Barrio Logan, under the Coronado Bridge.

## Eat and drink
San Diego's signature food is Baja-style Mexican: fish and shrimp tacos, carne asada, adobada and burritos, at taco shops all over the city. Some of the best are unfussy counters, and the queue is usually the sign. [[Oscar’s Mexican Seafood]] is a favourite for fish tacos.

The city is also one of America's great craft beer towns, with well over a hundred breweries. [[North Park]] is the easiest place to walk between taprooms, and Miramar and Kearny Mesa have clusters of brewery tasting rooms in business parks. [[Little Italy]] has the densest run of sit-down restaurants, and Hillcrest and North Park are good for brunch and casual dinners.

## A sample day
Here's one easy way to cover the city's big hitters in a day without much backtracking. Swap the order to suit the weather and your energy.
- **Morning**: breakfast in [[Little Italy]], then the waterfront walk past the [[Maritime Museum of San Diego]] to the [[USS Midway Museum]].
- **Midday**: tacos, then the ferry to [[Coronado]] for a walk on the beach in front of the Hotel del Coronado.
- **Afternoon**: back across the bay and up to [[La Jolla Cove]] for the sea lions and the cliff path.
- **Evening**: sunset at [[Sunset Cliffs]] or La Jolla, then dinner and drinks in [[North Park]] or the [[Gaslamp Quarter|Gaslamp]].
It's a full day, and a car or rideshares make it easier. With less time, keep the morning and the cove and save Coronado for another visit.

## Local tips
- The Pacific here is colder than people expect, even in summer. Bring a light jacket for evenings by the water.
- Alcohol isn't allowed on San Diego city beaches and parks.
- The airport is so central that planes pass low over Bankers Hill and Little Italy. Light sleepers should check where a hotel sits on the flight path.
- Rip currents are common. Swim near the lifeguard towers.
- Many Balboa Park museums are closed one weekday, often Monday. Check before you go.`,
  },

  'san diego|downtown-gaslamp': {
    title: 'The Gaslamp and downtown San Diego guide',
    updated: '2026-12',
    dek: 'Victorian blocks of restaurants and rooftop bars, the ballpark and the bay, all a short walk apart. The easiest base for a first visit without a car, and the place to be when the sun goes down.',
    body: `## At a glance
- **Best for**: Nightlife, first visits
- **Busiest**: Thu–Sat nights
- **Getting around**: On foot + trolley
- **To the airport**: About 10 min by car
- **Watch for**: Comic-Con week in July

## The vibe and who it suits
The Gaslamp Quarter is downtown San Diego's historic heart: about sixteen blocks along 4th, 5th and 6th Avenues, from Broadway down to the convention center, lined with more than ninety Victorian-era buildings. By day it's a pleasant place to wander, look up at the old facades and have a long lunch. At night, especially Thursday to Saturday, it turns into the city's busiest nightlife district, with rooftop bars, clubs and crowds on 5th Avenue.

Around it, the rest of downtown has its own character. **East Village** to the east is newer and more residential, built up around [[Petco Park]], home of the Padres. The **Marina District** and **Embarcadero** run along the bay, with waterfront parks, Seaport Village and the cruise terminals. **Core-Columbia** to the north is the office and civic centre.

It suits first-time visitors, people without a car, conference-goers, groups out for a night, and baseball fans. It doesn't suit anyone after peace and quiet on a Saturday night or a beach outside the door.

## A little history
In 1867 Alonzo Horton bought the land here and made 5th Avenue the main street of his "New Town". By the 1880s the area was booming, and its south end, known as the Stingaree, was full of saloons, gambling halls and brothels, with the city's first Chinatown alongside. The district declined through the twentieth century until the city chose to protect its buildings. It became a city historic landmark in 1978 and joined the National Register of Historic Places in 1980, when it took the name Gaslamp Quarter. The arch over 5th Avenue, the neighbourhood's best-known photo, went up in 1992.

The [[Gaslamp Museum at the Davis-Horton House]], a prefabricated saltbox house shipped around Cape Horn in 1850, is the oldest surviving building in the area and runs walking tours of the district.

## When to go
Any time of year. Thursday to Saturday nights are lively and loud; weeknights are calmer and easier for dinner. Home games at Petco Park, roughly April to September, fill the streets with fans before and after. Big conventions, above all **Comic-Con** in July, take over the whole area and push hotel prices up sharply, so check the convention calendar before you book.

## Getting around
Downtown is flat and walkable, and almost everything in this guide is within twenty minutes on foot. The trolley stops along C Street to the north, by Santa Fe Depot to the west and by Petco Park and the convention center to the south, so Old Town, the border and Mission Valley are easy without a car. MTS bus 992 runs to the airport from Broadway, and a taxi or rideshare takes about ten minutes.

Driving and parking here is the least fun part of the city: garages are expensive on event nights and street parking is metered and scarce. If you're staying downtown, leave the car until the day you head to the beaches.

## Where to stay
Downtown has the city's biggest choice of hotels. The Gaslamp itself puts you closest to restaurants and nightlife but is the noisiest at weekends; ask for a high floor or a room off 5th Avenue. The bayfront towers near the convention center, like the [[Manchester Grand Hyatt San Diego]] and [[Hilton San Diego Bayfront]], have water views and are a short walk from the Gaslamp. For history, [[The US Grant]] opened in 1910 on Broadway across from Horton Plaza.

Boutique options inside the quarter include [[Hotel Indigo San Diego Gaslamp Quarter]] and [[Pendry San Diego]], and budget travellers have hostels in the Gaslamp too.

## Eat and drink
Restaurants open and close quickly here, so treat the Gaslamp as a place to browse. 5th Avenue is the main strip of steakhouses, Italian, sushi and bar food, with sidewalk tables most of the year. The side streets, 4th and 6th Avenues and the cross streets, tend to be calmer and better value. East Village has more neighbourhood places, breweries and casual counters.

Rooftop bars are the downtown speciality, from hotel pools to lounges over the ballpark like [[Altitude Sky Lounge]]. Go around sunset for the views, and expect a queue and a dress code on weekend nights. For something quieter, the hotel bars along Broadway are good for a cocktail.

## See and do
- Walk the [[Gaslamp Quarter]] by day and look up: the best detail is above the shop fronts.
- Catch a game, or take a tour, at [[Petco Park]]. Gallagher Square, the lawn beyond the outfield, is open to the public on many non-game days.
- Walk to the bay along the Embarcadero to the [[USS Midway Museum]] and the historic ships of the [[Maritime Museum of San Diego]].
- See the domed [[San Diego Central Library]] in East Village, with a public roof terrace looking over the city and bay.
- Browse [[Seaport Village]] and the waterfront, or take the ferry across to Coronado from Broadway Pier.
- Catch a summer concert by the bay at the [[Rady Shell at Jacobs Park]].
- Take kids to [[The New Children's Museum]], a few blocks from the Gaslamp.

## A sample day
Downtown rewards a slow day on foot: the bay, the ships and the old streets are all close together.
- **Morning**: coffee in East Village, then the roof terrace at the [[San Diego Central Library]].
- **Late morning**: walk the Embarcadero to the [[USS Midway Museum]] and give it two or three hours.
- **Afternoon**: lunch by the water, then the ferry to [[Coronado]] and back.
- **Evening**: a rooftop drink at sunset, dinner on a Gaslamp side street, and a game at [[Petco Park]] if the Padres are home.
Everything here is within a short walk or a short ferry ride, so you can leave the car at the hotel.

## Local tips
- The Gaslamp's best side is its buildings. A walking tour with the Gaslamp Museum is the quickest way to understand them.
- On game nights, book dinner ahead or eat before the crowds arrive.
- Downtown has a visible homeless population, mainly in East Village. It's generally safe, but stay aware late at night and on the quieter blocks.
- The ferry is the nicest way to see the bay, and much cheaper than a harbour cruise.`,
  },

  'san diego|little-italy': {
    title: 'The Little Italy San Diego guide',
    updated: '2026-12',
    dek: 'A compact grid of restaurants, coffee bars and breweries between downtown and the airport, with a big street market twice a week and the bay at the bottom of the hill.',
    body: `## At a glance
- **Best for**: Restaurants and cafés
- **Market**: Saturday Mercato
- **Getting around**: On foot
- **To downtown**: 15 min walk
- **To the airport**: A short rideshare

## The vibe and who it suits
Little Italy sits just north of downtown, between the freeway and the bay. It was the home of San Diego's Italian fishing families, who worked the tuna fleet that made the city famous in the early twentieth century. Today it's mostly new apartment buildings around a handful of old streets, and it has the city's densest collection of restaurants, cafés and bars.

India Street and Kettner Boulevard are the main streets, and the neon Little Italy sign over India Street is the neighbourhood's landmark. It's walkable, tidy and lively in the evening without the late-night edge of the Gaslamp.

It suits food lovers, couples, people who want to walk to dinner every night, and anyone with an early flight: the airport is a few minutes away. It doesn't suit people who want a beach on the doorstep.

## When to go
Any time of year. The **Little Italy Mercato**, one of the city's biggest farmers markets, fills Date Street and the streets around it every Saturday morning, with a smaller market on Wednesdays. Weekend evenings are busy, so book dinner ahead. In October the neighbourhood hosts a large Italian festival with food and chalk art in the streets.

## Getting around
The neighbourhood is about eight blocks across, so you'll walk everywhere. The County Center/Little Italy trolley station is on the west side, and downtown and the Gaslamp are a fifteen-minute walk south. The airport is a short taxi or rideshare away, and bus 992 to the airport stops nearby on Broadway.

## Where to stay
Little Italy has a growing mix of boutique hotels and apartment rentals. It's a good base for food-focused trips and for first-timers who want somewhere calmer than the Gaslamp but still central. Planes approach the airport low over the neighbourhood, so if you're a light sleeper ask for a room facing away from the flight path. Hotels by the waterfront, on Harbor Drive and around the County Administration Building, are a short walk downhill.

## Eat and drink
This is the reason to come. India Street has the classic run of Italian trattorias, pizza and gelato, some going back generations; Filippi's Pizza Grotto has been on India Street since 1950. In the last decade the neighbourhood has added some of San Diego's most talked-about modern restaurants, seafood bars and cocktail lounges, mostly along India Street and Kettner Boulevard.

There's good coffee on most corners and breweries too, including [[Ballast Point Little Italy]]. For dessert, [[Extraordinary Desserts]] is a long-time local favourite for cakes and tarts.

## See and do
- Wander the Saturday Mercato for fruit, flowers, baked goods and street food.
- Sit in [[Piazza della Famiglia]], the European-style square at the heart of the neighbourhood, with its fountain and outdoor tables.
- Walk downhill to [[Waterfront Park]] on the bay, with its lawns, splash fountains for kids and views of the harbour.
- Follow the bayfront south to the [[Maritime Museum of San Diego]] and the [[USS Midway Museum]], about twenty minutes on foot.
- Look into Our Lady of the Rosary church on State Street, the Italian community's parish since the 1920s, known for its painted interior.

## A sample day
Little Italy is made for lingering. This day keeps the walking easy and the meals long.
- **Morning**: coffee and a pastry, then the Saturday Mercato.
- **Midday**: walk down to [[Waterfront Park]] and along the bay to the [[Maritime Museum of San Diego]].
- **Afternoon**: a long lunch on India Street, then a break back at the hotel.
- **Evening**: drinks at a brewery such as [[Ballast Point Little Italy]], dinner on Kettner Boulevard and gelato on the way home.
If you're not here on a Saturday, the Wednesday market is smaller but still worth a look.

## Local tips
- Book dinner for Friday and Saturday nights, and go early on market Saturdays if you want to find parking.
- Street parking is metered and fills fast. There are garages, but walking in from downtown is easier.
- It's a quick hop to the airport, so Little Italy is a good last-night base before an early flight.`,
  },

  'san diego|la-jolla': {
    title: 'The La Jolla guide',
    updated: '2026-12',
    dek: 'Sea lions on the rocks, sea caves to kayak into and clifftop walks above clear water, with an upscale village on top. San Diego at its most beautiful, and its most expensive.',
    body: `## At a glance
- **Best for**: Coast and sea lions
- **From downtown**: 20–30 min drive
- **Getting around**: Car, then on foot
- **Parking**: Arrive before 10
- **Seal pups**: Mid-Dec to mid-May

## The vibe and who it suits
La Jolla is a seaside community about fifteen miles north of downtown, inside the city of San Diego but with the feel of a separate resort town. The village sits on a headland above a rocky, cove-cut coast. Its streets are full of galleries, boutiques and restaurants, and the waterfront below is one of the best stretches of coast in Southern California.

The wildlife is the big draw. Sea lions haul out on the rocks around the cove and harbor seals use the beach at the Children's Pool, all a few steps from the footpath. The water off the cove is a protected underwater park, which keeps it clear and full of fish.

It suits couples, nature lovers, snorkellers and kayakers, and anyone who wants a calmer, more polished stay than the beach towns to the south. It doesn't suit tight budgets: hotels and restaurants are among the city's most expensive.

## When to go
The coast is beautiful year round. Summer and early autumn bring the warmest water for snorkelling and kayaking, and the most visitors. Harbor seals have their pups from mid-December to mid-May, when the beach at the [[Seals at Children's Pool|Children's Pool]] is closed to people so the seals are left alone. You can still watch from the sea wall. Weekday mornings are the calmest time to visit the cove.

## Getting around
Most people drive or take a rideshare from downtown, about twenty to thirty minutes depending on traffic. The UC San Diego Blue Line trolley reaches the university campus to the north, and buses connect to the village. Parking in the village is the hard part: street spaces near the cove fill early, especially on weekends. Arrive before ten, or use one of the paid garages in the village and walk.

Once there, the village and the coastal walk are easy on foot. La Jolla Shores, the long sandy beach to the north, is a short drive or a pleasant half-hour walk along the coast.

## Where to stay
La Jolla has historic grand hotels, boutique inns and beachfront resorts. [[La Valencia Hotel]], the pink landmark above the cove since 1926, is the classic choice. Staying in the village means you can walk the coast at sunrise before the crowds; staying at La Jolla Shores puts you on a sandy beach that's better for swimming and families.

## Eat and drink
The village has the area's best fine dining, much of it with ocean views; [[George's at the Cove]] has been a local favourite for decades, with a more casual rooftop terrace above its dining room. Prospect Street and Girard Avenue are the main restaurant streets. For breakfast, [[The Cottage La Jolla]] is a long-time spot for a relaxed morning. Prices are high, so lunch is often the best value for an ocean-view meal.

## See and do
- Walk the coastal path from [[Ellen Browning Scripps Park]] past [[La Jolla Cove]] to see the sea lions and pelicans on the rocks at [[Point La Jolla]]. Stay well back: they are wild and protected.
- Watch the harbor seals at the [[Seals at Children's Pool|Children's Pool]] from the sea wall.
- Walk down the 145 steps of the tunnel inside the Cave Store to [[Sunny Jim Cave]], dug by hand starting in 1902.
- [[Kayak the La Jolla sea caves|Kayak to the sea caves]] or snorkel the [[La Jolla Underwater Park]] with an outfitter from [[La Jolla Shores]], where the water is calm enough for beginners most mornings.
- See the fish and ocean science at [[Birch Aquarium]], run by the Scripps Institution of Oceanography.
- Watch paragliders launch from the cliffs at the [[Torrey Pines Gliderport]], then walk the trails of [[Torrey Pines State Natural Reserve]] a little further north.
- Visit the [[Salk Institute]] for Louis Kahn's concrete courtyard facing the ocean.
- Drive up to [[Mount Soledad National Veterans Memorial]] for a 360-degree view over the coast and the city.

## A sample day
La Jolla is best started early, before the crowds and the parking queues.
- **Early morning**: breakfast in the village, then the coastal walk while it's quiet.
- **Late morning**: kayak the sea caves or snorkel from [[La Jolla Shores]].
- **Afternoon**: [[Birch Aquarium]] or the [[Torrey Pines State Natural Reserve]] trails, then the [[Torrey Pines Gliderport]] for the views.
- **Evening**: sunset from [[Ellen Browning Scripps Park]], then dinner on Prospect Street.
Water days depend on the swell and the tide, so check conditions the day before and keep the trails as your backup.

## Local tips
- The sea lions smell strongly at times, especially near the cove. It's part of the experience.
- Never approach or feed sea lions or seals. Lifeguards and rangers will ask you to step back, and it's against federal law to harass them.
- The water is cold for much of the year. Outfitters rent wetsuits.
- Tide pools around the coast are best at low tide. Check a tide table before you go.`,
  },

  'san diego|north-park': {
    title: 'The North Park guide',
    updated: '2026-12',
    dek: 'Craft breweries, independent restaurants, vintage shops and a weekly market, in a walkable neighbourhood of 1920s bungalows next to Balboa Park. Where San Diegans go out.',
    body: `## At a glance
- **Best for**: Breweries and food
- **Market**: Thursdays
- **Getting around**: On foot + bus
- **From downtown**: About 10 min drive
- **Next door**: [[Balboa Park]]

## The vibe and who it suits
North Park is the neighbourhood San Diegans point to when they want to show visitors where they actually eat and drink. It grew up in the early twentieth century as a streetcar suburb, and its streets are lined with Craftsman bungalows and Spanish-style cottages. Its main streets, **30th Street** and **University Avenue**, are packed with independent restaurants, breweries, coffee roasters, cocktail bars and vintage shops.

The big neon North Park sign over University Avenue at 30th Street marks the centre. The Observatory North Park, a restored 1929 theatre on University Avenue, hosts touring bands.

It suits food and drink lovers, younger travellers and anyone who wants a neighbourhood feel close to Balboa Park. It doesn't suit people who want the beach or big-name sights on the doorstep.

## When to go
Any time of year. Evenings and weekends are when it comes alive; Sunday brunch is a neighbourhood ritual. The **North Park Thursday Market** runs every Thursday afternoon into the evening on North Park Way, with produce, food stalls and live music.

## Getting around
North Park is walkable once you're there, and the main strips are about a mile long. It's a short drive or rideshare from downtown (about ten minutes), and buses run along University Avenue and 30th Street. Bikes and scooters are common on the flat streets. Street parking is free in many places but tight on weekend nights.

[[Balboa Park]] begins at North Park's western edge; it's a pleasant walk across Morley Field to the museums. [[Hillcrest]] is next door to the west, and South Park, with more small restaurants and shops, is just to the south.

## Where to stay
North Park has few hotels, so most visitors stay in short-term rentals or come in for the evening from downtown, Little Italy or Hillcrest. Staying here means quiet residential streets a few minutes' walk from a big choice of dinners, and an easy drive to the beaches and downtown.

## Eat and drink
North Park was at the heart of San Diego's craft beer boom, and you can walk between several brewery taprooms and beer bars along 30th Street. Many have food trucks or kitchens, and most welcome a relaxed afternoon as much as a night out.

The restaurant scene is independent and varied: tacos, ramen, Vietnamese, wood-fired pizza, vegan, and a lot of brunch. Places change often, so wander 30th Street and University Avenue and follow the crowds. Cocktail bars and dive bars stay open late without the clubby feel of the Gaslamp.

## See and do
- Walk 30th Street from University Avenue south toward South Park, stopping for coffee, records and vintage clothes.
- Shop for food and gifts at the Thursday market.
- See a show at the Observatory North Park.
- Spend a day in [[Balboa Park]] next door: museums, gardens and the [[San Diego Zoo]].
- Wander the side streets to see the historic Craftsman bungalows.

## A sample day
North Park is a neighbourhood for wandering between coffee, beer and vintage shops, with Balboa Park right next door.
- **Morning**: coffee on 30th Street, then a walk across Morley Field into [[Balboa Park]].
- **Midday**: museums or the [[San Diego Zoo]] in Balboa Park.
- **Afternoon**: back to North Park for a brewery and a browse through the vintage shops.
- **Evening**: dinner on 30th Street and a show at the Observatory, or cocktails along University Avenue.
Balboa Park museums often close one weekday, so check before you plan the midday.

## Local tips
- Use rideshares on brewery days. Taprooms are close together but drinking and driving is not worth it.
- Thursday is a good night to visit: market in the afternoon, then dinner.
- If you're staying in Hillcrest, North Park is a fifteen-minute walk along University Avenue.`,
  },

  'san diego|pacific-beach': {
    title: 'The Pacific Beach guide',
    updated: '2026-12',
    dek: 'A busy, young beach town with a boardwalk for bikes and skates, surf schools, tacos and bars that fill up at sunset. San Diego\'s social beach, with calm Mission Bay on its back side.',
    body: `## At a glance
- **Best for**: Beach and nightlife
- **Busiest**: Summer weekends
- **Getting around**: Boardwalk by bike
- **From downtown**: 15–20 min drive
- **Next door**: [[Mission Beach]]

## The vibe and who it suits
Pacific Beach, known to everyone as **PB**, is the city's liveliest beach neighbourhood. It has a long sandy beach and a busy boardwalk on the ocean side, and the quieter shores of Mission Bay behind it. **Garnet Avenue**, the main street, runs inland from [[Crystal Pier]] with surf shops, taco stands, bars and brunch spots.

The crowd is young and social: students, surfers, groups of friends and plenty of visitors. Days are about the beach and the boardwalk; nights are about the bars on Garnet and Mission Boulevard.

It suits groups of friends, surfers, young travellers and anyone who wants to stay on the sand and walk to bars. Families may prefer the quieter north end near Tourmaline or the bay beaches, and anyone after calm should pick La Jolla or Coronado instead.

## When to go
Summer is peak season, with the warmest water, crowds and a party atmosphere, especially at weekends. Late summer and early autumn bring the warmest ocean. Spring and autumn weekdays are calmer and cheaper. Mornings in May and June are often grey at the coast.

## Getting around
PB is about fifteen to twenty minutes by car from downtown and the airport. Buses connect it to the Old Town Transit Center and the trolley, and the UC San Diego Blue Line's Balboa Avenue station is a short ride inland.

Once you're there, the best way around is the **boardwalk**, Ocean Front Walk, which runs about three miles south through Mission Beach to the channel. Bikes, beach cruisers, electric bikes and skates are for rent all along it. Parking near the beach is hard on summer weekends; arrive early or stay within walking distance.

## Where to stay
Hotels and motels line the beachfront and Mission Boulevard, and there are many holiday rentals. The Crystal Pier Hotel rents cottages on the pier itself, built in the 1920s, and books up far ahead. Staying near Garnet Avenue puts you next to the nightlife, and noise. The streets north of the pier, toward Tourmaline, are calmer. Bayside resorts on Mission Bay, like [[Paradise Point Resort & Spa]], suit families who want calm water and pools.

## Eat and drink
PB's food is casual and fun: fish tacos, burritos, poke, brunch, smoothie bowls and pizza by the slice. Garnet Avenue and Mission Boulevard have the most choice. Many bars have ocean-view patios, and happy hours are a big part of the local routine. Nights on Garnet can be loud and crowded, especially Friday and Saturday.

## See and do
- Walk out on [[Crystal Pier]] for the classic view back over the beach.
- Rent a bike and ride the [[Pacific Beach boardwalk]] south to Mission Beach and [[Belmont Park]], home of the 1925 [[Giant Dipper Roller Coaster]].
- Take a surf lesson. [[Tourmaline Surfing Park]] at the north end is a well-known spot for beginners and longboarders.
- Paddleboard or kayak on the calm water of [[Mission Bay Park]], or picnic at [[Crown Point Shores]] on the bay.
- Watch the sunset from [[Kate Sessions Park]] on the hill above PB, with views over the bay, the city and the ocean.

## A sample day
Pacific Beach is at its best when you let the sun and the tide set the plan.
- **Morning**: a surf lesson or an early run on the [[Pacific Beach boardwalk]].
- **Midday**: fish tacos and a rest on the sand.
- **Afternoon**: bikes along the boardwalk to [[Belmont Park]], or paddleboarding on [[Mission Bay Park]].
- **Evening**: sunset from [[Kate Sessions Park]] or [[Crystal Pier]], then dinner and drinks on Garnet Avenue.
Bring a layer for the evening, as the beach cools quickly after sunset.

## Local tips
- Alcohol isn't allowed on the beach or boardwalk.
- Swim near the lifeguard towers and watch for rip currents.
- The boardwalk has a speed limit for bikes and scooters, and it gets crowded at weekends. Go slowly.
- Bring a jacket for the evening: it cools down fast once the sun sets.`,
  },
};
