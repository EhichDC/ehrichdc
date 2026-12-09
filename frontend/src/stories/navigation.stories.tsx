import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppSidebar } from '@/components/app/app-sidebar';
import { accessFor, navFor, roleLabel } from '@/lib/access';
import { users } from './fixtures';

function SidebarDemo({ rolle, eingeklappt }: { rolle: keyof typeof users; eingeklappt: boolean }) {
  const me = users[rolle]!;
  const a = accessFor(me);
  return (
    <div className="flex h-screen">
      <AppSidebar key={`${rolle}-${eingeklappt}`} items={navFor(a)} userName={me.name} userContext={roleLabel(a)} onLogout={() => {}} defaultCollapsed={eingeklappt} />
      <div className="p-8 text-muted-foreground">
        Menü wie in der bisherigen Sidebar, je Rolle und Labor-Mitgliedschaft. Einträge mit ↗ öffnen das bisherige CRM oder eine Datei.
      </div>
    </div>
  );
}

const meta = {
  title: 'Muster/Seitenleiste',
  component: SidebarDemo,
  parameters: { bare: true, route: '/kontakte' },
  argTypes: { rolle: { control: 'select', options: Object.keys(users) } },
  args: { rolle: 'Admin', eingeklappt: false },
} satisfies Meta<typeof SidebarDemo>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Admin: Story = {};
export const Standardlabor: Story = { args: { rolle: 'Standardlabor (Inhaber)' } };
export const ZahnarztLabor: Story = { name: 'Zahnarzt-Labor', args: { rolle: 'Zahnarzt-Labor (Inhaber)' } };
export const ZahnarztCRM: Story = { name: 'Zahnarzt-CRM', args: { rolle: 'Zahnarzt-CRM' } };
export const Eingeklappt: Story = { args: { eingeklappt: true } };
