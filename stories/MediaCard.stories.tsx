import type { Meta, StoryObj } from "@storybook/react-vite";
import { MediaCard } from "@/components/media/MediaCard";
import type { MediaItem } from "@/types/media";

const sampleItem: MediaItem = {
  key: "movie:438631",
  id: 438631,
  mediaType: "movie",
  title: "Dune",
  overview:
    "Paul Atreides, a brilliant and gifted young man born into a great destiny beyond his understanding, must travel to the most dangerous planet in the universe.",
  posterUrl: "https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg",
  backdropUrl:
    "https://image.tmdb.org/t/p/w1280/jYEW5xZkZk2WTrdbMGAPFuBqbDc.jpg",
  rating: 7.8,
  year: "2021",
  genres: ["Sci-Fi", "Adventure"],
  badge: "New release",
};

const meta: Meta<typeof MediaCard> = {
  title: "Media/MediaCard",
  component: MediaCard,
  decorators: [
    (Story) => (
      <div className="w-48 bg-[#09090B] p-4">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof MediaCard>;

export const Default: Story = {
  args: { item: sampleItem },
};

export const Loading: Story = {
  args: { loading: true },
};

export const Empty: Story = {
  args: { item: undefined },
};

export const ErrorState: Story = {
  args: { error: true },
};
