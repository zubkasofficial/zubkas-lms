import { AlertTriangle, RefreshCw } from 'lucide-react';
import Footer from '@/components/Footer';

export default function ConfigError() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-100">
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
            <AlertTriangle className="h-6 w-6 text-amber-600" />
          </span>
          <h1 className="text-lg font-bold text-gray-900">
            Setup incomplete
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            The app is not connected to its backend yet. The connection details
            (Supabase URL and anon key) are missing. Add them to the{' '}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-700">
              .env
            </code>{' '}
            file as{' '}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-700">
              VITE_SUPABASE_URL
            </code>{' '}
            and{' '}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-700">
              VITE_SUPABASE_ANON_KEY
            </code>
            , then reload the page.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      </div>
      <Footer />
    </div>
  );
}
