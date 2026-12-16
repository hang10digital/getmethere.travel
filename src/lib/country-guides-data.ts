import type { GuideSeed } from './guides-data';

/**
 * Long-form country guides, keyed "country:<ISO code>" (countryGuideKey). Same tiny Markdown as the city
 * guides (guides-data.ts): an optional "## At a glance" of "- **Label**: text" lines, "## " sections, "- "
 * lists, **bold**, and [[City]] mentions, which link to that city's page when travellers have one and show
 * its card under the section.
 *
 * Written December 2026 from official tourism, government and encyclopaedic sources. Country guides stay
 * at the level of regions, routes and seasons: no prices, opening hours or visa rules (the country page has
 * live entry rules for the reader's passport). New guides are added in the weekly slot.
 */
export const COUNTRY_GUIDE_SEEDS: Record<string, GuideSeed> = {
  'country:JP': {
    title: 'Japan travel guide',
    updated: '2026-12',
    dek: 'Neon cities, quiet temples, hot springs and some of the best trains on earth. How to split a first or fifth trip between Tokyo, Kyoto and the places most visitors never reach, and when each region is at its best.',
    body: `## At a glance
- **Best time**: Late Mar–May, Oct–Nov
- **Fly into**: Tokyo (HND or NRT), Osaka (KIX)
- **Getting around**: Shinkansen + IC card
- **Money**: Cards widely taken; carry some cash
- **Language**: Japanese; English signs on trains
- **How long**: 10–14 days for a first trip

## Japan in a nutshell
Japan is a long chain of islands, and most trips happen on the biggest, Honshu, where [[Tokyo]], [[Kyoto]] and [[Osaka]] sit along one fast rail line. North of Honshu is Hokkaido, wide and wild with deep winter snow. To the south and west are Shikoku and Kyushu, with hot spring towns, volcanoes and a warmer climate, and far to the south the subtropical Okinawa islands.

What surprises most first-timers is how easy it is. Trains run to the minute, streets are clean and safe, and convenience stores sell good food at any hour. What surprises them second is how varied it is: an hour from the busiest crossing in the world you can be sleeping on tatami mats in a mountain inn, bathing outdoors in a hot spring.

## Where to go
**Tokyo** is a cluster of very different neighbourhoods rather than one centre: Shinjuku and Shibuya for lights and crowds, Asakusa for old temples, Ginza for shopping, and quiet residential lanes everywhere in between. Give it at least three days.

**Kyoto** was the imperial capital for more than a thousand years and is the place for temples, shrines, gardens and the old geisha district of Gion. Go early in the morning to the famous sights, then get lost in the side streets. Nara, with its giant Buddha and free-roaming deer, is an easy day trip.

**Osaka** is Kyoto's loud, friendly neighbour and the country's street food capital. Many people use it as a base for Kyoto and Nara, or a stop before flying home from Kansai airport.

**[[Hiroshima]]** is a moving visit for the Peace Memorial Park and museum, and the island of Miyajima, with its shrine gate standing in the sea, is a short ferry ride away.

**The Japanese Alps** hold some of the country's most atmospheric towns: [[Takayama]] with its old merchant streets, [[Kanazawa]] with Kenroku-en garden and a preserved geisha quarter, and the farmhouse villages of Shirakawa-go between them. In winter, [[Hakuba]] and [[Nozawa Onsen]] are ski towns.

**Mount Fuji** is best seen from the lakes around [[Kawaguchiko]] or from the hot spring resort of [[Hakone]], both easy from Tokyo. Clouds hide it often, so give yourself a morning or two. [[Nikko]], north of Tokyo, has ornate shrines in cedar forest.

**Hokkaido** is for powder snow at [[Niseko]] and [[Furano]], the snow festival in [[Sapporo]] in February, and lavender fields and hiking in summer, when the rest of Japan is hot and humid.

**Kyushu** has the lively food city of [[Fukuoka]], the hot spring towns of [[Beppu]] and [[Yufuin]], and [[Nagasaki]], a port with a long history of trade with the outside world.

**Further off**, the ancient Kumano Kodo pilgrimage trails pass through [[Chikatsuyu]] and [[Yunomine]], the temple town of [[Koyasan]] lets you stay overnight with monks, [[Naoshima]] is an island of modern art in the Seto Inland Sea, and [[Yakushima]] is a mossy forest island of ancient cedars. For beaches, head to [[Okinawa]] or [[Ishigaki]].

## Getting around
The Shinkansen (bullet train) links most big cities, and it's the fastest way between Tokyo, Kyoto, Osaka and Hiroshima. Seats can be reserved or unreserved; reserve in busy holiday weeks. Whether a Japan Rail Pass is worth it depends on your route, so add up the single fares before you buy one.

For local trains, subways and buses, load a rechargeable IC card such as Suica, Pasmo or ICOCA, which you can also add to a phone wallet. They work across most of the country and in many shops.

Big suitcases are awkward on trains. Japan's luggage forwarding services (takkyubin) will send a bag to your next hotel, usually arriving the next day, so you can travel light between cities.

Japan drives on the left. A car is only worth it in rural areas such as Hokkaido, Kyushu's countryside or the islands, and you'll need an International Driving Permit from the right convention.

## When to go
Spring (late March to early April for cherry blossom in Tokyo and Kyoto, later further north) and autumn (November for red maple leaves) are the most beautiful and the most crowded. Book rooms early for both.

June is the rainy season across most of the country except Hokkaido. July and August are hot and humid, and typhoons can disrupt travel from August into September, though summer is also festival season. Winter is cold and clear on the Pacific side and snowy on the Sea of Japan side and in Hokkaido; it's a good time for city trips, onsen and skiing.

Avoid travelling between towns during Golden Week (late April to early May), Obon (mid-August) and the New Year holidays if you can, when Japanese families are on the move.

## Money, tipping and manners
Tipping isn't done and can cause confusion; good service is simply expected. Cards and phone payments are accepted almost everywhere in cities, but small restaurants, shrines and rural inns may still be cash only, and convenience store ATMs reliably take foreign cards.

A few customs help: take shoes off where you see a step up or slippers at the door, don't eat while walking on busy streets, keep phone calls off trains, and queue neatly. At hot springs, wash and rinse thoroughly before getting in, and keep your small towel out of the water. Some baths don't allow visible tattoos, so ask, or book a private bath.

## Sample routes
- **One week**: Tokyo (3 nights), Hakone or Kawaguchiko (1), Kyoto (3), with a day in Nara.
- **Two weeks**: Tokyo, Hakone, Takayama, Kanazawa, Kyoto, Osaka and Hiroshima with Miyajima.
- **Winter**: Tokyo, then Niseko or Hakuba for skiing, and a night at a snowy onsen town.
- **Second trip**: Fukuoka, Beppu and Nagasaki in Kyushu, or the Kumano Kodo trail and Koyasan.`,
  },

  'country:IT': {
    title: 'Italy travel guide',
    updated: '2026-12',
    dek: 'Ancient ruins, Renaissance art, lakes, mountains and an entire country obsessed with lunch. How to plan beyond the Rome, Florence and Venice triangle, and when to beat the crowds.',
    body: `## At a glance
- **Best time**: Apr–Jun, Sep–Oct
- **Fly into**: Rome (FCO), Milan (MXP), Venice (VCE)
- **Getting around**: High-speed trains
- **Money**: Cards widely taken; small cash for cafés
- **Language**: Italian
- **How long**: 10 days for the classic route

## Italy in a nutshell
Italy is a long peninsula with the Alps across the top, the Apennine mountains down its spine and the sea on three sides. Each of its 20 regions has its own dialect, food and pride, and the country only became one nation in the 1860s, which is why Bologna, Naples and Turin feel so different from each other.

Most first trips follow the same three cities, and for good reason. But the country rewards slowing down: a few nights in a hill town, a lake or a fishing village give you the side of Italy that day trips miss.

## Where to go
**[[Rome]]** has 2,000 years of history layered on top of itself: the Colosseum and Forum, the Pantheon, the Vatican Museums and St Peter's, and baroque squares and fountains everywhere in between. Three or four days is a good start.

**[[Florence]]** is the cradle of the Renaissance, packed with art in the Uffizi and the Accademia and crowned by the Duomo. Use it as a base for Tuscany: rolling hills, cypress-lined roads and wine towns like [[Pienza]] in the Val d'Orcia.

**[[Venice]]** is a city of canals with no cars at all. Stay at least one night to see it once the day visitors leave. On some busy days the city charges day-trippers an access fee, so check before you go.

**The north** has the lakes, [[Lake Como]] and [[Lake Garda]], with their villas and ferries, [[Verona]] with its Roman arena, food-loving [[Bologna]], and [[Turin]] with Alpine views and grand cafés. In autumn, [[Alba]] in Piedmont is the place for white truffles and Barolo wine.

**The mountains**: the [[Dolomites]] are some of Europe's most dramatic peaks, for hiking in summer and skiing in winter. Base yourself in [[Cortina d’Ampezzo]], [[Ortisei]] or [[Val Gardena]], and see the emerald [[Lago di Braies]] early in the day.

**The coast**: the [[Cinque Terre]], five fishing villages including [[Vernazza]], are joined by a coastal train and hiking trails, with [[Portofino]] a little further up the Riviera. In the south, the Amalfi Coast hangs on cliffs above the sea at [[Positano]] and [[Ravello]].

**The south** is warmer, cheaper and less polished. [[Naples]] is chaotic and brilliant, with the best pizza anywhere and Pompeii next door. [[Matera]] has cave dwellings carved into a ravine, and [[Puglia]] has whitewashed towns, olive groves and long beaches.

**Sicily** is almost a country of its own: [[Palermo]] for markets and street food, [[Taormina]] high above the sea, [[Catania]] under Mount Etna, and [[Syracuse]] for Greek ruins. Sardinia's [[Costa Smeralda]] has some of the clearest water in the Mediterranean, and [[Vulcano]] in the Aeolian islands has hot mud baths.

## Getting around
Two companies, Trenitalia (Frecciarossa) and Italo, run high-speed trains between the big cities: Rome to Florence takes about an hour and a half, Florence to Venice about two hours. Book these ahead for better fares. Slower regional trains reach smaller towns; if you have a paper ticket, validate it before boarding.

A car makes sense for Tuscany, Puglia, Sicily and the Dolomites, but not in cities. Most historic centres are ZTL zones (limited traffic areas) watched by cameras, and driving into one by mistake brings a fine in the post weeks later. Park outside and walk in.

Ferries connect the mainland to Sicily, Sardinia and the smaller islands, and boats run along the Amalfi Coast and the lakes in season.

## When to go
April to June and September to October are the sweet spots: warm, green and less crowded. July and August are hot, especially in the cities and the south, and beaches fill up. Around Ferragosto (15 August) many Italians take their holidays, so some city restaurants close while the coast is packed.

Winter is quiet and cool in the cities, good for museums without queues, and the ski season runs in the Alps and Dolomites. Easter and Christmas are big festive times in Rome.

## Money, tipping and manners
Cards are accepted in most places, but keep some cash for small cafés and markets. Many restaurants add a "coperto", a small per-person cover charge, to the bill; it isn't a tip. Tipping is optional; rounding up or leaving a little for good service is plenty.

Coffee is drunk quickly, standing at the bar; sitting at a table often costs more. Cappuccino is a breakfast drink. Lunch and dinner are later than in the US or UK, and many shops close for a few hours in the afternoon in smaller towns. To enter churches, including St Peter's, cover your shoulders and knees.

## Sample routes
- **Ten days, the classic**: Rome (4 nights), Florence (3) with a Tuscany day, Venice (2).
- **Two weeks**: add Cinque Terre between Florence and Venice, or the Amalfi Coast and Naples after Rome.
- **North**: Milan, Lake Como, Verona, the Dolomites and Venice.
- **South**: Naples, Matera, Puglia, then fly to Sicily for Palermo, Taormina and Syracuse.`,
  },

  'country:MX': {
    title: 'Mexico travel guide',
    updated: '2026-12',
    dek: 'Ancient cities, colonial towns, Caribbean reefs, Pacific surf breaks and some of the world’s great food. How to choose between Mexico City, the Yucatán, Oaxaca and the coasts, and when the weather is on your side.',
    body: `## At a glance
- **Best time**: Nov–Apr (dry season)
- **Fly into**: Mexico City (MEX), Cancún (CUN)
- **Getting around**: Domestic flights + ADO buses
- **Money**: Pesos; cash for markets and taxis
- **Language**: Spanish
- **How long**: 10–14 days for two regions

## Mexico in a nutshell
Mexico is huge, about three times the size of Texas, with 32 states that range from desert to rainforest and from beach to snowy volcano. Most trips mix two or three regions rather than trying to see it all: the capital and the colonial highlands, the Yucatán peninsula with its ruins and cenotes, Oaxaca, or the Pacific coast and Baja California.

The food alone is worth the trip. Each region has its own dishes, from Oaxaca's moles to Yucatán's cochinita pibil and Baja's fish tacos, and markets and street stalls are often where the best meals are.

## Where to go
**[[Mexico City]]** is one of the world's great cities, built on top of the Aztec capital Tenochtitlan. See the Templo Mayor and the cathedral in the historic centre, the Anthropology Museum in Chapultepec Park, the leafy Roma and Condesa neighbourhoods, and the canals of Xochimilco. The pyramids of Teotihuacan are an easy day trip. The city sits at about 2,240 metres, so take the first day slowly.

**The colonial highlands** north of the capital hold some of the prettiest towns in the Americas: [[San Miguel de Allende]], [[Guanajuato]] with its painted hillsides and tunnels, and [[Puebla]], famous for its tiled churches and mole poblano. [[Guadalajara]] is the home of mariachi, with tequila country nearby.

**[[Oaxaca]]** is a favourite for food, crafts and mezcal, with the hilltop ruins of Monte Albán just outside town. Its Pacific coast has surf at [[Puerto Escondido]], the laid-back village of [[Mazunte]] and the bays of [[Huatulco]].

**The Yucatán peninsula** is where most visitors land. [[Mérida]] and [[Valladolid]] are calm, colourful colonial cities close to Chichén Itzá, Uxmal and hundreds of cenotes, the freshwater sinkholes you can swim in. On the Caribbean coast, [[Tulum]] has ruins above the beach, [[Playa del Carmen]] is lively, [[Cozumel]] is famous for diving, and [[Isla Mujeres]] and [[Holbox]] are slower island escapes. Inland, [[Bacalar]] has a lagoon of seven shades of blue.

**Chiapas** in the far south has the jungle-wrapped Maya city of [[Palenque]] and the highland town of [[San Cristóbal de las Casas]].

**The Pacific coast** runs from [[Puerto Vallarta]] and the surf town of [[Sayulita]] up to [[Mazatlán]].

**Baja California** is a long desert peninsula between the Pacific and the Sea of Cortez: [[Los Cabos]] for resorts, [[Todos Santos]] for an artsy small town, [[Valle de Guadalupe]] and [[Ensenada]] for wine and seafood, and [[San Ignacio Lagoon]] for close encounters with gray whales in winter. The Chepe train through [[Copper Canyon]] crosses one of North America's deepest canyon systems.

## Getting around
Distances are long, so fly between regions. Volaris, Viva Aerobus and Aeroméxico cover dozens of cities, often more cheaply than you'd expect. For shorter hops, first-class buses (ADO in the south and east, and others elsewhere) are comfortable and reliable. The Tren Maya runs a loop around the Yucatán peninsula linking Cancún, Mérida, Palenque and Bacalar.

In cities, use Uber, DiDi or taxis from official stands rather than hailing on the street. Renting a car works well in the Yucatán and Baja, where roads are good; avoid driving at night in rural areas, and fill up at staffed petrol stations while watching the pump.

## When to go
The dry season, roughly November to April, is the best time for most of the country, with warm days and little rain. From about June to October the rainy season brings short, heavy afternoon storms, green landscapes and fewer visitors. Hurricane season on both coasts runs from June to November, peaking around September.

On the Caribbean coast, seaweed (sargassum) washes up on some beaches mostly in spring and summer; it varies a lot year to year. Gray whales are in Baja's lagoons from about January to April.

The Day of the Dead (1 and 2 November) is a highlight in Oaxaca, Mexico City and Michoacán. Easter week and Christmas are busy holiday times for Mexicans too.

## Safety, money and manners
Safety varies a lot by state, and most travellers visit without problems. Read the travel advisory on the country page, which goes state by state, use registered taxis or apps, and keep valuables out of sight.

Don't drink tap water; bottled or filtered water is everywhere, and ice in restaurants is normally made from purified water. Pesos are best for markets, street food, taxis and tips; use ATMs inside banks. A tip of 10–15 percent is normal in restaurants. A few words of Spanish go a long way, and a polite "buenos días" before asking anything is expected.

## Sample routes
- **One week**: Mexico City (4 nights) with Teotihuacan, then Oaxaca (3).
- **Ten days in the Yucatán**: Mérida, Valladolid with Chichén Itzá, Tulum and Bacalar.
- **Two weeks**: Mexico City, San Miguel de Allende and Guanajuato, Oaxaca, then the Oaxacan coast.
- **Baja road trip**: Los Cabos, Todos Santos and La Paz, or the wine valley from San Diego.`,
  },

  'country:FR': {
    title: 'France travel guide',
    updated: '2026-12',
    dek: 'Paris, châteaux, vineyards, Alpine peaks and the Riviera, linked by some of Europe’s fastest trains. How to plan a trip beyond the capital and when each region shines.',
    body: `## At a glance
- **Best time**: May–Jun, Sep
- **Fly into**: Paris (CDG or ORY), Nice (NCE)
- **Getting around**: TGV trains, car in the countryside
- **Money**: Cards almost everywhere
- **Language**: French
- **How long**: 10 days for Paris and one region

## France in a nutshell
France is the most visited country in the world, and it earns it with variety: a capital packed with art, then mountains, beaches, vineyards and small medieval towns all within a few hours by fast train. Its 13 mainland regions each have their own food and character, from butter and cider in Normandy to olive oil and rosé in Provence.

Most trips pair [[Paris]] with one or two regions. The country is big enough that trying to see it all in one go mostly means time on trains.

## Where to go
**[[Paris]]** needs at least four days: the Louvre, Musée d'Orsay, Notre-Dame (reopened in December 2024 after the fire), the Eiffel Tower, Montmartre and the Marais, plus Versailles as a day trip. [[Marne-la-Vallée]], east of the city, is home to Disneyland Paris.

**Normandy and Brittany**: the D-Day landing beaches and the Bayeux Tapestry in [[Bayeux]], the tidal island abbey of [[Mont-Saint-Michel]], and the walled port of [[Saint-Malo]] with its seaside neighbour [[Dinard]].

**The Loire Valley** is château country. [[Amboise]] makes a good base for Chenonceau, Chambord and a bike ride along the river.

**The east**: Champagne houses in [[Reims]], Burgundy wine in [[Beaune]], and half-timbered Alsace in [[Strasbourg]] and [[Colmar]], famous for Christmas markets.

**[[Lyon]]** is often called France's food capital, with traditional bouchon restaurants and a beautiful old town. From there the Alps are close: lakeside [[Annecy]], and [[Chamonix]] under Mont Blanc for hiking and skiing.

**Provence and the Riviera**: hilltop villages like [[Gordes]], lavender in early summer, the port city of [[Marseille]], and [[Nice]] on the Côte d'Azur, a base for Monaco, Antibes and Èze.

**The southwest**: wine in [[Bordeaux]], surf and Basque food in [[Biarritz]], and caves, castles and markets in the Dordogne around [[Sarlat-la-Canéda]].

**Corsica** is a mountainous island with some of France's best beaches. [[Bonifacio]] sits on white cliffs at its southern tip.

## Getting around
The TGV high-speed network fans out from Paris: Lyon in about two hours, Marseille in about three, Bordeaux in about two. Fares rise as trains fill, so book early. Ouigo is SNCF's low-cost high-speed brand, with fewer frills and some trains leaving from stations outside central Paris.

Rent a car for the Loire, Provence, the Dordogne, Normandy's coast and Corsica. Motorways have tolls (péage), and many city centres are low-emission zones that need a Crit'Air sticker, so check before driving in. In Paris, the Métro is the easiest way around, and you can pay by contactless card or phone.

## When to go
May, June and September are the best all-round months: warm, long days and fewer crowds than midsummer. Lavender in Provence peaks from late June to July. July and August are hot and busy on the coasts, and many Parisians leave the city in August, so some small shops and restaurants close.

Autumn brings the grape harvest in the wine regions. Winter is quiet and grey in Paris but magical in Alsace at Christmas, and the Alps have one of Europe's biggest ski areas.

## Money, tipping and manners
Service is included in restaurant bills ("service compris"), so a tip isn't expected; leaving a little extra for good service is a kind gesture. Cards are taken almost everywhere, including for small amounts.

Always say "bonjour" when you walk into a shop or start a conversation, and "au revoir" when you leave. It matters more than you might think. Lunch is a proper meal, and outside cities many kitchens close between lunch and dinner. Some museums close one day a week, so check before planning a day around one.

## Sample routes
- **One week**: Paris (4 nights), then Normandy with Mont-Saint-Michel (3).
- **Ten days**: Paris, then the TGV to Lyon and on to Provence and Nice.
- **Wine lovers**: Paris, Reims, Beaune, Lyon, or Bordeaux and the Dordogne.
- **Winter**: Paris, Strasbourg and Colmar for the Christmas markets, or Chamonix for skiing.`,
  },

  'country:ES': {
    title: 'Spain travel guide',
    updated: '2026-12',
    dek: 'Moorish palaces, Gaudí, pintxo bars, flamenco and islands with sun all year. How to choose between Andalusia, Barcelona, the green north and the islands, and how to eat like a local.',
    body: `## At a glance
- **Best time**: Apr–Jun, Sep–Oct
- **Fly into**: Madrid (MAD), Barcelona (BCN), Málaga (AGP)
- **Getting around**: High-speed trains (AVE)
- **Money**: Cards everywhere
- **Language**: Spanish; Catalan, Basque, Galician
- **How long**: 10 days for two regions

## Spain in a nutshell
Spain is made of 17 autonomous communities, several with their own language and a strong sense of identity. The south, Andalusia, is the Spain of flamenco, whitewashed villages and Moorish palaces. Catalonia and the Basque Country in the north have their own languages and food cultures. In between is the high, dry plateau around Madrid, and offshore are two very different island groups, the Balearics and the Canaries.

The rhythm of the day is different here. Lunch is the main meal, usually from about two, and dinner rarely starts before nine. Plan around it and you'll eat much better.

## Where to go
**[[Madrid]]** has three world-class art museums close together (the Prado, Reina Sofía and Thyssen), the Retiro park and a famous nightlife. Toledo and Segovia are easy day trips by train.

**[[Barcelona]]** mixes Gaudí's Sagrada Família and Park Güell, the medieval Gothic Quarter and city beaches. North of the city, the [[Costa Brava]] has coves and fishing towns.

**Andalusia** is the most visited region. [[Seville]] has the cathedral, the Alcázar and orange-scented squares; [[Granada]] has the Alhambra, which needs a timed ticket booked well ahead; [[Malaga|Málaga]] is the main airport and a lively city with a Picasso museum. In between are white villages such as [[Arcos de la Frontera]] and Ronda on its gorge, and the old port of [[Cádiz]].

**The green north** looks nothing like the postcard image of Spain. [[San Sebastián]] is a beautiful bay city and a pintxo (Basque bar snack) paradise, [[Bilbao]] has the Guggenheim, and Asturias has the Picos de Europa mountains near [[Cangas de Onís]] and cider houses in [[Oviedo]].

**[[Valencia]]** is the home of paella, with the futuristic City of Arts and Sciences and a long city beach. Its Fallas festival in March fills the streets with giant figures that are burned on the last night.

**The Balearic Islands**: [[Mallorca]] has its capital [[Palma]], the mountain village of [[Deià]] and beautiful coves; [[Menorca]] is quieter, [[Ibiza]] is famous for clubs but has calm corners too.

**The Canary Islands** lie off the coast of Africa and stay warm all year: [[Tenerife]] has Mount Teide, Spain's highest peak, [[Lanzarote]] has volcanic landscapes, and [[Fuerteventura]] has long beaches and wind for kitesurfing.

## Getting around
Spain has Europe's largest high-speed rail network. Madrid to Seville or Barcelona takes about two and a half hours on the AVE, and competition from Ouigo and Iryo has made fares cheaper on the busiest routes. Book ahead for the best prices.

Cheap domestic flights reach the islands and connect far corners. A rental car is the best way to see the white villages of Andalusia, the north coast and the islands; city centres are better on foot and metro.

## When to go
Spring and autumn are ideal: warm, sunny and comfortable for walking. July and August bring heat inland, often 40°C in Seville and Córdoba, and crowds on the coasts, though the north stays milder. Winter is mild on the south coast and warm in the Canaries, and Madrid is crisp and sunny.

Semana Santa (Holy Week before Easter) brings processions to Andalusia, especially Seville, and the Feria de Abril follows soon after. August is Spain's main holiday month, when cities quieten and beaches fill.

## Money, tipping and manners
Cards and phone payments are accepted almost everywhere. Tipping is modest: rounding up or leaving small change is normal, and a bit more for great service in a restaurant.

Tapas culture varies: in Granada and a few other cities a small tapa often comes free with a drink, while in the Basque Country you pick pintxos off the bar. The "menú del día" at lunch is the best-value meal of the day. Shops in smaller towns often close in the mid-afternoon.

## Sample routes
- **One week**: Barcelona (3 nights), then the train to Madrid (3) with a day in Toledo.
- **Ten days in Andalusia**: Seville, Córdoba, Granada and Málaga, with a drive through the white villages.
- **The north**: Bilbao, San Sebastián and the Picos de Europa.
- **Two weeks**: Madrid, Seville, Granada and Barcelona, or add a week on Mallorca.`,
  },

  'country:GB': {
    title: 'United Kingdom travel guide',
    updated: '2026-12',
    dek: 'London, Highland glens, Roman baths, castle towns and pubs with open fires. How to plan a trip across England, Scotland, Wales and Northern Ireland, and how to cope with the weather.',
    body: `## At a glance
- **Best time**: May–Sep
- **Fly into**: London (LHR, LGW), Edinburgh (EDI)
- **Getting around**: Trains; car for the Highlands
- **Money**: Pounds; contactless everywhere
- **Language**: English; Welsh and Gaelic too
- **How long**: 10 days for London and one more region

## The UK in a nutshell
The United Kingdom is four nations: England, Scotland, Wales and Northern Ireland. Each has its own flag, character and, in Scotland and Northern Ireland, its own banknotes (all spend the same pound). England is the most populated and has most of the big cities; Scotland has the wildest landscapes; Wales has mountains, castles and its own language on every sign; Northern Ireland has a dramatic coast and a capital that has reinvented itself.

Distances are small compared with the US, but travel takes longer than the map suggests, especially in the Scottish Highlands, where roads are narrow and winding.

## Where to go
**[[London]]** needs four or five days. Many of its great museums, including the British Museum, the National Gallery, the Natural History Museum and Tate Modern, are free. Add the Tower of London, Westminster, a West End show and a walk along the South Bank, then explore neighbourhoods like Camden, Notting Hill and Greenwich.

**Easy from London**: [[Oxford]] with its colleges, [[Bath]] with Roman baths and Georgian crescents, and Stonehenge, which is often combined with Bath. The Cotswolds villages are nearby.

**The north of England**: [[York]] has medieval walls, the Minster and the Shambles, [[Liverpool]] has the Beatles and a great waterfront, and the Lake District, around [[Grasmere]], has the best hill walking in England.

**The southwest**: Cornwall has surf beaches, coastal paths and the artists' town of [[St Ives]].

**Scotland**: [[Edinburgh]] has a castle on a volcanic rock and a famous festival every August; [[Glasgow]] has the music, art and friendlier prices. Then head into the Highlands: [[Inverness]] and Loch Ness, [[Fort William]] under Ben Nevis, the valley of [[Glencoe]], and the [[Isle of Skye]] with its jagged peaks and the Old Man of Storr. [[Isle of Mull]] has wildlife and the colourful harbour of Tobermory, and [[Islay]] is a pilgrimage for whisky fans.

**Wales**: Eryri (Snowdonia) National Park, around [[Betws-y-Coed]], has mountains, waterfalls and slate villages, and the north coast has some of Europe's finest castles.

**Northern Ireland**: [[Belfast]] has the Titanic museum and a lively food scene, and the Causeway Coast has the Giant's Causeway basalt columns near [[Bushmills]], home of the old distillery.

## Getting around
Trains link all the big cities; London to Edinburgh takes about four and a half hours, and to York or Bath under two. Fares vary hugely: book "Advance" tickets for a specific train weeks ahead, and look at railcards if you're travelling a lot. In London, tap a contactless card or phone on the Tube and buses, and daily fares are capped automatically.

For the Highlands, the Lake District, Cornwall and Wales, a car gives you far more freedom. The UK drives on the left, and many rural roads in Scotland are single-track with passing places: pull in to let others pass. Ferries reach Skye's neighbours, Mull and Islay.

## When to go
Late spring to early autumn (May to September) gives the longest days and the best chance of good weather; in June, Scotland has light until nearly midnight. Even then, the weather changes fast, so pack layers and a waterproof whatever the month. In the Highlands, small biting midges are a nuisance from about June to August.

August is festival month in Edinburgh, when rooms fill up and prices rise. Winter is short-daylight and damp, but cities are cosy, with Christmas markets and pub fires, and London's museums are quieter.

## Money, tipping and manners
Contactless card and phone payments are accepted almost everywhere, even in many market stalls and taxis. In restaurants, a service charge of about 12.5 percent is often already on the bill; if it isn't, about 10 percent is normal. Tipping isn't expected in pubs, where you order and pay at the bar.

Queueing is taken seriously, and so is standing on the right on Tube escalators. Pub culture is part of the trip: Sunday roasts, local ales and quiz nights.

## Sample routes
- **One week**: London (4 nights), then Bath or Oxford (1), and York (2).
- **Ten days, England and Scotland**: London, York, Edinburgh, then a Highlands loop by car.
- **Highlands and islands**: Edinburgh, Inverness, Isle of Skye, Fort William and Glencoe, Glasgow.
- **Two weeks**: add the Lake District, North Wales or a ferry to Belfast and the Causeway Coast.`,
  },

  'country:PT': {
    title: 'Portugal travel guide',
    updated: '2026-12',
    dek: 'Tiled cities, surf beaches, port wine terraces and two groups of Atlantic islands. A small country that packs in a lot, and is easy to see by train, car and short flights.',
    body: `## At a glance
- **Best time**: Apr–Jun, Sep–Oct
- **Fly into**: Lisbon (LIS), Porto (OPO), Faro (FAO)
- **Getting around**: Trains between cities, car elsewhere
- **Money**: Euros; cards widely taken
- **Language**: Portuguese; English widely spoken
- **How long**: 7–10 days for the mainland

## Portugal in a nutshell
Portugal is a narrow country on the Atlantic edge of Europe, and its whole history faces the sea: this was the nation of explorers that sailed around Africa to India and reached Brazil. Today it's one of Europe's easiest places to travel, with friendly people, great seafood and a mild climate.

The mainland runs from the green, hilly north around [[Porto]] and the [[Douro Valley]], through [[Lisbon]] and the wide plains of the Alentejo, to the sunny Algarve coast in the south. Out in the Atlantic are two island groups, [[Madeira]] and the [[Azores]], each a world of its own.

## Where to go
**[[Lisbon]]** spreads over seven hills above the Tagus river. Ride the old trams through the Alfama and Graça, see the monastery and tower at Belém, and catch a fado performance in the evening. Day trips include the fairy-tale palaces of [[Sintra]] and the beach town of Cascais.

**[[Porto]]** is a granite city on the Douro river, with tiled churches, the Ribeira waterfront and the port wine lodges across the river in Vila Nova de Gaia. Up the river, the [[Douro Valley]] has steep terraced vineyards and quintas you can stay at; the harvest is in September.

**The coast**: [[Ericeira]] is a World Surfing Reserve within easy reach of Lisbon, and further north, Nazaré is known for some of the biggest waves ever surfed, in winter. South of Lisbon, [[Comporta]] has rice fields, dunes and quiet beaches.

**The Algarve** has golden cliffs, sea caves and coves. [[Lagos]] is a lively base for boat trips and beaches, and [[Sagres]], at the far southwestern tip of Europe, is wild and windy with great surf.

**The Alentejo**, between Lisbon and the Algarve, is a land of cork trees, vineyards and whitewashed towns like Évora, with its Roman temple.

**[[Madeira]]** is a subtropical island of mountains, cliffs and flowers, famous for walking along its levadas (old irrigation channels). The **[[Azores]]** are nine volcanic islands in the middle of the Atlantic, with crater lakes, hot springs and whale watching; [[Ponta Delgada]] on São Miguel is the main gateway.

## Getting around
The fast Alfa Pendular and Intercidades trains link Lisbon and Porto in about three hours, and continue to the Algarve. For the Douro, a scenic regional line follows the river from Porto. Buses fill the gaps between towns.

A car is the best way to see the Alentejo, the Algarve's beaches, the Douro's quintas and the islands. Motorways have electronic tolls, so ask the rental company how they're charged. In Lisbon and Porto, use the metro, trams and your feet: both cities are hilly, so bring comfortable shoes.

Madeira and the Azores are short flights from Lisbon and Porto.

## When to go
Spring and early autumn are lovely everywhere, with warm days and fewer crowds. July and August are hot inland and busy on the Algarve, though the Atlantic stays cool for swimming. Winter is mild on the coast but rainy in the north; it's the season for big-wave watching at Nazaré.

Lisbon celebrates its saints in June with street parties and grilled sardines, especially around 12 and 13 June, and Porto's São João festival on the night of 23 June is one of Europe's biggest street parties.

## Money, tipping and manners
Cards are accepted widely, but small cafés and village restaurants sometimes prefer cash. In restaurants, bread, olives and other starters brought to the table without asking are charged if you eat them; send them back if you don't want them. Tipping is modest: rounding up or about 5 to 10 percent for good service.

Try a pastel de nata (custard tart) with a strong coffee, bacalhau (salt cod) in one of its many forms, and vinho verde in the north.

## Sample routes
- **One week**: Lisbon (3 nights) with Sintra, Porto (2), Douro Valley (2).
- **Ten days**: Porto, Douro, Lisbon, then the Algarve around Lagos.
- **Slow road trip**: Lisbon, Comporta, the Alentejo and the west Algarve.
- **Islands**: a week walking on Madeira, or hopping between São Miguel and other Azores islands.`,
  },

  'country:AU': {
    title: 'Australia travel guide',
    updated: '2026-12',
    dek: 'A continent of a country: harbour cities, the Great Barrier Reef, the red centre, rainforest, wine regions and wildlife you won’t see anywhere else. How to choose a region and match it to the season.',
    body: `## At a glance
- **Best time**: Sep–Nov, Mar–May (south)
- **Fly into**: Sydney (SYD), Melbourne (MEL), Brisbane (BNE)
- **Getting around**: Fly between regions, then drive
- **Money**: Cards and phone pay everywhere
- **Language**: English
- **How long**: 2–3 weeks for two or three regions

## Australia in a nutshell
Australia is about the size of the mainland United States, but most of its people live on the coast, especially in the southeast. The distances are the first thing to plan around: Sydney to Perth is a five-hour flight, and the Outback in between is vast and mostly empty.

It has six states and two mainland territories, and its climate runs from tropical in the north to cool and temperate in the south, with Tasmania cooler still. That means somewhere is always in season, but no single season suits the whole country. Seasons are the reverse of the northern hemisphere: December is summer.

## Where to go
**New South Wales**: [[Sydney]] has the Opera House, the Harbour Bridge, ferries and beaches like Bondi and Manly. The Blue Mountains around [[Katoomba]] are an easy trip west, the [[Hunter Valley]] is wine country to the north, and [[Jervis Bay]] has some of the whitest sand in the world. Further up the coast is laid-back [[Byron Bay]], and in the mountains, [[Thredbo]] is a ski resort in winter. [[Lord Howe Island]] is a small, protected paradise off the coast.

**Victoria**: [[Melbourne]] is the country's food, coffee, arts and sport capital. Drive the Great Ocean Road past the Twelve Apostles via [[Apollo Bay]], try the beaches and wineries of the [[Mornington Peninsula]], or soak in the spa town of [[Daylesford]].

**Queensland**: [[Brisbane]] is a sunny river city, with the [[Gold Coast]] and [[Noosa]] on either side. Offshore are sand islands [[K'gari]] (formerly Fraser Island) and [[Moreton Island]]. In the tropical north, [[Cairns]] and [[Port Douglas]] are the gateways to the Great Barrier Reef and the ancient [[Daintree]] rainforest. Further south, sail the [[Whitsunday Islands]] or stay on the reef at [[Lady Elliot Island]]. The far north reaches [[Cooktown]] and [[Lakefield National Park]].

**The Red Centre**: [[Uluru]], the great sacred rock of the Anangu people, glows red at sunrise and sunset. Climbing it has been banned since 2019 out of respect for its traditional owners; walk around its base instead. [[Kings Canyon]] is a few hours' drive away.

**The Top End**: [[Kakadu]] National Park has wetlands, crocodiles and rock art tens of thousands of years old.

**Western Australia**: [[Perth]] is sunny and relaxed, [[Margaret River]] has wine and surf, and [[Cape Le Grand National Park]] has kangaroos on white beaches. Up the coast, [[Monkey Mia]] has wild dolphins, [[Ningaloo]] reef lets you swim with whale sharks, and [[Broome]] has Cable Beach sunsets.

**South Australia**: [[Adelaide]] is a festival city near the [[Barossa Valley]] wineries, and [[Kangaroo Island]] is packed with wildlife.

**Tasmania**: [[Hobart]] has the MONA museum and a weekend market, [[Freycinet]] has Wineglass Bay, and [[Cradle Mountain]] has some of the country's best walking.

## Getting around
Fly between regions: Qantas, Virgin Australia and Jetstar connect the cities and many smaller airports. Then rent a car or campervan for the coast roads. Australia drives on the left. Outback distances are huge, so plan fuel and water stops, avoid driving at dusk and at night when kangaroos are on the roads, and check whether your rental allows unsealed roads.

Trains are slow but scenic for the journey itself, such as the Indian Pacific between Sydney and Perth or The Ghan through the centre.

## When to go
Spring (September to November) and autumn (March to May) are best for the south: Sydney, Melbourne, Adelaide and Tasmania. Summer there is hot and busy over the school holidays, from Christmas to late January.

The tropical north is the other way round. The dry season, roughly May to October, is the best time for Cairns, the Daintree, the Top End and Broome. The wet season, from about November to April, brings heat, storms and some flooded roads. From about October or November to May, box jellyfish ("stingers") are in tropical waters, so swim in stinger nets or wear a stinger suit.

The Red Centre is best from about April to October; summer days there are extremely hot. Whale sharks visit Ningaloo from about March to July, and humpback whales migrate along both coasts in winter.

## Safety, money and manners
The sun is very strong: wear sunscreen and a hat even on cloudy days. Swim at patrolled beaches between the red and yellow flags, where lifeguards watch for rips. Australia has strict biosecurity, so declare food, plants and animal products on arrival.

Cards and phone payments are used almost everywhere. Tipping isn't expected, as staff are paid a minimum wage, though rounding up or about 10 percent in a nice restaurant is appreciated.

## Sample routes
- **Two weeks, the classic**: Sydney (4 nights), Cairns or Port Douglas for the reef (4), Uluru (2), Melbourne (4).
- **East coast road trip**: Sydney to Brisbane via Byron Bay, then Noosa and K'gari.
- **Southern loop**: Melbourne, the Great Ocean Road, Adelaide, Kangaroo Island and the Barossa.
- **The west**: Perth, Margaret River, then fly north to Ningaloo.`,
  },

  'country:CA': {
    title: 'Canada travel guide',
    updated: '2026-12',
    dek: 'Turquoise mountain lakes, French-speaking cities, wild Pacific beaches and the northern lights. How to plan around the Rockies, Quebec and the coasts, and why the season matters so much.',
    body: `## At a glance
- **Best time**: Jun–Sep; late Sep–Oct for fall colours
- **Fly into**: Toronto (YYZ), Vancouver (YVR), Montreal (YUL)
- **Getting around**: Fly between regions, then drive
- **Money**: Canadian dollars; cards everywhere
- **Language**: English and French
- **How long**: 10–14 days for one or two regions

## Canada in a nutshell
Canada is the second-largest country in the world, with ten provinces and three northern territories, but most Canadians live within a couple of hundred kilometres of the US border. It's officially bilingual: French is the main language of Quebec, and you'll see both languages on signs and packaging nationwide.

Most trips focus on one region. The big three are British Columbia and the Rocky Mountains in the west, Ontario and Quebec in the east, and the Atlantic provinces on the east coast.

## Where to go
**British Columbia**: [[Vancouver]] sits between the mountains and the sea, with Stanley Park, Granville Island and great Asian food. Take the ferry to [[Victoria]] on Vancouver Island, then cross to [[Tofino]] for surf beaches, rainforest and storm watching. [[Whistler]] is a world-class ski and mountain bike resort, [[Revelstoke]] has huge snowfalls, and [[Kelowna]] is the centre of the Okanagan wine country.

**The Rockies**: [[Banff]] and [[Jasper]] national parks have glaciers, turquoise lakes and wildlife such as elk and bears. The Icefields Parkway between them is one of the world's great drives. Moraine Lake's road is closed to private cars, so plan to take a shuttle or tour. [[Lake O'Hara]] in Yoho National Park limits visitors through a bus reservation system, and [[Waterton Park]] is a quieter corner on the US border.

**Ontario**: [[Toronto]] is Canada's biggest city, multicultural and lively, with the CN Tower. Niagara Falls is about 90 minutes away, and nearby [[Niagara-on-the-Lake]] has wineries and a pretty old town. [[Thunder Bay]] on Lake Superior is the gateway to the wild north shore.

**Quebec**: [[Montreal]] is a French-speaking city of festivals, bagels and Old Montreal's cobbled streets. [[Quebec City]] is the only walled city north of Mexico, with an old town that's a UNESCO World Heritage Site. [[Mont-Tremblant]] has skiing and lakes, and [[Baie-Saint-Paul]] is an arty village in the Charlevoix hills above the St Lawrence.

**The Atlantic coast**: [[Halifax]] in Nova Scotia is a lively harbour city with seafood and maritime history, and Cape Breton's Cabot Trail, starting near [[Baddeck]], is a spectacular coastal loop in autumn.

**The North**: [[Yellowknife]] is one of the best places on earth to see the aurora borealis.

## Getting around
Distances are enormous: Toronto to Vancouver is a four-and-a-half-hour flight. Fly between regions with Air Canada, WestJet or Porter, then rent a car. The VIA Rail train between Quebec City, Montreal, Ottawa and Toronto is a good alternative to driving in the east, and the long-distance Canadian train from Toronto to Vancouver is a multi-day journey in itself.

National parks need a Parks Canada pass, sold online and at park gates. In winter, snow tyres are required on many mountain highways in BC and in Quebec, and rental cars there should come fitted with them.

## When to go
Summer (June to September) is the main season for the Rockies, hiking and the coasts, with long days. Mountain lakes are often still frozen until June. Book rooms in Banff and Jasper well ahead.

Autumn brings spectacular fall colours in Quebec and Ontario from late September to mid-October, and fewer crowds in the west. Winter is long and cold, but great for skiing at Whistler, Banff and Mont-Tremblant, Quebec City's winter carnival and the northern lights. The aurora in Yellowknife is best from late August to September and from December to March.

## Money, tipping and manners
Tipping works as in the US: about 15 to 20 percent in restaurants and bars, and a little for taxis and hotel staff. Sales tax is added at the till, so prices on shelves and menus don't include it. Cards and tap payments are accepted almost everywhere.

In Quebec, start with "bonjour" and many people will switch to English for you. Bears are a real presence in the mountains: carry bear spray on hikes, make noise on the trail and never feed wildlife.

## Sample routes
- **One week in the Rockies**: Calgary, Banff (3 nights), the Icefields Parkway, Jasper (2).
- **Ten days in the west**: Vancouver, Whistler, then the Rockies, or Vancouver, Victoria and Tofino.
- **The east by train**: Toronto, Niagara, Montreal and Quebec City.
- **Fall colours**: Montreal, Mont-Tremblant, Quebec City and Charlevoix in early October.`,
  },

  'country:GR': {
    title: 'Greece travel guide',
    updated: '2026-12',
    dek: 'The Acropolis, thousands of islands, monasteries on rock pillars and long lunches by the sea. How to pick your islands, plan ferries and avoid the busiest weeks.',
    body: `## At a glance
- **Best time**: May–Jun, Sep–Oct
- **Fly into**: Athens (ATH), or islands direct in summer
- **Getting around**: Ferries + domestic flights
- **Money**: Euros; some cash on islands
- **Language**: Greek; English widely spoken
- **How long**: 10 days for Athens and two islands

## Greece in a nutshell
Greece is a mountainous mainland and around 6,000 islands and islets, of which a couple of hundred are lived on. It's the birthplace of democracy, theatre and the Olympic Games, and its ancient sites sit alongside whitewashed villages, beaches and some of the Mediterranean's best food.

Most visitors combine [[Athens]] with a few islands. The islands come in groups: the Cyclades in the Aegean (the classic white and blue), the Dodecanese near Turkey, the green Ionian islands on the west side, and Crete, the biggest island of all, in the south.

## Where to go
**[[Athens]]** has the Acropolis and Parthenon, the excellent Acropolis Museum and the Ancient Agora, plus lively neighbourhoods like Plaka, Monastiraki and Koukaki. Two or three days is enough for most people. Day trips include the Temple of Poseidon at Cape Sounion and ancient Delphi.

**The mainland**: Meteora, in central Greece, has monasteries perched on top of towering rock pillars. The Peloponnese has ancient Olympia, Mycenae and the theatre of Epidaurus, and the elegant port town of Nafplio. In the north, [[Thessaloniki]] is Greece's second city, known for its food, Byzantine churches and nightlife.

**The Cyclades**: [[Santorini]] is the famous one, with villages on the rim of a flooded volcanic crater and sunset crowds in Oia. [[Mykonos]] is about beach clubs and nightlife. [[Naxos]] and [[Paros]] are bigger, greener and more relaxed, with good beaches and mountain villages, and are easy to combine by ferry.

**Crete** is large enough for a week or more: the Venetian harbour of [[Chania]], the Samaria Gorge hike, pink-sand beaches, and the Minoan palace of Knossos near [[Heraklion]].

**The Ionian islands**: [[Corfu]] has a Venetian old town and lush green hills, with Kefalonia and Zakynthos to the south.

## Getting around
Ferries are the heart of island travel. Fast boats and slower, larger ferries leave from Piraeus and Rafina near Athens to the Cyclades, and connect islands within each group. Book ahead in July and August, especially for cars and cabins. Strong summer winds (the meltemi) sometimes cause delays or cancellations, so leave a buffer day before your flight home.

Domestic flights from Athens reach most bigger islands and Thessaloniki, and many islands have direct summer flights from the rest of Europe. On the mainland and larger islands such as Crete and Naxos, renting a car or scooter is the easiest way to reach beaches and villages.

## When to go
May, June, September and early October are best: warm sea, sunshine and fewer crowds. July and August are very hot, sometimes over 40°C in Athens, and the islands are at their busiest and most expensive. Many island hotels, restaurants and ferries scale down or close from November to March, while Athens and Thessaloniki stay lively all year.

Greek Orthodox Easter, usually on a different date from Western Easter, is the biggest celebration of the year, with candlelit processions and feasts.

## Money, tipping and manners
Cards are widely accepted, but carry some cash for small tavernas, kiosks and island taxis. Tipping is appreciated but not expected: round up or leave about 5 to 10 percent for good service.

Dress modestly to enter churches and monasteries, covering shoulders and knees. Meals are long and late, with dinner often after nine. On many islands, drink bottled water rather than tap water. Santorini and Mykonos are busiest in the middle of the day when cruise ships are in, so see the famous spots early or late.

## Sample routes
- **One week**: Athens (2 nights), then Naxos (2) and Santorini (3) by ferry.
- **Ten days**: Athens, Paros, Naxos and Santorini, or Athens and a week in western Crete.
- **Mainland**: Athens, Delphi, Meteora and Thessaloniki, or a Peloponnese loop via Nafplio and Olympia.
- **Two weeks**: Athens, Meteora, then island-hop the Cyclades and finish in Crete.`,
  },
};
