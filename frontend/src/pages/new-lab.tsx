import { Link } from 'react-router';
import { AuthShell } from '@/components/app/auth-shell';
import { NewLabForm } from '@/components/app/new-lab-form';

/** Öffentliche Registrierung als EDC-Kunde (`/neu/neues-labor`, ersetzt das Blade-Formular `/neues-labor`). */
export function NewLabPage() {
  return (
    <AuthShell title="Labor registrieren" description="Legen Sie den Zugang für Ihr Labor an. Danach sind Sie gleich angemeldet.">
      <NewLabForm
        // Der Server meldet das neue Labor an; volle Navigation, damit die App den neuen Nutzer lädt.
        onCreated={({ signedInAsLab }) => window.location.assign(signedInAsLab ? '/neu/profil' : '/neu/')}
        footer={
          <p className="text-center text-[13px] text-muted-foreground">
            Schon registriert?{' '}
            <Link to="/" className="text-primary-dark hover:underline">
              Anmelden
            </Link>
          </p>
        }
      />
    </AuthShell>
  );
}
