export interface NetworkHub {
  slug: string;
  name: string;
  badge: string;
  tagline: string;
  accent: string;
  watchProvider?: string;
  withNetworks?: string;
  withCompanies?: string;
  supportMovies: boolean;
  supportTv: boolean;
}

export const NETWORK_HUBS: NetworkHub[] = [
  {
    slug: "netflix",
    name: "Netflix",
    badge: "Streaming",
    tagline: "Original films & binge-worthy series",
    accent: "#E50914",
    watchProvider: "8",
    supportMovies: true,
    supportTv: true,
  },
  {
    slug: "hbo",
    name: "HBO",
    badge: "Prestige TV",
    tagline: "Award-winning drama & prestige cinema",
    accent: "#A855F7",
    withNetworks: "49",
    watchProvider: "1899",
    supportMovies: true,
    supportTv: true,
  },
  {
    slug: "apple-tv",
    name: "Apple TV+",
    badge: "Originals",
    tagline: "Cinematic sci-fi, thrillers & acclaimed originals",
    accent: "#FAFAFA",
    withNetworks: "2552",
    watchProvider: "350",
    supportMovies: true,
    supportTv: true,
  },
  {
    slug: "disney-plus",
    name: "Disney+",
    badge: "Studios",
    tagline: "Pixar, Marvel, Star Wars & family classics",
    accent: "#38BDF8",
    watchProvider: "337",
    supportMovies: true,
    supportTv: true,
  },
  {
    slug: "a24",
    name: "A24",
    badge: "Indie Studio",
    tagline: "Bold auteur cinema & modern cult classics",
    accent: "#F7F4EF",
    withCompanies: "41077",
    supportMovies: true,
    supportTv: true,
  },
  {
    slug: "studio-ghibli",
    name: "Studio Ghibli",
    badge: "Animation",
    tagline: "Timeless hand-drawn animated masterpieces",
    accent: "#34D399",
    withCompanies: "10342",
    supportMovies: true,
    supportTv: false,
  },
  {
    slug: "prime-video",
    name: "Prime Video",
    badge: "Streaming",
    tagline: "Blockbuster originals & acclaimed series",
    accent: "#00A8E1",
    watchProvider: "9",
    withNetworks: "1024",
    supportMovies: true,
    supportTv: true,
  },
  {
    slug: "paramount-plus",
    name: "Paramount+",
    badge: "Streaming",
    tagline: "Iconic franchises, sci-fi & CBS originals",
    accent: "#0064FF",
    watchProvider: "531",
    withNetworks: "4330",
    supportMovies: true,
    supportTv: true,
  },
  {
    slug: "crunchyroll",
    name: "Crunchyroll",
    badge: "Anime",
    tagline: "Top anime series & theatrical films",
    accent: "#F47521",
    watchProvider: "283",
    supportMovies: true,
    supportTv: true,
  },
  {
    slug: "marvel-studios",
    name: "Marvel Studios",
    badge: "Franchise",
    tagline: "The Marvel Cinematic Universe films & series",
    accent: "#ED1D24",
    withCompanies: "420",
    supportMovies: true,
    supportTv: true,
  },
  {
    slug: "pixar",
    name: "Pixar",
    badge: "Animation",
    tagline: "Beloved animated features & shorts",
    accent: "#38BDF8",
    withCompanies: "3",
    supportMovies: true,
    supportTv: true,
  },
  {
    slug: "warner-bros",
    name: "Warner Bros.",
    badge: "Studio",
    tagline: "Century-defining cinema & blockbuster sagas",
    accent: "#60A5FA",
    withCompanies: "174",
    supportMovies: true,
    supportTv: true,
  },
];

export const PRIMARY_HUB_COUNT = 6;

export function getNetworkHubBySlug(slug: string): NetworkHub | undefined {
  return NETWORK_HUBS.find((hub) => hub.slug === slug);
}
