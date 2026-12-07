import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  framework: { name: '@storybook/react-vite', options: {} },
  core: { disableTelemetry: true },
  // Die App läuft unter /neu/, Storybook unter /
  viteFinal: async (cfg) => ({ ...cfg, base: '/' }),
};
export default config;
