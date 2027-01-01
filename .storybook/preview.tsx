import type { Preview } from "@storybook/react-vite";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import "../tanstack/styles.css";

const preview: Preview = {
  decorators: [
    (Story) => {
      const routeTree = createRootRoute({ component: () => <Story /> });
      return <RouterProvider router={createRouter({ routeTree, history: createMemoryHistory() })} />;
    },
  ],
  parameters: {
    backgrounds: {
      default: "xarrstreams-dark",
      values: [
        { name: "xarrstreams-dark", value: "#09090B" },
        { name: "xarrstreams-surface", value: "#121215" },
      ],
    },
  },
};

export default preview;
