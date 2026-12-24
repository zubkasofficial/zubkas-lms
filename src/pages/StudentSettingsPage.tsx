import { useAuth } from '@/context/AuthContext';
import AccountSecurity from '@/components/AccountSecurity';

export default function StudentSettingsPage() {
  const { profile } = useAuth();

  return (
    <div className="pb-0">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          {profile?.full_name ? `${profile.full_name} · ` : ''}Manage your account and security.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AccountSecurity />
      </div>
    </div>
  );
}
