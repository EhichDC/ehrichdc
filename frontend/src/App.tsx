import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useCurrentUser } from '@/api/hooks';
import { logout } from '@/api/client';
import { AppRail } from '@/components/app/app-rail';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ContactsPage } from '@/pages/contacts';
import { LoginPage } from '@/pages/login';

export function App() {
  const qc = useQueryClient();
  const { data: me, isLoading } = useCurrentUser();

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
  if (!me) return <LoginPage />;

  async function signOut() {
    await logout();
    qc.clear();
    qc.setQueryData(['whoami'], null);
  }

  return (
    <BrowserRouter basename="/neu">
      <TooltipProvider delayDuration={300}>
        <div className="flex h-full">
          <AppRail onLogout={signOut} />
          <Routes>
            <Route path="/kontakte/:id?" element={<ContactsPage />} />
            <Route path="*" element={<Navigate to="/kontakte" replace />} />
          </Routes>
        </div>
      </TooltipProvider>
    </BrowserRouter>
  );
}
