import type { Meta, StoryObj } from "@storybook/react-vite";
import { DownloadModal } from "@/components/player/DownloadModal";

const meta: Meta<typeof DownloadModal> = {
  title: "Player/DownloadModal",
  component: DownloadModal,
};

export default meta;
type Story = StoryObj<typeof DownloadModal>;

export const Default: Story = {
  args: {
    open: true,
    onOpenChange: () => {},
    mediaType: "movie",
    id: 438631,
    title: "Dune",
  },
};

export const Loading: Story = {
  args: {
    open: true,
    onOpenChange: () => {},
    mediaType: "movie",
    id: 438631,
    title: "Dune",
    loading: true,
  },
};

export const Empty: Story = {
  args: {
    open: false,
    onOpenChange: () => {},
    mediaType: "movie",
    id: 438631,
    title: "Dune",
  },
};

export const ErrorState: Story = {
  args: {
    open: true,
    onOpenChange: () => {},
    mediaType: "anime",
    id: 16498,
    episode: 1,
    title: "Attack on Titan",
    error: true,
  },
};
