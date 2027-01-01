import type { Meta, StoryObj } from "@storybook/react-vite";
import { HeroBanner } from "@/components/home/HeroBanner";
import type { MediaItem } from "@/types/media";

const sampleItems: MediaItem[] = [
  {
    key: "movie:438631",
    id: 438631,
    mediaType: "movie",
    title: "Dune",
    overview:
      "A mythic and emotionally charged hero's journey, Dune tells the story of Paul Atreides.",
    posterUrl: null,
    backdropUrl: "/logo-full.jpg",
    rating: 7.8,
    year: "2021",
    genres: ["Sci-Fi", "Adventure"],
  },
  {
    key: "anime:16498",
    id: 16498,
    mediaType: "anime",
    title: "Attack on Titan",
    overview:
      "Several hundred years ago, humans were nearly exterminated by Titans.",
    posterUrl: null,
    backdropUrl: "/logo-full.jpg",
    rating: 8.5,
    year: "2013",
    genres: ["Action", "Drama"],
    studio: "Wit Studio",
  },
];

const meta: Meta<typeof HeroBanner> = {
  title: "Home/HeroBanner",
  component: HeroBanner,
};

export default meta;
type Story = StoryObj<typeof HeroBanner>;

export const Default: Story = {
  args: { items: sampleItems },
};

export const Loading: Story = {
  args: { items: [], loading: true },
};

export const Empty: Story = {
  args: { items: [] },
};

export const ErrorState: Story = {
  args: { items: [], error: true },
};
