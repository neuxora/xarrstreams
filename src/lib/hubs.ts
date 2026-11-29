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
];

export function getNetworkHubBySlug(slug: string): NetworkHub | undefined {
  return NETWORK_HUBS.find((hub) => hub.slug === slug);
}
