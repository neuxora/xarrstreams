import type { Meta, StoryObj } from "@storybook/react-vite";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import type { MediaItem } from "@/types/media";

const sampleItems: MediaItem[] = Array.from({ length: 10 }).map((_, idx) => ({
  key: `movie:${438631 + idx}`,
  id: 438631 + idx,
  mediaType: "movie",
  title: `Featured Title ${idx + 1}`,
  overview: "Editorial streaming shelf item.",
  posterUrl: "/icon-512.png",
  backdropUrl: "/logo-full.jpg",
  rating: 8.2,
  year: "2026",
  genres: ["Drama", "Sci-Fi"],
  badge: idx === 0 ? "New release" : undefined,
}));

const meta: Meta<typeof MediaCarousel> = {
  title: "Home/MediaCarousel",
  component: MediaCarousel,
};

export default meta;
type Story = StoryObj<typeof MediaCarousel>;

export const Default: Story = {
  args: {
    title: "Top 10 Today",
    items: sampleItems,
    variant: "top10",
  },
};

export const Loading: Story = {
  args: {
    title: "Trending now",
    items: [],
    loading: true,
  },
};

export const Empty: Story = {
  args: {
    title: "Trending now",
    items: [],
  },
};

export const ErrorState: Story = {
  args: {
    title: "Trending now",
    items: [],
    error: true,
  },
};
