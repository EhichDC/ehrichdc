import type { Preview } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { TooltipProvider } from '../src/components/ui/tooltip';
import { Toaster } from '../src/components/ui/toaster';
import '../src/styles/globals.css';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Hell oder Dunkel',
      toolbar: {
        title: 'Design',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Hell' },
          { value: 'dark', title: 'Dunkel' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, ctx) => {
      document.documentElement.dataset.theme = ctx.globals.theme ?? 'light';
      return (
        <MemoryRouter initialEntries={[ctx.parameters.route ?? '/']}>
          <TooltipProvider delayDuration={200}>
            <div style={{ padding: ctx.parameters.bare ? 0 : 32, minHeight: '100vh', boxSizing: 'border-box' }}>
              <Story />
            </div>
            <Toaster />
          </TooltipProvider>
        </MemoryRouter>
      );
    },
  ],
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true },
    backgrounds: { disable: true },
  },
};
export default preview;
