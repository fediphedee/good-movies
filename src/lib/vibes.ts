// Manually curated vibe lists. Like mumblecore, "calm"/"relaxed" and
// "chaos"/"wild"/"shocking" searches hard-filter to these titles instead of
// relying on the auto mood tags.
import { makeCuratedMatcher } from './curated'

const CALM_TITLES: [string, number][] = [
  ['Only Yesterday', 1991],
  ['Spirited Away', 2001],
  ['From Up on Poppy Hill', 2011],
  ['High Life', 2018],
  ['La Grazia', 2025],
  ['Train Dreams', 2025],
  ['My Neighbor Totoro', 1988],
  ['Kiki\'s Delivery Service', 1989],
  ['Paddington', 2014],
  ['Paddington 2', 2017],
  ['Pride & Prejudice', 2005],
  ['Lost in Translation', 2003],
  ['Song of the Sea', 2014],
  ['The Holdovers', 2023],
  ['Decision to Leave', 2022],
  ['Annie Hall', 1977],
  ['The Tale of the Princess Kaguya', 2013],
  ['Silence', 2016],
  ['Forrest Gump', 1994],
  ['The Virgin Suicides', 1999],
  ['Ponyo', 2008],
  ['Asteroid City', 2023],
  ['Perfect Days', 2023],
  ['Nomadland', 2020],
  ['Big Fish', 2003],
  // added 2026-12-13 from the watched-but-unrated triage
  ['Porco Rosso', 1992],
  ['The Secret World of Arrietty', 2010],
  ['The Wind Rises', 2013],
  ['Babette\'s Feast', 1987],
  ['Meet Me in St. Louis', 1944],
]

const CHAOS_TITLES: [string, number][] = [
  ['Annette', 2021],
  ['Dark Habits', 1983],
  ['Ema', 2019],
  ['Swallow', 2019],
  ['The Green Knight', 2021],
  ['Babylon', 2022],
  ['The Beast', 2023],
  ['The Sweet East', 2023],
  ['Kinds of Kindness', 2024],
  ['Caught Stealing', 2025],
  ['Eddington', 2025],
  ['Sirât', 2025],
  ['Mad Max: Fury Road', 2015],
  ['Birdman or (The Unexpected Virtue of Ignorance)', 2014],
  ['The Hateful Eight', 2015],
  ['mother!', 2017],
  ['Lady Vengeance', 2005],
  ['Oldboy', 2003],
  ['The Square', 2017],
  ['The Curse', 2023],
  ['Southland Tales', 2006],
  ['Scavengers Reign', 2023],
  ['Sinners', 2025],
  ['Uncut Gems', 2019],
  ['Apocalypse Now', 1979],
  ['Elvis', 2022],
  ['Dogtooth', 2009],
  ['Everything Everywhere All at Once', 2022],
  ['The Substance', 2024],
  ['The Shining', 1980],
  ['Bugonia', 2025],
  ['Perfect Blue', 1997],
  ['Paprika', 2006],
  ['Black Swan', 2010],
  ['Triangle of Sadness', 2022],
  ['Sister Midnight', 2024],
  // added 2026-12-13 from the watched-but-unrated triage
  ['The Cell', 2000],
  ['Sucker Punch', 2011],
  ['Nothing But Trouble', 1991],
  ['Evil Dead II', 1987],
  ['Titus', 1999],
]

const DARK_TITLES: [string, number][] = [
  ['Perfect Blue', 1997],
  ['Come and See', 1985],
  ['Under the Skin', 2013],
  ['Christiane F.', 1981],
  ['Beau Is Afraid', 2023],
  ['Cure', 1997],
  ['The Fly', 1986],
  ['Brazil', 1985],
  ['Killer Joe', 2011],
  ['We Need to Talk About Kevin', 2011],
  ['The Beast', 2023],
  ['Eddington', 2025],
  ['Se7en', 1995],
  ['Fight Club', 1999],
  ['Oldboy', 2003],
  ['In a Lonely Place', 1950],
  ['Trainspotting', 1996],
  ['Sirât', 2025],
  ['Sympathy for Mr. Vengeance', 2002],
  ['Taxi Driver', 1976],
  ['Twin Peaks: Fire Walk with Me', 1992],
  ['Videodrome', 1983],
  ['Wuthering Heights', 2011],
  // added 2026-12-13 from the watched-but-unrated triage
  ['The Thing', 1982],
  ['Compliance', 2012],
  ['Shame', 2011],
  ['Birth', 2004],
]

// "strange"/"surreal"/"weird"/"bizarre" → this hand-curated list instead of the
// noisy auto "strange" mood (which over-tagged ~200 films).
const STRANGE_TITLES: [string, number][] = [
  ['Annette', 2021],
  ['mother!', 2017],
  ['Southland Tales', 2006],
  ['Dogtooth', 2009],
  ['Poor Things', 2023],
  ['Titane', 2021],
  ['Angel Heart', 1987],
  ['Brazil', 1985],
  ['Bugonia', 2025],
  ['Delicatessen', 1991],
  ['Dogville', 2003],
  ['Donkey Skin', 1970],
  ['Everything Everywhere All at Once', 2022],
  ['I Saw the TV Glow', 2024],
  ['Kinds of Kindness', 2024],
  ['Love Lies Bleeding', 2024],
  ['Palombella rossa', 1989],
  ['Paprika', 2006],
  ['Santa Sangre', 1989],
  ['Sick of Myself', 2022],
  ['The Big Lebowski', 1998],
  ['The Favourite', 2018],
  ['The Fly', 1986],
  ['The Lobster', 2015],
  ['The Shining', 1980],
  ['The Sweet East', 2023],
  ['The Wizard of Oz', 1939],
  ['Under the Silver Lake', 2018],
  ['Videodrome', 1983],
  ['Your Name.', 2016],
  ['Beau Is Afraid', 2023],
  ['Die My Love', 2025],
  ['Easy Rider', 1969],
  ['Eddington', 2025],
  ['Enemy', 2013],
  ['Filth', 2013],
  ['I\'m Thinking of Ending Things', 2020],
  ['Melancholia', 2011],
  ['Mulholland Drive', 2001],
  ['Rotting in the Sun', 2023],
  ['Sorry to Bother You', 2018],
  ['The Day of the Beast', 1995],
  ['The Killing of a Sacred Deer', 2017],
  ['A Nightmare on Elm Street', 1984],
  ['Donnie Darko', 2001],
  ['Heavenly Creatures', 1994],
  ['Mandy', 2018],
  ['Spencer', 2021],
  ['The New Monsters', 1977],
  ['Twin Peaks: Fire Walk with Me', 1992],
  ['The Secret of NIMH', 1982],
  // Pending — not in the library yet; will qualify once added to movies.json:
  ['The Triplets of Belleville', 2003],
  // added 2026-12-13 from the watched-but-unrated triage
  ['The Cell', 2000],
  ['Titus', 1999],
  ['The Duke of Burgundy', 2014],
  ['Gummo', 1997],
  ['Nothing But Trouble', 1991],
  ['A Scanner Darkly', 2006],
]

// "slow and sad" / "sad" / "melancholy" (and friends) → this hand-curated list
// instead of the broad `devastating`+`languid` mood net, which pulled in films
// Federica didn't want here (La La Land, Whiplash, Blade Runner). A few picks
// (Small Body, Honeyland, High Life) aren't tagged sad at all, so only a curated
// list can surface them.
const SLOW_SAD_TITLES: [string, number][] = [
  ['Tully', 2018],
  ['Inside Llewyn Davis', 2013],
  ['Frances Ha', 2012],
  ['Aftersun', 2022],
  ['Portrait of a Lady on Fire', 2019],
  ['The Brutalist', 2024],
  ['All of Us Strangers', 2023],
  ['Nomadland', 2020],
  ['Columbus', 2017],
  ['Eternal Sunshine of the Spotless Mind', 2004],
  ['If Beale Street Could Talk', 2018],
  ['Another Earth', 2011],
  ['The Virgin Suicides', 1999],
  ['Small Body', 2021],
  ['Honeyland', 2019],
  ['High Life', 2018],
  ['Waves', 2019],
  ['The Souvenir', 2019],
  ['Never Rarely Sometimes Always', 2020],
  ['The Assistant', 2019],
  ['Lamb', 2021],
  // added 2026-12-13 from the watched-but-unrated triage
  ['Grave of the Fireflies', 1988],
  ['Interiors', 1978],
  ['Moonlight Mile', 2002],
  ['Watership Down', 1978],
]

// "70s vibes" is NOT a closed list — it's the whole 1970s decade, but with these
// six pinned to the top and the over-famous ones (both Godfathers, Jaws) hidden.
// The rest of the decade still shows below the pins.
const SEVENTIES_PIN_TITLES: [string, number][] = [
  ['All That Jazz', 1979],
  ['A Woman Under the Influence', 1974],
  ['Nosferatu the Vampyre', 1979],
  ['Love and Death', 1975],
  ['Dersu Uzala', 1975],
  ['Donkey Skin', 1970],
  // added 2026-12-13 from the watched-but-unrated triage
  ['Watership Down', 1978],
  ['Network', 1976],
  ['Interiors', 1978],
]
const SEVENTIES_BLOCK_TITLES: [string, number][] = [
  ['The Godfather', 1972],
  ['The Godfather Part II', 1974],
  ['Jaws', 1975],
]

// "something italian" is NOT a closed list — it stays the Italian-language /
// Italy-made filter, but with these pinned to the top and Doctor Zhivago (an
// Italian co-production, so it leaks in via country=IT) hidden. The rest of the
// Italian catalogue (Amarcord, 8½, Umberto D.…) still shows below the pins.
const ITALIAN_PIN_TITLES: [string, number][] = [
  ['Santa Maradona', 2001],
  ['Ovosodo', 1997],
  ['Ferie d\'agosto', 1996],
  ['Bianca', 1984],
  ['Palombella rossa', 1989],
  ['La meglio gioventù', 2003],
  ['Texas', 2005],
  ['Un anno di scuola', 2025],
  ['Le città di pianura', 2025],
  // added 2026-12-13 from the watched-but-unrated triage
  ['Nirvana', 1997],
  ['La scuola', 1995],
  ['Compagni di scuola', 1988],
]
const ITALIAN_BLOCK_TITLES: [string, number][] = [
  ['Doctor Zhivago', 1965],
]

// "I want to feel something" / "feel something" → this hand-curated list of
// emotionally resonant films, not the broad `devastating` mood net. Several
// picks (Drinking Buddies, Stranger Than Fiction, Asteroid City, the animated
// ones) aren't tagged devastating, so only a curated list surfaces them.
const FEEL_SOMETHING_TITLES: [string, number][] = [
  ['Dogville', 2003],
  ['Lost in Translation', 2003],
  ['La La Land', 2016],
  ['Casablanca', 1942],
  ['Nope', 2022],
  ['Aftersun', 2022],
  ['Moulin Rouge!', 2001],
  ['Whiplash', 2014],
  ['Come and See', 1985],
  ['All That Jazz', 1979],
  ['Sentimental Value', 2025],
  ['Sorry, Baby', 2025],
  ['Drinking Buddies', 2013],
  ['Blue Valentine', 2010],
  ['Take This Waltz', 2011],
  ['Stranger Than Fiction', 2006],
  ['Romeo + Juliet', 1996],
  ['I Saw the TV Glow', 2024],
  ['The Zone of Interest', 2023],
  ['The Boy and the Heron', 2023],
  ['Asteroid City', 2023],
  ['Eighth Grade', 2018],
  ['A Fantastic Woman', 2017],
  ['The Banshees of Inisherin', 2022],
  ['West Side Story', 2021],
  ['Guillermo del Toro\'s Pinocchio', 2022],
  ['The Fabelmans', 2022],
  ['The Worst Person in the World', 2021],
  ['Another Round', 2020],
  // added 2026-12-13 from the watched-but-unrated triage
  ['Watership Down', 1978],
  ['Fanny and Alexander', 1984],
  ['The Big Chill', 1983],
  ['High Fidelity', 2000],
  ['(500) Days of Summer', 2009],
]

// "late night, can't sleep" → this hand-curated quiet/nocturnal-drift list. The
// chip's words ("late night", "can't sleep") matched NO mood before, so it
// returned random top-rated films; and the auto `late-night` mood is noisy
// (90 films: La La Land, Soul, Howl's leak in). This is the real 3am vibe.
const LATE_NIGHT_TITLES: [string, number][] = [
  ['Drive', 2011],
  ['Mulholland Drive', 2001],
  ['Perfect Blue', 1997],
  ['Only Lovers Left Alive', 2013],
  ['Blade Runner', 1982],
  ['Insomnia', 2002],
  ['Before Sunrise', 1995],
  ['Columbus', 2017],
  ['After Hours', 1985],
  ['I Saw the TV Glow', 2024],
  ['Mogwai: If the Stars Had a Sound', 2024],
  ['The Green Knight', 2021],
  ['Evangelion: 3.0+1.0 Thrice Upon a Time', 2021],
  ['All of Us Strangers', 2023],
  ['Locke', 2013],
  ['25th Hour', 2002],
  ['Coherence', 2013],
  ['Eyes Wide Shut', 1999],
  // added 2026-12-13 from the watched-but-unrated triage
  ['Collateral', 2004],
  ['A Scanner Darkly', 2006],
  ['Vanilla Sky', 2001],
]

// "dreamcore" → this hand-curated list of dream-logic / liminal / unreal films.
const DREAMCORE_TITLES: [string, number][] = [
  ['Perfect Blue', 1997],
  ['Under the Silver Lake', 2018],
  ['eXistenZ', 1999],
  ['The Boy and the Heron', 2023],
  ['Rosemary\'s Baby', 1968],
  ['High Life', 2018],
  ['Twin Peaks: Fire Walk with Me', 1992],
  ['Vertigo', 1958],
  ['Mulholland Drive', 2001],
  ['Eyes Wide Shut', 1999],
  ['Come and See', 1985],
  ['The Killing of a Sacred Deer', 2017],
  // added 2026-12-13 from the watched-but-unrated triage
  ['The Cell', 2000],
  ['Birth', 2004],
  ['The Duke of Burgundy', 2014],
  ['You Can See Everything', 2026],
  ['Eternal Sunshine of the Spotless Mind', 2004],
  ['Brazil', 1985],
  ['2001: A Space Odyssey', 1968],
  ['Teenage Sex and Death at Camp Miasma', 2026],
]

// "best films of the 80s" → this hand-curated list instead of the raw
// decade-by-rating sort.
const EIGHTIES_TITLES: [string, number][] = [
  ['The Goonies', 1985],
  ['Coming to America', 1988],
  ['Indiana Jones and the Last Crusade', 1989],
  ['Big Trouble in Little China', 1986],
  ['The Empire Strikes Back', 1980],
  ['Do the Right Thing', 1989],
  ['Blade Runner', 1982],
  ['Raiders of the Lost Ark', 1981],
  ['The Secret of NIMH', 1982],
  ['Come and See', 1985],
  ['Once Upon a Time in America', 1984],
  ['The Princess Bride', 1987],
  ['E.T. the Extra-Terrestrial', 1982],
  ['When Harry Met Sally...', 1989],
  ['Bianca', 1984],
  ['Palombella rossa', 1989],
  ['Who Framed Roger Rabbit', 1988],
  ['Amadeus', 1984],
  ['The Terminator', 1984],
  ['Hannah and Her Sisters', 1986],
  ['Educating Rita', 1983],
  ['The Witches of Eastwick', 1987],
  ['Radio Days', 1987],
  ['Angel Heart', 1987],
  ['Poltergeist', 1982],
  // added 2026-12-13 from the watched-but-unrated triage
  ['The Thing', 1982],
  ['Ghostbusters', 1984],
  ['Back to the Future Part II', 1989],
  ['Indiana Jones and the Temple of Doom', 1984],
  ['A Fish Called Wanda', 1988],
  ['Grave of the Fireflies', 1988],
  ['Fanny and Alexander', 1984],
]

// "a hidden gem" → this hand-curated list instead of the dynamic bottom-15%
// vote-count filter. The fame filter is disabled when this is active (see
// useMovieSearch), so higher-profile picks (Decision to Leave, First Cow) stay.
const HIDDEN_GEMS_TITLES: [string, number][] = [
  ['Take This Waltz', 2011],
  ['I Don\'t Expect Anyone to Believe Me', 2023],
  ['The Curse', 2023],
  ['Love and Anarchy', 1973],
  ['Cyrano', 2021],
  ['Her Smell', 2018],
  ['The Secret Life of Brian', 2007],
  ['Bonjour Tristesse', 1958],
  ['Decision to Leave', 2022],
  ['Sorry, Baby', 2025],
  ['The Voices', 2014],
  ['Drinking Buddies', 2013],
  ['I Saw the TV Glow', 2024],
  ['Border', 2018],
  ['Eighth Grade', 2018],
  ['Shiva Baby', 2020],
  ['The Sparks Brothers', 2021],
  ['First Cow', 2019],
  ['The Death of Dick Long', 2019],
  ['Dick Johnson Is Dead', 2020],
  // added 2026-12-13 from the watched-but-unrated triage
  ['Compliance', 2012],
  ['The Duke of Burgundy', 2014],
  ['Titus', 1999],
  ['Nirvana', 1997],
  ['Jerrod Carmichael: Rothaniel', 2022],
  ['Monsters', 2010],
  ['Am I OK?', 2022],
  ['The Souvenir', 2019],
  ['A Fantastic Woman', 2017],
  ['Byzantium', 2012],
  ['Smashed', 2012],
  ['Killer Joe', 2011],
]

// "a classic I haven't seen" → this hand-curated list of older films, replacing
// the old "a famous classic" chip (which leaned on vote counts and kept
// surfacing the same over-famous titles).
const UNSEEN_CLASSICS_TITLES: [string, number][] = [
  ['Chinatown', 1974],
  ['The Umbrellas of Cherbourg', 1964],
  ['The Red Shoes', 1948],
  ['On the Town', 1949],
  ['The Leopard', 1963], // Visconti
  ['It Happened One Night', 1934],
  ['Rebecca', 1940], // Hitchcock, not the 2020 remake
  ['The Philadelphia Story', 1940],
  ['Rope', 1948],
  ['A Place in the Sun', 1951],
  ['The African Queen', 1951],
  ['On the Waterfront', 1954],
  ['The Seven Year Itch', 1955],
  ['Forbidden Planet', 1956],
  ['Throne of Blood', 1957],
  ['Bonjour Tristesse', 1958],
  ['Imitation of Life', 1959],
  ['La Notte', 1961],
  ['The Misfits', 1961],
  ['Splendor in the Grass', 1961],
  ['Irma la Douce', 1963],
  ['Reflections in a Golden Eye', 1967],
]

// "girlhood is a spectrum" → hand-curated list of films about being a girl /
// a woman, from coming-of-age to romcom to revenge. Years pin the right versions.
const GIRLHOOD_TITLES: [string, number][] = [
  ['A Star Is Born', 1954], // Cukor, not the remakes
  ['Moulin Rouge!', 2001],
  ['Notting Hill', 1999],
  ['Portrait of a Lady on Fire', 2019],
  ['Lady Vengeance', 2005],
  ['The Handmaiden', 2016], // Park Chan-wook
  ['mother!', 2017],
  ['La La Land', 2016],
  ['Mustang', 2015],
  ['The Sweet East', 2023],
  ['Only Yesterday', 1991],
  ['The Worst Person in the World', 2021],
  ['Poor Things', 2023],
  ['Little Women', 2019], // Gerwig, not the 1994 one
  ['Lost in Translation', 2003],
  ['Eighth Grade', 2018],
  ['Sister Midnight', 2024],
  ['Romeo + Juliet', 1996],
  ['Amélie', 2001],
  ['The Virgin Suicides', 1999],
  ['Mean Girls', 2004], // not the 2024 musical
  ['When Harry Met Sally...', 1989],
  ['Shiva Baby', 2020],
  ['Ema', 2019],
  ['Tully', 2018],
  ['Anna Karenina', 2012], // Joe Wright / Keira Knightley
  ['Marie Antoinette', 2006],
  ['My Best Friend\'s Wedding', 1997],
  ['Pride & Prejudice', 2005],
  ['Uptown Girls', 2003],
  ['Vermiglio', 2024],
  ['She-Devil', 1989],
  ['Mermaids', 1990],
]

// Not tagged Horror on TMDB, but belong in "scary"/"horror"/"terrified" results.
const HORROR_EXTRA_TITLES: [string, number][] = [
  ['Watership Down', 1978],
]

// Documentary searches: hide these (they stay in the catalogue and other lists),
// and slot Lost Soul (the Dr. Moreau doc) in at #2.
const DOCUMENTARY_BLOCK_TITLES: [string, number][] = [
  ['Imagine: John Lennon', 1988],
  ['My Mom Jayne', 2025],
  ['The Secret Life of Brian', 2007],
]
const DOCUMENTARY_SECOND_TITLES: [string, number][] = [
  ['Lost Soul: The Doomed Journey of Richard Stanley\'s Island of Dr. Moreau', 2014],
]

export const isCalm = makeCuratedMatcher(CALM_TITLES)
export const isChaos = makeCuratedMatcher(CHAOS_TITLES)
export const isDark = makeCuratedMatcher(DARK_TITLES)
export const isStrange = makeCuratedMatcher(STRANGE_TITLES)
export const isSlowSad = makeCuratedMatcher(SLOW_SAD_TITLES)
export const isFeelSomething = makeCuratedMatcher(FEEL_SOMETHING_TITLES)
export const isLateNight = makeCuratedMatcher(LATE_NIGHT_TITLES)
export const isDreamcore = makeCuratedMatcher(DREAMCORE_TITLES)
export const isEighties = makeCuratedMatcher(EIGHTIES_TITLES)
export const isHiddenGems = makeCuratedMatcher(HIDDEN_GEMS_TITLES)
export const isUnseenClassic = makeCuratedMatcher(UNSEEN_CLASSICS_TITLES)
export const isGirlhood = makeCuratedMatcher(GIRLHOOD_TITLES)
export const isHorrorExtra = makeCuratedMatcher(HORROR_EXTRA_TITLES)
export const isDocumentaryBlock = makeCuratedMatcher(DOCUMENTARY_BLOCK_TITLES)
export const isDocumentarySecond = makeCuratedMatcher(DOCUMENTARY_SECOND_TITLES)
export const isSeventiesPin = makeCuratedMatcher(SEVENTIES_PIN_TITLES)
export const isSeventiesBlock = makeCuratedMatcher(SEVENTIES_BLOCK_TITLES)
export const isItalianPin = makeCuratedMatcher(ITALIAN_PIN_TITLES)
export const isItalianBlock = makeCuratedMatcher(ITALIAN_BLOCK_TITLES)
