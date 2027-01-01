import type { Meta, StoryObj } from "@storybook/react-vite";
import { CommandSearch } from "@/components/layout/CommandSearch";

const meta: Meta<typeof CommandSearch> = {
  title: "Layout/CommandSearch",
  component: CommandSearch,
};

export default meta;
type Story = StoryObj<typeof CommandSearch>;

export const Default: Story = {
  args: { initialOpen: true },
};

export const Loading: Story = {
  args: { initialOpen: true },
};

export const Empty: Story = {
  args: { initialOpen: false },
};

export const ErrorState: Story = {
  args: { initialOpen: true },
};
