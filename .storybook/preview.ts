import type { Preview } from "@storybook/nextjs";
import "../src/app/globals.css";

const preview: Preview = {
  parameters: {
    backgrounds: {
      default: "xarrstreams-dark",
      values: [
        { name: "xarrstreams-dark", value: "#09090B" },
        { name: "xarrstreams-surface", value: "#121215" },
      ],
    },
    nextjs: {
      appDirectory: true,
    },
  },
};

export default preview;
