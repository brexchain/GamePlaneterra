export interface GeoExternalLink {
  label: string;
  url: string;
  tag?: string;
}

export interface CityPopulationEntry {
  id: string;
  name: string;
  country: string;
  flag: string;
  continent: string;
  lat: number;
  lon: number;
  popM: number; // Metro population in millions
  favoriteFood: string;
  famousSite: string;
  knownFor: string;
  animals: string;
  funFact: string;
  alwaysShowLabel?: boolean;
  mapTag?: string;
  externalLinks?: ReadonlyArray<GeoExternalLink>;
}

export interface WorldRiverEntry {
  id: string;
  name: string;
  country?: string;
  continent: string;
  flag: string;
  lengthKm: number;
  famousSite: string;
  animals: string;
  funFact: string;
  points: ReadonlyArray<[number, number]>; // [lon, lat]
  webcamUrl?: string;
  webcamLabel?: string;
  wikipediaUrl?: string;
  photoGalleryUrl?: string;
  externalLinks?: ReadonlyArray<GeoExternalLink>;
}

export interface PeakGeoInfo {
  famousSite: string;
  animals: string;
  funFact: string;
  country: string;
  flag: string;
  webcamType?: 'liveSnapshot' | 'portal' | 'none';
  webcamUrl?: string;
  webcamLabel?: string;
  webcamPreviewUrl?: string;
  secondaryWebcamUrl?: string;
  secondaryWebcamLabel?: string;
  liveNote?: string;
  wikipediaUrl?: string;
  photoGalleryUrl?: string;
  externalLinks?: ReadonlyArray<GeoExternalLink>;
}

export interface GeoInfoCardData {
  id: string;
  kind: 'city' | 'river' | 'peak' | 'wildlife';
  title: string;
  subtitle: string;
  country?: string;
  flag: string;
  metricLabel: string;
  metricValue: string;
  lat: number;
  lon: number;
  favoriteFood?: string;
  famousSite: string;
  knownFor?: string;
  animals: string;
  funFact: string;
  webcamType?: 'liveSnapshot' | 'portal' | 'none';
  webcamUrl?: string;
  webcamLabel?: string;
  webcamPreviewUrl?: string;
  secondaryWebcamUrl?: string;
  secondaryWebcamLabel?: string;
  liveNote?: string;
  wikipediaUrl?: string;
  photoGalleryUrl?: string;
  externalLinks?: ReadonlyArray<GeoExternalLink>;
}

export const WORLD_CITY_POPULATIONS: ReadonlyArray<CityPopulationEntry> = [
  // Asia
  {
    id: 'tokyo', name: 'Tokyo', country: 'Japan', flag: '🇯🇵', continent: 'Asia', lat: 35.69, lon: 139.69, popM: 37.4,
    favoriteFood: 'Ramen, Takoyaki & Sushi',
    famousSite: 'Shibuya Crossing & Senso-ji Temple',
    knownFor: 'Biggest megacity on Earth, bullet trains & neon robots',
    animals: 'Snow monkeys (in nearby Nagano) & koi carp',
    funFact: 'Tokyo has the busiest train station in the world, serving over 3 million riders every day!',
  },
  {
    id: 'delhi', name: 'Delhi', country: 'India', flag: '🇮🇳', continent: 'Asia', lat: 28.61, lon: 77.21, popM: 32.9,
    favoriteFood: 'Chaat, Samosas & Butter Chicken',
    famousSite: 'Red Fort & Qutub Minar',
    knownFor: 'Vibrant spice markets, colorful festivals & ancient forts',
    animals: 'Peacocks, monkeys & Asian elephants nearby',
    funFact: 'India’s famous Taj Mahal stands just a short trip south of Delhi in Agra.',
  },
  {
    id: 'shanghai', name: 'Shanghai', country: 'China', flag: '🇨🇳', continent: 'Asia', lat: 31.23, lon: 121.47, popM: 29.2,
    favoriteFood: 'Xiaolongbao (soup dumplings)',
    famousSite: 'The Bund & Oriental Pearl Tower',
    knownFor: 'Futuristic skyscraper skyline & glowing riverfront',
    animals: 'Alligators & migratory waterbirds along the Yangtze delta',
    funFact: 'The Shanghai Maglev train floats on magnets and zooms at 431 km/h!',
  },
  {
    id: 'dhaka', name: 'Dhaka', country: 'Bangladesh', flag: '🇧🇩', continent: 'Asia', lat: 23.81, lon: 90.41, popM: 23.2,
    favoriteFood: 'Fuchka & Biryani',
    famousSite: 'Lalbagh Fort & Ahsan Manzil Pink Palace',
    knownFor: 'City of Mosques & hundreds of thousands of painted cycle rickshaws',
    animals: 'Royal Bengal tigers live in the nearby Sundarbans mangrove forest',
    funFact: 'Dhaka sits on the giant fertile delta where major Himalayan rivers meet the sea.',
  },
  {
    id: 'beijing', name: 'Beijing', country: 'China', flag: '🇨🇳', continent: 'Asia', lat: 39.9, lon: 116.4, popM: 21.8,
    favoriteFood: 'Peking Duck & Jianbing crepes',
    famousSite: 'Great Wall of China & Forbidden City',
    knownFor: 'Imperial palaces, ancient walls & historic courtyard alleys',
    animals: 'Giant pandas (famous symbol of China)',
    funFact: 'The Forbidden City has nearly 9,000 rooms where emperors lived for 500 years.',
  },
  {
    id: 'mumbai', name: 'Mumbai', country: 'India', flag: '🇮🇳', continent: 'Asia', lat: 19.08, lon: 72.88, popM: 21.3,
    favoriteFood: 'Vada Pav & Pav Bhaji',
    famousSite: 'Gateway of India',
    knownFor: 'Bollywood movies, oceanfront promenade & bustling bazaars',
    animals: 'Leopards roam inside Sanjay Gandhi National Park right by the city!',
    funFact: 'Mumbai was originally built across seven separate islands joined together by land.',
  },
  {
    id: 'osaka', name: 'Osaka', country: 'Japan', flag: '🇯🇵', continent: 'Asia', lat: 34.69, lon: 135.5, popM: 19.1,
    favoriteFood: 'Okonomiyaki & Takoyaki octopus balls',
    famousSite: 'Osaka Castle & Dotonbori Canal',
    knownFor: 'Called "Japan’s Kitchen" for its joyful street food culture',
    animals: 'Friendly bowing sika deer live in nearby Nara Park',
    funFact: 'Osaka’s bright Dotonbori street has a giant moving mechanical crab sign!',
  },
  {
    id: 'karachi', name: 'Karachi', country: 'Pakistan', flag: '🇵🇰', continent: 'Asia', lat: 24.86, lon: 67.01, popM: 17.2,
    favoriteFood: 'Sindhi Biryani & Bun Kebab',
    famousSite: 'Mazar-e-Quaid & Clifton Beach',
    knownFor: 'Pakistan’s largest port city on the Arabian Sea',
    animals: 'Green sea turtles nest on Karachi’s sandy beaches every night in autumn',
    funFact: 'Karachi is nicknamed the "City of Lights" for its bustling coastal nights.',
  },
  {
    id: 'manila', name: 'Manila', country: 'Philippines', flag: '🇵🇭', continent: 'Asia', lat: 14.6, lon: 120.98, popM: 14.7,
    favoriteFood: 'Halo-Halo & Chicken Adobo',
    famousSite: 'Intramuros Old Walled City & Rizal Park',
    knownFor: 'Colorful painted Jeepney buses & famous golden bay sunsets',
    animals: 'Tarsiers (tiny big-eyed primates) live on southern Philippine islands',
    funFact: 'The Philippines is made up of more than 7,600 sunny tropical islands!',
  },
  {
    id: 'jakarta', name: 'Jakarta', country: 'Indonesia', flag: '🇮🇩', continent: 'Asia', lat: -6.21, lon: 106.85, popM: 11.2,
    favoriteFood: 'Nasi Goreng & Chicken Satay',
    famousSite: 'National Monument (Monas)',
    knownFor: 'Gateway to Indonesia’s volcanoes & thousands of spice islands',
    animals: 'Komodo dragons live on Indonesian islands farther east',
    funFact: 'Indonesia has over 130 active volcanoes—more than almost any country on Earth.',
  },
  {
    id: 'bangkok', name: 'Bangkok', country: 'Thailand', flag: '🇹🇭', continent: 'Asia', lat: 13.76, lon: 100.5, popM: 11.1,
    favoriteFood: 'Pad Thai & Mango Sticky Rice',
    famousSite: 'Grand Palace & Floating Markets',
    knownFor: 'Golden temples, river boats & zippy tuk-tuk taxis',
    animals: 'Asian elephants (Thailand’s national animal)',
    funFact: 'Bangkok’s full ceremonial name in Thai is the longest city name in the world!',
  },
  {
    id: 'seoul', name: 'Seoul', country: 'South Korea', flag: '🇰🇷', continent: 'Asia', lat: 37.57, lon: 126.98, popM: 9.9,
    favoriteFood: 'Tteokbokki, Bibimbap & Corn Dogs',
    famousSite: 'Gyeongbokgung Palace & N Seoul Tower',
    knownFor: 'K-Pop music, high-tech gadgets & ancient royal palaces',
    animals: 'Red-crowned cranes & Korean water deer',
    funFact: 'In Seoul you can see 600-year-old palace gates right next to gleaming glass skyscrapers.',
  },
  {
    id: 'hong-kong', name: 'Hong Kong', country: 'China', flag: '🇭🇰', continent: 'Asia', lat: 22.32, lon: 114.17, popM: 7.5,
    favoriteFood: 'Dim Sum & Egg Waffles',
    famousSite: 'Victoria Peak & Star Ferry',
    knownFor: 'Dramatic mountain harbor crammed with towering skyscrapers',
    animals: 'Chinese white (pink!) dolphins swim in western harbor waters',
    funFact: 'Hong Kong has more skyscrapers than any other city in the entire world.',
  },
  {
    id: 'riyadh', name: 'Riyadh', country: 'Saudi Arabia', flag: '🇸🇦', continent: 'Asia', lat: 24.71, lon: 46.67, popM: 7.7,
    favoriteFood: 'Kabsa & Shawarma',
    famousSite: 'Kingdom Centre Tower & Edge of the World Cliffs',
    knownFor: 'Oasis capital rising out of the vast Arabian desert',
    animals: 'Arabian oryx & dromedary camels',
    funFact: 'Its name comes from the Arabic word for "gardens" because it began around green desert oases.',
  },
  {
    id: 'singapore', name: 'Singapore', country: 'Singapore', flag: '🇸🇬', continent: 'Asia', lat: 1.35, lon: 103.82, popM: 5.9,
    favoriteFood: 'Hainanese Chicken Rice & Satay',
    famousSite: 'Gardens by the Bay Supertrees & Merlion',
    knownFor: 'Futuristic garden city-island near the equator',
    animals: 'Smooth-coated otter families swim right through city parks!',
    funFact: 'Singapore’s giant Supertrees collect rainwater and glow with solar power at night.',
  },
  {
    id: 'dubai', name: 'Dubai', country: 'UAE', flag: '🇦🇪', continent: 'Asia', lat: 25.2, lon: 55.27, popM: 3.6,
    favoriteFood: 'Shawarma & Luqaimat honey dumplings',
    famousSite: 'Burj Khalifa & Palm Jumeirah',
    knownFor: 'World’s tallest skyscraper (828 m) & desert dune adventures',
    animals: 'Arabian camels & desert falcons',
    funFact: 'Dubai even has an indoor ski slope inside a giant shopping mall while it’s hot outside!',
  },
  {
    id: 'kathmandu', name: 'Kathmandu', country: 'Nepal', flag: '🇳🇵', continent: 'Asia', lat: 27.72, lon: 85.32, popM: 1.5,
    favoriteFood: 'Momo dumplings',
    famousSite: 'Boudhanath Stupa & Swayambhunath Temple',
    knownFor: 'Gateway valley for climbers heading to Mount Everest',
    animals: 'Red pandas & playful macaque monkeys at the Monkey Temple',
    funFact: 'Nepal is the only country whose flag is shaped like two stacked mountain triangles!',
  },
  {
    id: 'ulaanbaatar', name: 'Ulaanbaatar', country: 'Mongolia', flag: '🇲🇳', continent: 'Asia', lat: 47.92, lon: 106.91, popM: 1.6,
    favoriteFood: 'Buuz steamed dumplings',
    famousSite: 'Gandan Monastery & Chinggis Khan Square',
    knownFor: 'Coldest national capital on Earth & vast grassy steppes',
    animals: 'Wild Przewalski’s horses & Bactrian two-humped camels',
    funFact: 'Outside the city, many Mongolian families live in warm round tents called gers (yurts).',
  },
  {
    id: 'almaty', name: 'Almaty', country: 'Kazakhstan', flag: '🇰🇿', continent: 'Asia', lat: 43.24, lon: 76.89, popM: 2.2,
    favoriteFood: 'Samsa pastries & Lagman noodles',
    famousSite: 'Medeu High-Mountain Skating Rink & Big Almaty Lake',
    knownFor: 'Birthplace of wild apples beneath snowy Tian Shan peaks',
    animals: 'Rare snow leopards prowl the high mountain ridges',
    funFact: '"Almaty" means "full of apples"—wild apple trees originated in these very hills!',
  },

  // Europe
  {
    id: 'istanbul', name: 'Istanbul', country: 'Türkiye', flag: '🇹🇷', continent: 'Europe', lat: 41.01, lon: 28.98, popM: 15.8,
    favoriteFood: 'Döner Kebab, Simit & Baklava',
    famousSite: 'Hagia Sophia, Blue Mosque & Grand Bazaar',
    knownFor: 'Magical city straddling BOTH Europe and Asia across the Bosphorus',
    animals: 'Thousands of friendly street cats cared for by the whole city!',
    funFact: 'You can eat breakfast in Europe, ride a ferry for 20 minutes, and eat kebab lunch in Asia!',
  },
  {
    id: 'moscow', name: 'Moscow', country: 'Russia', flag: '🇷🇺', continent: 'Europe', lat: 55.75, lon: 37.62, popM: 12.6,
    favoriteFood: 'Pirozhki pastries & Blini pancakes',
    famousSite: 'St. Basil’s Cathedral & Red Square',
    knownFor: 'Swirly rainbow onion domes & palace-like subway stations',
    animals: 'Brown bears & Siberian tigers live in Russia’s vast wild forests',
    funFact: 'Moscow’s subway stations have crystal chandeliers and marble statues like art museums.',
  },
  {
    id: 'paris', name: 'Paris', country: 'France', flag: '🇫🇷', continent: 'Europe', lat: 48.86, lon: 2.35, popM: 11.2,
    favoriteFood: 'Croissants, Crêpes & Baguettes',
    famousSite: 'Eiffel Tower, Louvre Museum & Notre-Dame',
    knownFor: 'City of Light, art masterpieces & iconic iron tower',
    animals: 'Swans & ducks along the Seine River gardens',
    funFact: 'The Eiffel Tower actually grows about 15 cm taller in summer when the warm metal expands!',
  },
  {
    id: 'london', name: 'London', country: 'UK', flag: '🇬🇧', continent: 'Europe', lat: 51.5, lon: -0.12, popM: 9.7,
    favoriteFood: 'Fish & Chips & Meat Pies',
    famousSite: 'Big Ben, Tower Bridge & Buckingham Palace',
    knownFor: 'Bright red double-decker buses, black cabs & royal guards',
    animals: 'Playful red squirrels & urban foxes in royal parks',
    funFact: 'The giant bell nicknamed Big Ben weighs as much as two full-grown elephants!',
  },
  {
    id: 'madrid', name: 'Madrid', country: 'Spain', flag: '🇪🇸', continent: 'Europe', lat: 40.42, lon: -3.7, popM: 6.7,
    favoriteFood: 'Churros con Chocolate & Bocadillo de Calamares',
    famousSite: 'Royal Palace & Retiro Park',
    knownFor: 'Sunny plazas, world-famous football & late-night dinners',
    animals: 'Iberian lynx (one of the rarest wild cats) lives in Spain',
    funFact: 'Madrid’s city statue shows a bear standing on its hind legs eating berries from a strawberry tree.',
  },
  {
    id: 'rome', name: 'Rome', country: 'Italy', flag: '🇮🇹', continent: 'Europe', lat: 41.9, lon: 12.5, popM: 4.3,
    favoriteFood: 'Pizza al Taglio, Gelato & Pasta',
    famousSite: 'The Colosseum & Trevi Fountain',
    knownFor: 'The Eternal City—2,000-year-old arenas, aqueducts & pizza',
    animals: 'Bright green parakeets flutter through Rome’s pine trees',
    funFact: 'People toss around 1 million euros in coins into the Trevi Fountain every year (donated to charity)!',
  },
  {
    id: 'berlin', name: 'Berlin', country: 'Germany', flag: '🇩🇪', continent: 'Europe', lat: 52.52, lon: 13.4, popM: 3.8,
    favoriteFood: 'Currywurst, Döner Kebab & Pretzels',
    famousSite: 'Brandenburg Gate & Berlin Wall East Side Gallery',
    knownFor: 'Creative street art, parks & history uniting East and West',
    animals: 'Wild boars & beavers roam Berlin’s surrounding forests & lakes',
    funFact: 'Berlin actually has MORE bridges than Venice—around 960 bridges crossing rivers and canals!',
  },
  {
    id: 'athens', name: 'Athens', country: 'Greece', flag: '🇬🇷', continent: 'Europe', lat: 37.98, lon: 23.73, popM: 3.2,
    favoriteFood: 'Gyros, Souvlaki & Loukoumades',
    famousSite: 'The Acropolis & Parthenon Temple',
    knownFor: 'Birthplace of the Olympic Games, democracy & ancient myths',
    animals: 'Loggerhead sea turtles swim in sunny Greek island seas',
    funFact: 'Athens has been lived in continuously for over 3,400 years!',
  },
  {
    id: 'lisbon', name: 'Lisbon', country: 'Portugal', flag: '🇵🇹', continent: 'Europe', lat: 38.72, lon: -9.14, popM: 2.9,
    favoriteFood: 'Pastéis de Nata custard tarts',
    famousSite: 'Belém Tower & Yellow Tram 28',
    knownFor: 'Hilly tiled streets, sunny ocean breezes & historic explorers',
    animals: 'Dolphins play right off the coast outside Lisbon',
    funFact: 'Lisbon is built across seven steep hills just like Rome!',
  },
  {
    id: 'warsaw', name: 'Warsaw', country: 'Poland', flag: '🇵🇱', continent: 'Europe', lat: 52.23, lon: 21.01, popM: 1.8,
    favoriteFood: 'Pierogi dumplings & Zapiekanka',
    famousSite: 'Royal Castle & Colorful Old Town Square',
    knownFor: 'City rebuilt brick-by-brick after history & Chopin’s music',
    animals: 'European bison live in Poland’s ancient eastern forests',
    funFact: 'Warsaw’s symbol is a brave mermaid holding a sword and shield.',
  },
  {
    id: 'vienna', name: 'Vienna', country: 'Austria', flag: '🇦🇹', continent: 'Europe', lat: 48.21, lon: 16.37, popM: 2.0,
    favoriteFood: 'Wiener Schnitzel, Käsekrainer & Sachertorte',
    famousSite: 'Schönbrunn Palace & St. Stephen’s Cathedral',
    knownFor: 'Capital of classical music (Mozart & Beethoven) & cozy cafés',
    animals: 'White Lipizzaner dancing stallions at the Spanish Riding School',
    funFact: 'Vienna’s Prater park has a giant historic Ferris wheel spinning since 1897!',
    externalLinks: [
      { label: 'Vienna Arsenal · 360° Panomax', url: 'https://wien.panomax.com/arsenal', tag: '360° Live' },
      { label: 'Vienna Skyline · 360° Panomax', url: 'https://kronen-zeitung.panomax.com/wien', tag: '360° Live' },
      { label: 'Hainburg Danube · 360° Panomax', url: 'https://www.panomax.com/hainburg', tag: 'Danube 360°' },
      { label: 'Dachstein Alps · 360° Panomax', url: 'https://dachstein.panomax.com/', tag: 'Alps 360°' },
      { label: 'Vienna · Wiki', url: 'https://en.wikipedia.org/wiki/Vienna', tag: 'Info' },
    ],
  },
  {
    id: 'stockholm', name: 'Stockholm', country: 'Sweden', flag: '🇸🇪', continent: 'Europe', lat: 59.33, lon: 18.07, popM: 1.7,
    favoriteFood: 'Swedish Meatballs & Cinnamon Buns (Kanelbullar)',
    famousSite: 'Gamla Stan Old Town & Vasa Ship Museum',
    knownFor: 'Bright colorful waterfront buildings across 14 islands',
    animals: 'Moose ("forest kings") roam Sweden’s pine woods',
    funFact: 'The Vasa museum holds an almost intact 17th-century wooden warship rescued from the harbor!',
  },
  {
    id: 'oslo', name: 'Oslo', country: 'Norway', flag: '🇳🇴', continent: 'Europe', lat: 59.91, lon: 10.75, popM: 1.1,
    favoriteFood: 'Norwegian Waffles with brown cheese & Pølse',
    famousSite: 'Oslo Opera House & Viking Ship Museum',
    knownFor: 'Snowy fjords, eco-friendly electric cars & Northern Lights north of here',
    animals: 'Reindeer, Arctic foxes & puffins along Norway’s coast',
    funFact: 'You can literally walk right up onto the sloping white marble roof of Oslo’s Opera House!',
  },
  {
    id: 'reykjavik', name: 'Reykjavik', country: 'Iceland', flag: '🇮🇸', continent: 'Europe', lat: 64.15, lon: -21.94, popM: 0.24,
    favoriteFood: 'Icelandic Hot Dogs (Pylsur) & Skyr yogurt',
    famousSite: 'Hallgrímskirkja Church & Blue Lagoon nearby',
    knownFor: 'Land of fire and ice—volcanoes, geysers & glowing auroras',
    animals: 'Atlantic puffins & Icelandic fluffy horses',
    funFact: 'Nearly all homes in Reykjavik are heated naturally with hot underground volcano water!',
  },

  // Africa
  {
    id: 'cairo', name: 'Cairo', country: 'Egypt', flag: '🇪🇬', continent: 'Africa', lat: 30.04, lon: 31.24, popM: 22.2,
    favoriteFood: 'Koshari, Falafel (Ta’ameya) & Shawarma',
    famousSite: 'Great Pyramids of Giza & The Sphinx',
    knownFor: 'Gateway to ancient pharaohs, mummies & the mighty Nile River',
    animals: 'Camels, desert foxes (fennec) & Nile crocodiles farther south',
    funFact: 'The Great Pyramid is the only surviving Wonder of the Ancient World!',
  },
  {
    id: 'lagos', name: 'Lagos', country: 'Nigeria', flag: '🇳🇬', continent: 'Africa', lat: 6.52, lon: 3.38, popM: 15.9,
    favoriteFood: 'Suya grilled skewers & Jollof Rice',
    famousSite: 'Lekki Canopy Walkway & National Museum',
    knownFor: 'Africa’s largest megacity bursting with Afrobeats music & energy',
    animals: 'Colorful West African monkeys & sea turtles on coastal reserves',
    funFact: 'The Lekki Conservation Centre has one of the longest treetop canopy walkways in Africa!',
  },
  {
    id: 'kinshasa', name: 'Kinshasa', country: 'DR Congo', flag: '🇨🇩', continent: 'Africa', lat: -4.32, lon: 15.31, popM: 16.3,
    favoriteFood: 'Grilled Tilapia & Fufu',
    famousSite: 'Congo River Rapids & Lola ya Bonobo Sanctuary',
    knownFor: 'Music capital sitting across the giant Congo River from Brazzaville',
    animals: 'Bonobos & striped okapi ("forest giraffes") live only in DR Congo!',
    funFact: 'Kinshasa and Brazzaville are the two closest national capitals in the world—just across one river!',
  },
  {
    id: 'johannesburg', name: 'Johannesburg', country: 'South Africa', flag: '🇿🇦', continent: 'Africa', lat: -26.2, lon: 28.05, popM: 6.2,
    favoriteFood: 'Bunny Chow & Boerewors roll',
    famousSite: 'Apartheid Museum & Cradle of Humankind',
    knownFor: 'Called the "City of Gold" with millions of shady city trees',
    animals: 'Lions, rhinos & giraffes live in safari parks nearby',
    funFact: 'Johannesburg is one of the largest "urban forests" on Earth, packed with purple jacaranda trees.',
  },
  {
    id: 'nairobi', name: 'Nairobi', country: 'Kenya', flag: '🇰🇪', continent: 'Africa', lat: -1.29, lon: 36.82, popM: 5.3,
    favoriteFood: 'Nyama Choma grilled meat & Chapati',
    famousSite: 'Nairobi National Park & Giraffe Centre',
    knownFor: 'Only capital city with wild safari animals right outside skyscrapers!',
    animals: 'Lions, giraffes, zebras & rhinos roam right next to the skyline',
    funFact: 'You can literally snap a photo of a wild giraffe with city office towers behind it!',
  },
  {
    id: 'addis-ababa', name: 'Addis Ababa', country: 'Ethiopia', flag: '🇪🇹', continent: 'Africa', lat: 9.03, lon: 38.74, popM: 5.5,
    favoriteFood: 'Injera flatbread with spicy stews',
    famousSite: 'National Museum (home of "Lucy") & Entoto Hills',
    knownFor: 'High mountain capital & birthplace of coffee',
    animals: 'Gelada baboons with shaggy golden manes live in Ethiopia’s highlands',
    funFact: 'Ethiopia uses its own 13-month calendar—so it’s a different year number than most countries!',
  },
  {
    id: 'cape-town', name: 'Cape Town', country: 'South Africa', flag: '🇿🇦', continent: 'Africa', lat: -33.92, lon: 18.42, popM: 4.9,
    favoriteFood: 'Gatsby sandwich & Biltong',
    famousSite: 'Table Mountain & Cape of Good Hope',
    knownFor: 'Flat-topped mountain overlooking two sparkling oceans',
    animals: 'Wild African penguins waddle right on Boulders Beach!',
    funFact: 'Clouds spill over flat Table Mountain like a giant white tablecloth.',
  },
  {
    id: 'casablanca', name: 'Casablanca', country: 'Morocco', flag: '🇲🇦', continent: 'Africa', lat: 33.57, lon: -7.59, popM: 3.9,
    favoriteFood: 'Msemen flatbread, Tagine & Mint Tea',
    famousSite: 'Hassan II Mosque right over the Atlantic waves',
    knownFor: 'Atlantic port city with dramatic carved mosaics',
    animals: 'Tree-climbing goats balance in Morocco’s argan trees farther south!',
    funFact: 'The Hassan II Mosque has one of the tallest minarets on Earth at 210 meters.',
  },
  {
    id: 'algiers', name: 'Algiers', country: 'Algeria', flag: '🇩🇿', continent: 'Africa', lat: 36.75, lon: 3.06, popM: 2.9,
    favoriteFood: 'Couscous & Bourek pastry rolls',
    famousSite: 'Casbah Old Quarter & Notre-Dame d’Afrique',
    knownFor: 'Nicknamed "Algiers the White" for its bright seaside hillside',
    animals: 'Fennec foxes (tiny desert foxes with huge ears) live in Algeria’s Sahara',
    funFact: 'Algeria is the largest country in all of Africa by land area!',
  },
  {
    id: 'antananarivo', name: 'Antananarivo', country: 'Madagascar', flag: '🇲🇬', continent: 'Africa', lat: -18.88, lon: 47.52, popM: 3.9,
    favoriteFood: 'Mofo gasy rice cakes & grilled zebu',
    famousSite: 'Queen’s Palace (Rova) on the hilltop',
    knownFor: 'Capital of Madagascar, an island full of rare wildlife',
    animals: 'Ring-tailed lemurs & chameleons found nowhere else on Earth!',
    funFact: 'About 80% of the plants and animals on Madagascar live ONLY on that island!',
  },

  // North America
  {
    id: 'mexico-city', name: 'Mexico City', country: 'Mexico', flag: '🇲🇽', continent: 'North America', lat: 19.43, lon: -99.13, popM: 22.3,
    favoriteFood: 'Tacos al Pastor, Quesadillas & Churros',
    famousSite: 'Zócalo Plaza & Teotihuacán Pyramids nearby',
    knownFor: 'Vibrant murals, ancient Aztec heritage & street tacos',
    animals: 'Axolotls (smiling aquatic salamanders) live only in Mexico City’s lakes!',
    funFact: 'Mexico City was originally built on top of a giant lake—and still slowly sinks a few centimeters each year.',
  },
  {
    id: 'new-york', name: 'New York', country: 'USA', flag: '🇺🇸', continent: 'North America', lat: 40.71, lon: -74.01, popM: 18.9,
    favoriteFood: 'Thin-crust Pizza Slice, Bagels & Hot Dogs',
    famousSite: 'Statue of Liberty, Central Park & Empire State Building',
    knownFor: 'The Big Apple—bright Broadway lights & yellow taxis',
    animals: 'Red-tailed hawks nest high on skyscrapers overlooking Central Park',
    funFact: 'More than 800 languages are spoken across New York City’s neighborhoods!',
  },
  {
    id: 'los-angeles', name: 'Los Angeles', country: 'USA', flag: '🇺🇸', continent: 'North America', lat: 34.05, lon: -118.24, popM: 12.5,
    favoriteFood: 'Street Tacos, Smash Burgers & In-N-Out',
    famousSite: 'Hollywood Sign & Santa Monica Pier',
    knownFor: 'Movies, sunny palm-lined beaches & skateparks',
    animals: 'Mountain lions & gray whales migrating offshore',
    funFact: 'The La Brea Tar Pits right inside the city preserved real woolly mammoths and saber-toothed cats!',
  },
  {
    id: 'chicago', name: 'Chicago', country: 'USA', flag: '🇺🇸', continent: 'North America', lat: 41.88, lon: -87.63, popM: 8.9,
    favoriteFood: 'Deep-Dish Pizza & Chicago Hot Dog',
    famousSite: 'Cloud Gate ("The Bean") & Navy Pier',
    knownFor: 'Birthplace of modern skyscrapers & blues music on Lake Michigan',
    animals: 'Great Lakes sturgeon & snowy owls in winter',
    funFact: 'Every St. Patrick’s Day, Chicago dyes its downtown river bright emerald green!',
  },
  {
    id: 'toronto', name: 'Toronto', country: 'Canada', flag: '🇨🇦', continent: 'North America', lat: 43.65, lon: -79.38, popM: 6.4,
    favoriteFood: 'Poutine (fries, gravy & cheese curds)',
    famousSite: 'CN Tower & Niagara Falls nearby',
    knownFor: 'Multicultural skyline overlooking Lake Ontario',
    animals: 'Beavers, raccoons & Canada geese',
    funFact: 'The CN Tower has a glass floor 342 meters up that you can stand on and look straight down!',
  },
  {
    id: 'miami', name: 'Miami', country: 'USA', flag: '🇺🇸', continent: 'North America', lat: 25.76, lon: -80.19, popM: 6.2,
    favoriteFood: 'Cuban Sandwich & Empanadas',
    famousSite: 'South Beach & Everglades National Park nearby',
    knownFor: 'Turquoise water, pastel Art Deco buildings & tropical vibes',
    animals: 'American alligators & gentle manatees in the Everglades!',
    funFact: 'The Everglades is the only place on Earth where wild alligators AND crocodiles live side by side.',
  },
  {
    id: 'houston', name: 'Houston', country: 'USA', flag: '🇺🇸', continent: 'North America', lat: 29.76, lon: -95.37, popM: 6.7,
    favoriteFood: 'Texas BBQ Brisket & Breakfast Tacos',
    famousSite: 'Space Center Houston (NASA Mission Control)',
    knownFor: 'Space City—"Houston, we have a problem!"',
    animals: 'Mexican free-tailed bats fly out in huge clouds at sunset',
    funFact: 'Almost every Moon astronaut trained right here in Houston!',
  },
  {
    id: 'san-francisco', name: 'San Francisco', country: 'USA', flag: '🇺🇸', continent: 'North America', lat: 37.77, lon: -122.42, popM: 4.6,
    favoriteFood: 'Mission Burritos & Clam Chowder in sourdough bowl',
    famousSite: 'Golden Gate Bridge & Cable Cars',
    knownFor: 'Steep hills, famous red-orange bridge & rolling summer fog',
    animals: 'Barking sea lions lounge on Pier 39 docks!',
    funFact: 'San Francisco’s cable cars are the last manually operated cable streetcar system in the world.',
  },
  {
    id: 'seattle', name: 'Seattle', country: 'USA', flag: '🇺🇸', continent: 'North America', lat: 47.61, lon: -122.33, popM: 4.0,
    favoriteFood: 'Teriyaki & Pike Place Salmon',
    famousSite: 'Space Needle & Mount Rainier views',
    knownFor: 'Emerald City—coffee, evergreen forests & airplane factories',
    animals: 'Orcas (killer whales) swim in Puget Sound waters!',
    funFact: 'At Pike Place Market, fishmongers cheerfully toss giant fresh salmon through the air!',
  },
  {
    id: 'vancouver', name: 'Vancouver', country: 'Canada', flag: '🇨🇦', continent: 'North America', lat: 49.28, lon: -123.12, popM: 2.7,
    favoriteFood: 'Japadog & Nanaimo bars',
    famousSite: 'Stanley Park Seawall & Capilano Suspension Bridge',
    knownFor: 'Snowy mountains plunging straight down into the Pacific Ocean',
    animals: 'Bald eagles, black bears & humpback whales nearby',
    funFact: 'Stanley Park is a giant rainforest park that’s even larger than New York’s Central Park!',
  },
  {
    id: 'havana', name: 'Havana', country: 'Cuba', flag: '🇨🇺', continent: 'North America', lat: 23.11, lon: -82.37, popM: 2.1,
    favoriteFood: 'Cuban Roast Pork & Plantain Chips',
    famousSite: 'El Malecón & Old Havana Plazas',
    knownFor: 'Colorful 1950s classic cars & joyful salsa music',
    animals: 'Bee hummingbirds (the smallest bird in the whole world!) live in Cuba',
    funFact: 'Cuba’s bee hummingbird is barely bigger than a large bumblebee!',
  },
  {
    id: 'anchorage', name: 'Anchorage', country: 'USA', flag: '🇺🇸', continent: 'North America', lat: 61.22, lon: -149.9, popM: 0.4,
    favoriteFood: 'King Crab, Salmon & Reindeer Sausage',
    famousSite: 'Chugach Mountains & Northern Lights skies',
    knownFor: 'Wild frontier gateway to Alaska’s glaciers & bears',
    animals: 'Wild moose literally walk through Anchorage backyards!',
    funFact: 'In mid-summer, Anchorage gets nearly 22 hours of daylight—midnight baseball games!',
  },

  // South America
  {
    id: 'sao-paulo', name: 'São Paulo', country: 'Brazil', flag: '🇧🇷', continent: 'South America', lat: -23.55, lon: -46.63, popM: 22.6,
    favoriteFood: 'Coxinha fried snacks & Pão de Queijo cheese bread',
    famousSite: 'Paulista Avenue & Ibirapuera Park',
    knownFor: 'Biggest city in South America—skyscraper jungle & soccer passion',
    animals: 'Capybaras lounge peacefully right along city riverbanks!',
    funFact: 'São Paulo has more helicopters flying over it every day than almost any city on Earth.',
  },
  {
    id: 'buenos-aires', name: 'Buenos Aires', country: 'Argentina', flag: '🇦🇷', continent: 'South America', lat: -34.6, lon: -58.38, popM: 15.5,
    favoriteFood: 'Empanadas, Choripán & Dulce de Leche',
    famousSite: 'La Boca colorful houses & The Obelisk',
    knownFor: 'Tango dancing, European-style plazas & world-class football',
    animals: 'Magellanic penguins live along Argentina’s southern coast',
    funFact: 'The widest avenue in the world (9 de Julio) runs right through downtown Buenos Aires!',
  },
  {
    id: 'rio', name: 'Rio de Janeiro', country: 'Brazil', flag: '🇧🇷', continent: 'South America', lat: -22.91, lon: -43.17, popM: 13.7,
    favoriteFood: 'Açaí Bowls, Pão de Queijo & Pastel',
    famousSite: 'Christ the Redeemer & Sugarloaf Mountain',
    knownFor: 'Golden Copacabana beach, Carnival parades & lush mountain peaks',
    animals: 'Toucans & tiny marmoset monkeys live right inside Tijuca city rainforest',
    funFact: 'Rio hosts one of the biggest rainforests inside a major city anywhere on Earth!',
  },
  {
    id: 'bogota', name: 'Bogotá', country: 'Colombia', flag: '🇨🇴', continent: 'South America', lat: 4.71, lon: -74.07, popM: 11.5,
    favoriteFood: 'Arepas & Hot Chocolate with cheese',
    famousSite: 'Monserrate Hill & Gold Museum',
    knownFor: 'High Andean capital rich with emeralds & street art',
    animals: 'Spectacled bears & vibrant hummingbirds in cloud forests',
    funFact: 'Colombia has more species of wild birds than any other country in the world!',
  },
  {
    id: 'lima', name: 'Lima', country: 'Peru', flag: '🇵🇪', continent: 'South America', lat: -12.05, lon: -77.04, popM: 11.2,
    favoriteFood: 'Ceviche & Anticuchos skewers',
    famousSite: 'Miraflores Cliffs & Historic Plaza Mayor',
    knownFor: 'Food capital of South America overlooking dramatic Pacific cliffs',
    animals: 'Humboldt penguins & llamas/alpacas up in Peru’s Andes',
    funFact: 'Even though Lima sits right beside the ocean, it almost never rains there—it’s actually a desert!',
  },
  {
    id: 'santiago', name: 'Santiago', country: 'Chile', flag: '🇨🇱', continent: 'South America', lat: -33.45, lon: -70.65, popM: 6.9,
    favoriteFood: 'Completo hot dogs & Empanadas de Pino',
    famousSite: 'San Cristóbal Hill & Sky Costanera',
    knownFor: 'City framed by towering snow-capped Andes mountain peaks',
    animals: 'Giant Andean condors glide across the peaks above Santiago',
    funFact: 'From Santiago you can ski in the Andes in the morning and visit the Pacific beach that afternoon!',
  },
  {
    id: 'brasilia', name: 'Brasília', country: 'Brazil', flag: '🇧🇷', continent: 'South America', lat: -15.78, lon: -47.93, popM: 4.8,
    favoriteFood: 'Pão de Queijo & Feijoada',
    famousSite: 'Cathedral of Brasília & National Congress',
    knownFor: 'Brand-new capital built in 1960 shaped like an airplane from above!',
    animals: 'Maned wolves (long-legged fox-like wolves) roam nearby savannas',
    funFact: 'Look down with Belly Cam—Brasília’s main roads literally form the wings and body of a giant jet!',
  },
  {
    id: 'quito', name: 'Quito', country: 'Ecuador', flag: '🇪🇨', continent: 'South America', lat: -0.18, lon: -78.47, popM: 2.8,
    favoriteFood: 'Empanadas de Viento & Llapingachos',
    famousSite: 'Middle of the World (Equator Monument)',
    knownFor: 'You can stand with one foot in each hemisphere right by Quito!',
    animals: 'Galápagos giant tortoises & blue-footed boobies live offshore in Ecuador',
    funFact: 'Because Quito sits 2,850 m high in the Andes, it has spring-like weather all year despite being on the equator!',
  },
  {
    id: 'punta-arenas', name: 'Punta Arenas', country: 'Chile', flag: '🇨🇱', continent: 'South America', lat: -53.1638, lon: -70.9171, popM: 0.14,
    alwaysShowLabel: true,
    mapTag: '✈ Antarctica',
    favoriteFood: 'Patagonian Lamb Asado, Centolla (King Crab) & Calafate Berry Sour',
    famousSite: 'Strait of Magellan waterfront & Presidente Carlos Ibáñez Airport (PUQ)',
    knownFor: 'Main air gateway to Antarctica: ~2h flights to King George Island & ~4.25h blue-ice jets to Union Glacier',
    animals: 'Magellanic penguins (Magdalena Island), Commerson’s dolphins & humpback whales',
    funFact: 'Nearly all private flights to Union Glacier, Mount Vinson, and the South Pole depart from Punta Arenas — making it the northern hub for Antarctic deep-field exploration!',
    externalLinks: [
      { label: 'Explora Australis · 24/7 Live Sun', url: 'https://www.youtube.com/@ExploraAustralis/live', tag: 'YouTube Live' },
      { label: 'Explora Australis Channel', url: 'https://www.youtube.com/@ExploraAustralis', tag: 'YouTube' },
      { label: 'ALE · Union Glacier Flights', url: 'https://antarctic-logistics.com/', tag: 'Deep Field' },
      { label: 'Aerovías DAP (PUQ)', url: 'https://www.dapairline.com/', tag: 'Day & Charter' },
      { label: 'Antarctica21 Fly-Cruise', url: 'https://www.antarctica21.com/', tag: 'King George Is.' },
      { label: 'Quark · Fly the Drake', url: 'https://www.quarkexpeditions.com/', tag: 'Expeditions' },
      { label: 'IAATO Official Guide', url: 'https://iaato.org/', tag: 'Rules & Safety' },
      { label: 'Punta Arenas · Wiki', url: 'https://en.wikipedia.org/wiki/Punta_Arenas', tag: 'Info' },
    ],
  },
  {
    id: 'ushuaia', name: 'Ushuaia', country: 'Argentina', flag: '🇦🇷', continent: 'South America', lat: -54.8, lon: -68.3, popM: 0.08,
    favoriteFood: 'Patagonian King Crab & Lamb',
    famousSite: 'End of the World Lighthouse & Beagle Channel',
    knownFor: 'Southernmost city on Earth—launchpad for ships heading to Antarctica!',
    animals: 'Sea lions, penguins & humpback whales cruise the Beagle Channel',
    funFact: 'Kids in Ushuaia call their home "Fin del Mundo" — literally the End of the World!',
  },

  // Oceania
  {
    id: 'sydney', name: 'Sydney', country: 'Australia', flag: '🇦🇺', continent: 'Oceania', lat: -33.87, lon: 151.21, popM: 5.4,
    favoriteFood: 'Aussie Meat Pie & Fairy Bread',
    famousSite: 'Sydney Opera House & Harbour Bridge',
    knownFor: 'Sail-shaped white opera roof & famous Bondi surfing beach',
    animals: 'Kangaroos, koalas & kookaburras live right across New South Wales',
    funFact: 'The roof of the Sydney Opera House is covered with over 1 million shiny tiles!',
  },
  {
    id: 'melbourne', name: 'Melbourne', country: 'Australia', flag: '🇦🇺', continent: 'Oceania', lat: -37.81, lon: 144.96, popM: 5.2,
    favoriteFood: 'Meat Pie, Vegemite Toast & Dim Sims',
    famousSite: 'Flinders Street Station & Bright Beach Huts',
    knownFor: 'Cozy tram streets, huge sports stadiums & four seasons in one day',
    animals: 'Tiny little penguins parade onto Phillip Island beach every sunset!',
    funFact: 'Melbourne runs the largest working tramway network in the whole world.',
  },
  {
    id: 'brisbane', name: 'Brisbane', country: 'Australia', flag: '🇦🇺', continent: 'Oceania', lat: -27.47, lon: 153.03, popM: 2.6,
    favoriteFood: 'Sausage Sizzle & Lamingtons',
    famousSite: 'South Bank Parklands & Story Bridge',
    knownFor: 'Sunny riverside gateway to the Great Barrier Reef',
    animals: 'Koalas, giant sea turtles & colorful coral reef fish',
    funFact: 'Brisbane even has a free sandy swimming beach right in the middle of the downtown riverfront!',
  },
  {
    id: 'perth', name: 'Perth', country: 'Australia', flag: '🇦🇺', continent: 'Oceania', lat: -31.95, lon: 115.86, popM: 2.3,
    favoriteFood: 'Fish & Chips by the beach & Meat Pie',
    famousSite: 'Kings Park & Swan River',
    knownFor: 'Sunniest big city in Australia overlooking the Indian Ocean',
    animals: 'Happy smiling quokkas live ONLY on Rottnest Island off Perth!',
    funFact: 'Quokkas are called the "happiest animal on Earth" because they look like they’re always grinning.',
  },
  {
    id: 'auckland', name: 'Auckland', country: 'New Zealand', flag: '🇳🇿', continent: 'Oceania', lat: -36.85, lon: 174.76, popM: 1.7,
    favoriteFood: 'Steak & Cheese Pie & Hokey Pokey Ice Cream',
    famousSite: 'Sky Tower & Waitematā Harbour',
    knownFor: 'City of Sails built across 50 dormant volcanic cones',
    animals: 'Kiwi birds (shy round flightless birds unique to New Zealand!)',
    funFact: 'New Zealand has far more fluffy sheep than people!',
  },
  {
    id: 'canberra', name: 'Canberra', country: 'Australia', flag: '🇦🇺', continent: 'Oceania', lat: -35.28, lon: 149.13, popM: 0.46,
    favoriteFood: 'Vegemite Toast & Aussie BBQ',
    famousSite: 'Parliament House & Lake Burley Griffin',
    knownFor: 'Australia’s planned capital city nestled among grassy hills',
    animals: 'Wild kangaroos hop right across Canberra’s suburban parks!',
    funFact: 'Canberra was chosen as a peaceful compromise because Sydney and Melbourne both wanted to be capital.',
  },
];

export const WORLD_RIVERS: ReadonlyArray<WorldRiverEntry> = [
  {
    id: 'nile', name: 'Nile River', continent: 'Africa', flag: '🇪🇬', lengthKm: 6650,
    famousSite: 'Carries water past the Pyramids of Giza & Luxor temples',
    animals: 'Nile crocodiles, hippopotamuses & Nile perch',
    funFact: 'The Nile flows NORTH—opposite of what many people expect—straight into the Mediterranean Sea!',
    points: [
      [33.2, 0.4], [32.6, 2.5], [31.6, 4.8], [30.1, 9.5], [32.5, 15.6],
      [33.9, 17.7], [30.5, 19.6], [32.9, 24.1], [32.6, 25.7], [31.2, 30.0], [30.4, 31.4],
    ],
  },
  {
    id: 'amazon', name: 'Amazon River', continent: 'South America', flag: '🇧🇷', lengthKm: 6400,
    famousSite: 'Flows through the largest tropical rainforest on Earth',
    animals: 'Pink river dolphins, piranhas, giant river otters, jaguars, capybaras & macaws (many ONLY here!)',
    funFact: 'The Amazon carries more fresh water into the ocean than the next 7 biggest rivers combined!',
    points: [
      [-76.2, -10.5], [-73.2, -3.7], [-69.9, -4.2], [-64.8, -3.2], [-60.0, -3.1],
      [-55.0, -2.4], [-51.0, -0.5], [-49.2, -0.1],
    ],
  },
  {
    id: 'yangtze', name: 'Yangtze River', continent: 'Asia', flag: '🇨🇳', lengthKm: 6300,
    famousSite: 'Three Gorges Dam & Shanghai harbor delta',
    animals: 'Yangtze finless porpoise & Chinese giant salamander',
    funFact: 'Longest river entirely inside one single country (China)!',
    points: [
      [91.1, 33.4], [97.2, 30.1], [101.6, 26.8], [106.5, 29.5], [111.3, 30.7],
      [114.3, 30.6], [118.8, 32.1], [121.6, 31.3],
    ],
  },
  {
    id: 'mississippi', name: 'Mississippi', continent: 'North America', flag: '🇺🇸', lengthKm: 6275,
    famousSite: 'St. Louis Gateway Arch & New Orleans Jazz Delta',
    animals: 'Alligators, paddlefish & migrating bald eagles',
    funFact: 'A single drop of water takes about 90 days to travel from Minnesota down to the Gulf!',
    points: [
      [-95.2, 47.2], [-93.2, 44.9], [-91.2, 41.5], [-90.2, 38.6], [-89.5, 36.6],
      [-90.0, 35.1], [-91.2, 32.3], [-90.1, 29.9], [-89.2, 29.1],
    ],
  },
  {
    id: 'missouri', name: 'Missouri', continent: 'North America', flag: '🇺🇸', lengthKm: 3767,
    famousSite: 'Wild prairies along Lewis & Clark’s historic trail',
    animals: 'American bison herds & pallid sturgeon',
    funFact: 'It is nicknamed the "Big Muddy" because it carries rich soil all the way from the Rockies.',
    points: [
      [-111.5, 45.9], [-108.5, 47.5], [-103.5, 48.1], [-100.8, 46.8],
      [-96.4, 42.5], [-94.6, 39.1], [-90.2, 38.8],
    ],
  },
  {
    id: 'yellow', name: 'Yellow River', continent: 'Asia', flag: '🇨🇳', lengthKm: 5464,
    famousSite: 'Cradle of ancient Chinese farming & civilization',
    animals: 'Yellow River carp & rare cranes',
    funFact: 'Its golden silt makes the water literally look yellowish-orange!',
    points: [
      [96.0, 35.0], [101.8, 36.1], [103.8, 36.1], [106.3, 38.5], [110.5, 40.2],
      [110.3, 34.6], [113.6, 34.9], [118.9, 37.8],
    ],
  },
  {
    id: 'congo', name: 'Congo River', continent: 'Africa', flag: '🇨🇩', lengthKm: 4700,
    famousSite: 'World’s deepest river plunging down steep rapids',
    animals: 'Bonobos, forest elephants, okapis & tigerfish',
    funFact: 'The Congo is the only major river that crosses the Equator line TWICE!',
    points: [
      [27.0, -9.8], [26.0, -6.0], [25.2, 0.5], [21.5, 2.1], [18.5, 0.6],
      [16.2, -1.5], [15.3, -4.3], [12.3, -6.1],
    ],
  },
  {
    id: 'danube', name: 'Danube', continent: 'Europe', flag: '🇪🇺', lengthKm: 2850,
    famousSite: 'Flows past Vienna, Budapest Parliament & Belgrade Fortress',
    animals: 'Dalmatian pelicans & beluga sturgeon in the Danube Delta',
    funFact: 'The Danube touches or flows through 10 different countries—more than any other river on Earth!',
    points: [
      [8.2, 48.0], [11.9, 49.0], [16.4, 48.2], [19.0, 47.5], [20.5, 44.8],
      [24.0, 43.7], [28.0, 44.5], [29.6, 45.2],
    ],
    webcamUrl: 'https://www.panomax.com/schloegen',
    webcamLabel: 'Danube Loop · 360° Panomax',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Danube',
    externalLinks: [
      { label: 'Schlögen Danube Loop · 360° Panomax', url: 'https://www.panomax.com/schloegen', tag: '360° Live' },
      { label: 'Hainburg Schlossberg · 360° Panomax', url: 'https://www.panomax.com/hainburg', tag: '360° Live' },
      { label: 'Vienna Arsenal · 360° Panomax', url: 'https://wien.panomax.com/arsenal', tag: '360° Live' },
    ],
  },
  {
    id: 'rhine', name: 'Rhine', continent: 'Europe', flag: '🇩🇪', lengthKm: 1230,
    famousSite: 'Fairy-tale castles perched on green vineyard cliffs',
    animals: 'Atlantic salmon, kingfishers & swans',
    funFact: 'One of Europe’s busiest boat highways winding from the Swiss Alps to the North Sea.',
    points: [
      [9.5, 46.8], [7.6, 47.6], [8.3, 49.5], [7.6, 50.4], [6.8, 51.4], [4.1, 52.0],
    ],
  },
  {
    id: 'volga', name: 'Volga', continent: 'Europe', flag: '🇷🇺', lengthKm: 3530,
    famousSite: 'Longest river in Europe ending at the Caspian Sea',
    animals: 'Caspian seals & giant sturgeon',
    funFact: 'Nearly half of Russia’s biggest cities sit right along the Volga’s wide banks.',
    points: [
      [32.5, 57.2], [38.8, 58.1], [44.0, 56.3], [49.1, 55.8], [50.2, 53.2],
      [46.0, 51.5], [44.5, 48.7], [48.0, 46.3],
    ],
  },
  {
    id: 'ganges', name: 'Ganges', continent: 'Asia', flag: '🇮🇳', lengthKm: 2525,
    famousSite: 'Sacred river descending from Himalayan snow to Varanasi',
    animals: 'Ganges river dolphins & gharial crocodiles with thin snouts!',
    funFact: 'Ganges dolphins are nearly blind and hunt using underwater echolocation clicks!',
    points: [
      [78.9, 30.9], [78.1, 29.9], [80.3, 26.5], [83.0, 25.3], [85.1, 25.6],
      [88.4, 24.4], [90.4, 22.8],
    ],
  },
  {
    id: 'indus', name: 'Indus', continent: 'Asia', flag: '🇵🇰', lengthKm: 3180,
    famousSite: 'Ancient Indus Valley cities & high Karakoram gorges',
    animals: 'Blind Indus river dolphins (only found here!)',
    funFact: 'The very name "India" originally comes from the ancient Sanskrit name of this great river!',
    points: [
      [81.3, 31.2], [77.6, 34.1], [74.6, 35.9], [72.4, 33.9], [71.5, 30.2],
      [68.4, 25.4], [67.4, 24.0],
    ],
  },
  {
    id: 'mekong', name: 'Mekong', continent: 'Asia', flag: '🇹🇭', lengthKm: 4350,
    famousSite: 'Vibrant floating markets across 6 Asian nations',
    animals: 'Mekong giant catfish (can grow heavier than a grizzly bear!) & Irrawaddy dolphins',
    funFact: 'Every rainy season, part of the Mekong literally reverses direction into a giant lake in Cambodia!',
    points: [
      [94.8, 33.2], [98.8, 28.0], [100.8, 22.0], [102.6, 17.9], [105.8, 15.1],
      [104.9, 11.6], [106.5, 9.8],
    ],
  },
  {
    id: 'niger', name: 'Niger River', continent: 'Africa', flag: '🇳🇬', lengthKm: 4180,
    famousSite: 'Historic desert trading bend near Timbuktu',
    animals: 'West African manatees & hippopotamuses',
    funFact: 'It curves away from the ocean toward the Sahara Desert before turning sharply south to the sea!',
    points: [
      [-10.7, 9.1], [-8.0, 12.6], [-3.0, 16.7], [0.0, 16.2], [2.1, 13.5],
      [4.5, 10.5], [6.7, 7.8], [6.0, 4.4],
    ],
  },
  {
    id: 'zambezi', name: 'Zambezi', continent: 'Africa', flag: '🇿🇼', lengthKm: 2574,
    famousSite: 'Thunders over Victoria Falls ("The Smoke That Thunders")',
    animals: 'Hippos, Nile crocodiles & elephants wading across islands',
    funFact: 'Victoria Falls spray can be seen rising like a cloud over 40 km away!',
    points: [
      [24.3, -11.4], [23.2, -15.2], [25.8, -17.9], [28.7, -16.5],
      [33.6, -16.2], [36.3, -18.8],
    ],
  },
  {
    id: 'parana', name: 'Paraná', continent: 'South America', flag: '🇦🇷', lengthKm: 4880,
    famousSite: 'Feeds the breathtaking Iguazu Falls cascades',
    animals: 'Giant caimans, capybaras & colorful toucans',
    funFact: 'Iguazu Falls near here has over 275 separate waterfalls roaring at once!',
    points: [
      [-48.0, -19.5], [-51.0, -22.2], [-54.6, -25.6], [-58.8, -27.5],
      [-60.7, -32.9], [-58.4, -34.5],
    ],
  },
  {
    id: 'murray', name: 'Murray–Darling', continent: 'Oceania', flag: '🇦🇺', lengthKm: 3670,
    famousSite: 'Australia’s longest river winding through Outback farms',
    animals: 'Duck-billed platypus (found ONLY in Australia!) & Murray cod',
    funFact: 'The platypus lays eggs even though it’s a furry mammal with a duck bill!',
    points: [
      [148.2, -36.5], [144.8, -35.8], [142.2, -34.2], [140.7, -34.1], [139.0, -35.5],
    ],
  },
  {
    id: 'tigris-euphrates', name: 'Euphrates', continent: 'Asia', flag: '🇮🇶', lengthKm: 2800,
    famousSite: 'Heart of ancient Mesopotamia & Babylon',
    animals: 'Softshell turtles & migratory flamingos in southern marshes',
    funFact: 'The earliest writing, wheels, and first cities in history grew along this river valley!',
    points: [
      [39.8, 39.2], [38.1, 36.8], [40.2, 35.3], [44.4, 33.0], [47.4, 31.0], [48.6, 29.9],
    ],
  },
  {
    id: 'colorado', name: 'Colorado River', continent: 'North America', flag: '🇺🇸', lengthKm: 2330,
    famousSite: 'Carved the gigantic striped walls of the Grand Canyon!',
    animals: 'Bighorn sheep & California condors soaring over the canyon',
    funFact: 'The Colorado spent millions of years slicing over a mile deep into solid rock.',
    points: [
      [-105.8, 40.4], [-108.5, 39.1], [-110.8, 37.3], [-112.1, 36.1],
      [-114.7, 35.1], [-114.8, 31.8],
    ],
  },
  {
    id: 'st-lawrence', name: 'St. Lawrence', continent: 'North America', flag: '🇨🇦', lengthKm: 3058,
    famousSite: 'Connects the Great Lakes straight out to the Atlantic',
    animals: 'Beluga whales ("sea canaries") swim right into its mouth!',
    funFact: 'White beluga whales chirp and whistle so much underwater sailors nicknamed them sea canaries.',
    points: [
      [-76.5, 44.2], [-73.6, 45.5], [-71.2, 46.8], [-68.0, 48.8], [-64.5, 49.3],
    ],
  },
  {
    id: 'lena', name: 'Lena River', continent: 'Asia', flag: '🇷🇺', lengthKm: 4400,
    famousSite: 'Towering frozen rock pillars along the Siberian taiga',
    animals: 'Reindeer, Arctic foxes & snowy owls',
    funFact: 'In winter the Lena freezes solid enough for trucks to drive right across the river ice!',
    points: [
      [108.0, 54.0], [107.0, 57.5], [116.0, 60.5], [129.7, 62.0], [126.5, 67.5], [127.0, 72.5],
    ],
  },
  {
    id: 'ob', name: 'Ob River', continent: 'Asia', flag: '🇷🇺', lengthKm: 5410,
    famousSite: 'Crosses western Siberia’s gigantic mossy wetlands',
    animals: 'Siberian cranes & brown bears along forested banks',
    funFact: 'The Ob stays frozen for nearly half of the entire year!',
    points: [
      [84.9, 52.5], [82.9, 55.0], [77.0, 59.5], [69.0, 61.0], [66.6, 66.5], [72.0, 71.0],
    ],
  },
];

export const PEAK_GEO_INFO: Record<string, PeakGeoInfo> = {
  Everest: {
    country: 'Nepal / Tibet', flag: '🇳🇵',
    famousSite: 'Highest summit above sea level on Earth (8,849 m)',
    animals: 'Snow leopards, Himalayan tahr & yaks',
    funFact: 'Sea-shell fossils are found near Everest because those rocks used to be under an ancient ocean!',
    webcamType: 'portal',
    webcamUrl: 'https://himalayas.panomax.com/',
    webcamLabel: 'Everest View · 360° Panomax',
    secondaryWebcamUrl: 'https://www.evk2.org/',
    secondaryWebcamLabel: 'Ev-K2-CNR Pyramid Obs.',
    liveNote: 'Direct 360° interactive Panomax panorama from Hotel Everest View (3,880 m) facing Mount Everest, Lhotse & Ama Dablam.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Mount_Everest',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Mount_Everest',
  },
  K2: {
    country: 'Pakistan / China', flag: '🇵🇰',
    famousSite: 'Second-highest peak on Earth in the icy Karakoram range',
    animals: 'Marco Polo wild sheep & snow leopards',
    funFact: 'It got its nickname "K2" simply because it was Peak #2 measured in the Karakoram survey!',
    webcamType: 'none',
    liveNote: 'No public live webcam available due to extreme Karakoram remoteness and harsh winter weather.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/K2',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:K2',
  },
  Kangchenjunga: {
    country: 'India / Nepal', flag: '🇮🇳',
    famousSite: 'Third-highest mountain on Earth ("Five Treasures of Snow")',
    animals: 'Red pandas & snow leopards in misty foothill forests',
    funFact: 'Out of respect for local traditions, mountaineers often stop just shy of the very highest rock.',
    webcamType: 'none',
    liveNote: 'No permanent public live summit camera operates on Kangchenjunga.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Kangchenjunga',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Kangchenjunga',
  },
  Denali: {
    country: 'Alaska, USA', flag: '🇺🇸',
    famousSite: 'Tallest peak in North America ("The High One")',
    animals: 'Grizzly bears, caribou & Dall sheep',
    funFact: 'Measured from its own base to peak, Denali rises even steeper than Mount Everest!',
    webcamType: 'liveSnapshot',
    webcamPreviewUrl: 'https://www.nps.gov/featurecontent/ard/webcams/images/DENA.jpg',
    webcamUrl: 'https://www.nps.gov/dena/learn.htm',
    webcamLabel: 'NPS Denali Portal',
    secondaryWebcamUrl: 'https://sheldonairservice.com/',
    secondaryWebcamLabel: 'Sheldon Air Service',
    liveNote: 'Free NPS air-quality & visibility snapshot facing the Denali massif (visibility depends on Alaska daylight and cloud cover).',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Denali',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Denali',
  },
  Aconcagua: {
    country: 'Argentina', flag: '🇦🇷',
    famousSite: 'Tallest peak outside Asia and across all the Americas',
    animals: 'Giant Andean condors & guanacos',
    funFact: 'Even without glaciers at the top, freezing winds can drop temperatures below -30°C!',
    webcamType: 'portal',
    webcamUrl: 'https://www.aconcaguanow.com/',
    webcamLabel: 'AconcaguaNow Base Camp',
    liveNote: 'Seasonal live camera from Plaza de Mulas base camp (~4,300 m) operates mainly December–March.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Aconcagua',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Aconcagua',
  },
  'Ojos del Salado': {
    country: 'Chile / Argentina', flag: '🇨🇱',
    famousSite: 'Highest active volcano on Earth (6,893 m) in the dry Atacama Andes',
    animals: 'Vicuñas, Andean flamingos & vizcachas',
    funFact: 'Its crater rim shelters the highest known lake on Earth at roughly 6,390 meters!',
    webcamType: 'none',
    liveNote: 'No permanent public live webcam operates on this remote high-altitude Atacama volcano.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Ojos_del_Salado',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Ojos_del_Salado',
  },
  Chimborazo: {
    country: 'Ecuador', flag: '🇪🇨',
    famousSite: 'Point on Earth’s surface farthest from the center of the planet',
    animals: 'Wild vicuñas, Andean condors & mountain tapirs',
    funFact: 'Because Earth bulges slightly at the equator, Chimborazo’s summit sits farther from Earth’s core than Everest!',
    webcamType: 'none',
    liveNote: 'No reliable permanent public live summit feed is maintained.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Chimborazo',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Chimborazo',
  },
  'Mt Logan': {
    country: 'Yukon, Canada', flag: '🇨🇦',
    famousSite: 'Highest peak in Canada inside Kluane National Park (5,959 m)',
    animals: 'Dall sheep, grizzly bears & golden eagles',
    funFact: 'Mount Logan has the largest base circumference of any non-volcanic mountain on Earth!',
    webcamType: 'none',
    liveNote: 'No permanent public live camera operates in the remote St. Elias icefields.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Mount_Logan',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Mount_Logan',
  },
  Kilimanjaro: {
    country: 'Tanzania', flag: '🇹🇿',
    famousSite: 'Tallest mountain in Africa with a snow cap near the equator',
    animals: 'Colobus monkeys, elephants & buffalos in lower rainforests',
    funFact: 'Hiking up Kilimanjaro feels like walking from the warm equator to the icy Arctic in one week!',
    webcamType: 'portal',
    webcamUrl: 'https://www.kilicam.com/',
    webcamLabel: 'Kilicam Live Portal',
    secondaryWebcamUrl: 'https://zaratanzaniaadventures.com/',
    secondaryWebcamLabel: 'Zara Tanzania Cam',
    liveNote: 'Free public summit-facing view portals operate from the Moshi / foothills side during East Africa daylight.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Mount_Kilimanjaro',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Mount_Kilimanjaro',
  },
  Elbrus: {
    country: 'Russia', flag: '🇷🇺',
    famousSite: 'Highest summit in Europe’s Caucasus Mountains',
    animals: 'Caucasian tur mountain goats & golden eagles',
    funFact: 'Mount Elbrus is actually a massive sleeping volcano topped with 22 sparkling glaciers.',
    webcamType: 'portal',
    webcamUrl: 'https://resort-elbrus.ru/',
    webcamLabel: 'Elbrus Resort Cams',
    secondaryWebcamUrl: 'https://www.windy.com/',
    secondaryWebcamLabel: 'Windy Regional Cams',
    liveNote: 'Resort live cameras overlook Azau Glade, Mir Station, and Gara-Bashi along the southern slope.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Mount_Elbrus',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Mount_Elbrus',
  },
  'Puncak Jaya': {
    country: 'Papua, Indonesia', flag: '🇮🇩',
    famousSite: 'Highest peak in Oceania (Carstensz Pyramid, 4,884 m)',
    animals: 'Tree kangaroos & colorful birds of paradise in surrounding forests',
    funFact: 'Its razor-sharp limestone rock used to sit alongside rare equatorial tropical glaciers.',
    webcamType: 'none',
    liveNote: 'No public live webcam operates due to restricted remote mountain access.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Puncak_Jaya',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Puncak_Jaya',
  },
  'Mont Blanc': {
    country: 'France / Italy', flag: '🇫🇷',
    famousSite: 'Highest summit of the Alps ("White Mountain")',
    animals: 'Alpine ibex, marmots & golden eagles',
    funFact: 'An 11.6 km highway tunnel lets cars drive straight through the solid rock beneath it!',
    webcamType: 'liveSnapshot',
    webcamPreviewUrl: 'https://www.webcam-montblanc.com/2026/api/image.php',
    webcamUrl: 'https://www.courmayeur-youla.panomax.com/',
    webcamLabel: 'Mont Blanc · 360° Panomax',
    secondaryWebcamUrl: 'https://www.webcam-montblanc.com/',
    secondaryWebcamLabel: 'Mont-Blanc Live Network',
    liveNote: 'Direct 360° Panomax panorama from Courmayeur facing the Mont Blanc massif plus live Alpine network snapshots.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Mont_Blanc',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Mont_Blanc',
    externalLinks: [
      { label: 'Dachstein Alps · 360° Panomax', url: 'https://dachstein.panomax.com/', tag: 'Alps 360°' },
      { label: 'Zugspitze · 360° Panomax', url: 'https://ehrwald.panomax.com/zugspitze', tag: 'Alps 360°' },
    ],
  },
  'Mauna Kea': {
    country: 'Hawaii, USA', flag: '🇺🇸',
    famousSite: 'Giant stargazing telescopes high above the Pacific clouds',
    animals: 'Hawaiian monk seals & sea turtles along warm beaches below',
    funFact: 'If measured from the deep ocean floor beneath Hawaii, Mauna Kea is the TALLEST mountain on Earth (10,210 m)!',
    webcamType: 'liveSnapshot',
    webcamPreviewUrl: 'https://www.naoj.org/allsky/current_thumb.png',
    webcamUrl: 'https://www.cfht.hawaii.edu/en/observing/CFHTtel/webcams.php',
    webcamLabel: 'CFHT Summit Webcams',
    secondaryWebcamUrl: 'https://www.cfht.hawaii.edu/en/gallery/cloudcams/',
    secondaryWebcamLabel: 'CFHT CloudCams',
    liveNote: 'Real-time Subaru Telescope (NAOJ) all-sky camera snapshot at the Mauna Kea summit (~4,207 m).',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Mauna_Kea',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Mauna_Kea',
  },
  'Mt Cook': {
    country: 'New Zealand', flag: '🇳🇿',
    famousSite: 'Aoraki / Mount Cook — tallest peak in New Zealand',
    animals: 'Kea (funny clever alpine parrots that love checking out backpacks!)',
    funFact: 'The kea is the world’s only true alpine parrot, living right beside snowy glaciers.',
    webcamType: 'liveSnapshot',
    webcamPreviewUrl: 'https://live.immerse.cam/static/t0eef21029aw34.jpg',
    webcamUrl: 'https://www.hermitage.co.nz/',
    webcamLabel: 'Hermitage Hotel Cam',
    secondaryWebcamUrl: 'https://www.glentanner.co.nz/',
    secondaryWebcamLabel: 'Glentanner View',
    liveNote: 'Live snapshot looking toward Aoraki / Mount Cook & Hooker Valley (best visibility in NZ daylight).',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Aoraki_/_Mount_Cook',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Aoraki_/_Mount_Cook',
  },
  'Vinson (Antarctica)': {
    country: 'Antarctica', flag: '🇦🇶',
    famousSite: 'Tallest mountain peak in all of Antarctica',
    animals: 'Emperor & Adélie penguins live along Antarctica’s icy coasts!',
    funFact: 'Antarctica is actually the world’s largest icy desert—it gets very little snowfall each year.',
    webcamType: 'none',
    liveNote: 'No permanent public summit camera exists in the Sentinel Range; seasonal expeditions relay intermittent updates.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Vinson_Massif',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Vinson_Massif',
  },
  'Dome Argus (Antarctica)': {
    country: 'Antarctica', flag: '🇦🇶',
    famousSite: 'Highest ice dome on the East Antarctic Plateau (4,093 m)',
    animals: 'No permanent wildlife on the frozen interior plateau',
    funFact: 'Satellite estimates show temperatures near Dome Argus can plunge below -90°C during polar winter!',
    webcamType: 'none',
    liveNote: 'No public live webcam operates; nearby Kunlun Station is restricted and unmanned during winter.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Dome_A',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Dome_A',
  },
  'Erebus (Antarctica)': {
    country: 'Antarctica', flag: '🇦🇶',
    famousSite: 'Earth’s southernmost active volcano with a rare persistent lava lake',
    animals: 'Adélie penguins, skuas & seals along Ross Island coasts below',
    funFact: 'Erebus shoots steam through frozen ice chimneys called fumaroles high above McMurdo Sound!',
    webcamType: 'portal',
    webcamUrl: 'https://www.webcamgalore.com/',
    webcamLabel: 'Regional Cam Index',
    liveNote: 'Crater cams are operated intermittently by Mount Erebus Volcano Observatory during seasonal satellite windows.',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Mount_Erebus',
    photoGalleryUrl: 'https://commons.wikimedia.org/wiki/Category:Mount_Erebus',
  },
};

export const ANTARCTICA_WILDLIFE_SPOT: GeoInfoCardData = {
  id: 'antarctica-penguins',
  kind: 'wildlife',
  title: 'Antarctica · Penguin Coast',
  subtitle: 'Southern Ocean Ice Rim',
  flag: '🇦🇶',
  metricLabel: 'Wildlife',
  metricValue: 'Penguins, Seals & Whales',
  lat: -74.5,
  lon: 165.0,
  famousSite: 'Blue-ice shelves, Union Glacier runway & towering icebergs',
  animals: 'Emperor penguins (tallest penguins!), Adélie penguins, leopard seals & blue whales',
  funFact: 'Emperor penguin dads keep a single egg warm on top of their feet through freezing dark winter blizzards! No polar bears live in Antarctica—they live only in the Arctic North!',
};

export function formatPopM(popM: number): string {
  if (popM >= 1) return `${popM.toFixed(1)}M`;
  return `${Math.round(popM * 1000)}K`;
}
