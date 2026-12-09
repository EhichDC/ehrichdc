import { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useCurrentUser } from '@/api/hooks';
import { accessFor, navFor, roleLabel } from '@/lib/access';
import { logout } from '@/api/client';
import { AppSidebar } from '@/components/app/app-sidebar';
import { AdminReturnBar } from '@/components/app/admin-return-bar';
import { CommandPalette, useCommandPaletteHotkey } from '@/components/app/command-palette';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/toaster';
import { ContactsPage } from '@/pages/contacts';
import { DatesPage } from '@/pages/dates';
import { OverviewPage } from '@/pages/overview';
import { StatsPage } from '@/pages/stats';
import { DownloadsPage, GuidePage, PartnerPage } from '@/pages/material';
import { LinksPage } from '@/pages/links';
import { TodoTemplatesPage } from '@/pages/todo-templates';
import { ZipCodesPage } from '@/pages/zip-codes';
import { ToolsPage } from '@/pages/tools';
import { LabsPage } from '@/pages/labs';
import { LabDetailPage } from '@/pages/lab-detail';
import { LabSettingsPage } from '@/pages/lab-settings';
import { LabUsersPage } from '@/pages/lab-users';
import { DentistsPage } from '@/pages/dentists';
import { UsersPage } from '@/pages/users';
import { EmailTemplatesPage } from '@/pages/email-templates';
import { SystemSettingsPage } from '@/pages/system-settings';
import { ActivityLogPage } from '@/pages/activity-log';
import { LabMapPage } from '@/pages/lab-map';
import { NewLabPage } from '@/pages/new-lab';
import { LoginPage } from '@/pages/login';
import { ForgotPasswordPage, ResetPasswordPage } from '@/pages/password';
import { HomePage } from '@/pages/home';

export function App() {
  const qc = useQueryClient();
  const { data: me, isLoading } = useCurrentUser();
  const access = useMemo(() => (me ? accessFor(me) : null), [me]);
  const nav = useMemo(() => (access ? navFor(access) : []), [access]);
  const [palette, setPalette] = useState(false);
  useCommandPaletteHotkey(setPalette);

  // Abgelaufene Session (401/419 aus der API) -> zurück zum Login
  useEffect(() => {
    const onUnauth = () => qc.setQueryData(['whoami'], null);
    window.addEventListener('edc:unauthenticated', onUnauth);
    return () => window.removeEventListener('edc:unauthenticated', onUnauth);
  }, [qc]);

  if (isLoading) {
    return (
      <div className="grid h-full place-items-center text-muted-foreground">
        <Loader2 className="size-5 animate-spin" aria-label="Lädt" />
      </div>
    );
  }
  if (!me || !access) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/passwort-vergessen" element={<ForgotPasswordPage />} />
          <Route path="/passwort-neu/:token" element={<ResetPasswordPage />} />
          <Route path="/neues-labor" element={<NewLabPage />} />
          <Route path="*" element={<LoginPage />} />
        </Routes>
      </BrowserRouter>
    );
  }

  const has = (id: string) => nav.some((i) => i.id === id && i.to);
  // Startpunkt: erster neu gebauter Bereich, sonst Übersicht der Bereiche im bisherigen CRM.
  const home = nav.find((i) => i.to)?.to ?? '/start';

  // Voller Neuladen statt Cache leeren: räumt alle Daten des alten Nutzers weg und zeigt sicher den Login.
  async function signOut() {
    await logout();
    window.location.assign('/');
  }

  return (
    <BrowserRouter>
      <TooltipProvider delayDuration={300}>
        <div className="flex h-full flex-col">
          {me.admin_return ? <AdminReturnBar adminId={me.admin_return} name={me.name} context={roleLabel(access)} /> : null}
          <div className="flex min-h-0 flex-1">
            <AppSidebar items={nav} userName={me.name} userContext={roleLabel(access)} onLogout={signOut} onSearch={() => setPalette(true)} />
            <Routes>
              {has('contacts') && <Route path="/kontakte/:id?" element={<ContactsPage />} />}
              {has('dentists') && <Route path="/zahnaerzte/:id?" element={<DentistsPage />} />}
              {has('dates') && <Route path="/termine/:id?" element={<DatesPage />} />}
              {has('dentistDates') && <Route path="/zahnarzt-termine/:id?" element={<DatesPage key="dentist" kind="dentist" />} />}
              {has('overview') && <Route path="/uebersicht" element={<OverviewPage nav={nav} name={me.name} />} />}
              {/* Admin: im alten Menü nicht verlinkt, aber erreichbar (mit Labor-Filter) */}
              {(has('stats') || access.isAdmin) && <Route path="/statistik" element={<StatsPage />} />}
              {has('dentistStats') && <Route path="/zahnarzt-statistik" element={<StatsPage key="dentist" kind="dentist" />} />}
              {has('guide') && <Route path="/guide" element={<GuidePage />} />}
              {has('downloads') && <Route path="/downloads-material" element={<DownloadsPage />} />}
              {has('partner') && <Route path="/partner" element={<PartnerPage />} />}
              {has('links') && <Route path="/links" element={<LinksPage />} />}
              {has('todo') && <Route path="/todo-vorlagen" element={<TodoTemplatesPage />} />}
              {has('zip') && <Route path="/postleitzahlen" element={<ZipCodesPage />} />}
              {has('tools') && <Route path="/tools" element={<ToolsPage nav={nav} />} />}
              {has('labs') && <Route path="/labore" element={<LabsPage />} />}
              {has('labs') && <Route path="/labore/:id" element={<LabDetailPage mode="staff" />} />}
              {has('labProfile') && <Route path="/profil" element={<LabDetailPage mode="self" />} />}
              {/* Alte Links aufs eigene Labor (/app/labore/:id) landen für Labor-Rollen im Profil */}
              {!has('labs') && has('labProfile') && <Route path="/labore/:id" element={<Navigate to="/profil" replace />} />}
              {has('labSettings') && <Route path="/termin-einstellungen" element={<LabSettingsPage />} />}
              {has('labUsers') && <Route path="/laborbenutzer" element={<LabUsersPage />} />}
              {has('users') && <Route path="/nutzer/:id?" element={<UsersPage />} />}
              {has('mails') && <Route path="/email-vorlagen/:id?" element={<EmailTemplatesPage />} />}
              {has('settings') && <Route path="/einstellungen" element={<SystemSettingsPage />} />}
              {has('logs') && <Route path="/protokoll" element={<ActivityLogPage />} />}
              {has('map') && <Route path="/karte" element={<LabMapPage />} />}
              {/* Registrierungslink angemeldet geöffnet: Team bekommt den Dialog in der Laborliste */}
              <Route path="/neues-labor" element={<Navigate to={has('labs') ? '/labore?neu=1' : home} replace />} />
              <Route path="/start" element={<HomePage items={nav} name={me.name} />} />
              <Route path="*" element={<Navigate to={home} replace />} />
            </Routes>
          </div>
        </div>
        <CommandPalette open={palette} onOpenChange={setPalette} nav={nav} access={access} onLogout={signOut} />
        <Toaster />
      </TooltipProvider>
    </BrowserRouter>
  );
}
