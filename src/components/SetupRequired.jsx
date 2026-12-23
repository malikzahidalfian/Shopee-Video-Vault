import { Database, KeyRound, Terminal, CheckCircle2 } from 'lucide-react';

export default function SetupRequired() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-slate-100 flex items-center justify-center p-4">
      <div className="max-w-xl w-full bg-white rounded-2xl shadow-xl border border-slate-200/80 p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-[#ee4d2d] text-white flex items-center justify-center shadow-sm">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Hubungkan ke Supabase</h1>
            <p className="text-sm text-slate-500">Langkah cepat agar aplikasi siap dipakai online</p>
          </div>
        </div>

        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          File <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-xs">.env</code>{' '}
          belum berisi kredensial Supabase. Ikuti 3 langkah berikut (100% gratis):
        </p>

        <ol className="space-y-4 text-sm text-slate-700">
          <li className="flex gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="w-6 h-6 rounded-full bg-[#ee4d2d] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <div>
              <p className="font-semibold text-slate-900">Buat Project di Supabase & Jalankan SQL</p>
              <p className="text-slate-600 mt-0.5">
                Buka <strong>supabase.com</strong> → buat project baru → masuk ke <strong>SQL Editor</strong> →
                salin & jalankan seluruh isi file{' '}
                <code className="px-1 py-0.5 rounded bg-white border border-slate-200 text-xs font-mono">
                  supabase/schema.sql
                </code>
                .
              </p>
            </div>
          </li>

          <li className="flex gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="w-6 h-6 rounded-full bg-[#ee4d2d] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <div>
              <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-[#ee4d2d]" />
                Isi File .env
              </p>
              <p className="text-slate-600 mt-0.5">
                Salin <code className="font-mono text-xs bg-white px-1 py-0.5 rounded border">.env.example</code>{' '}
                menjadi <code className="font-mono text-xs bg-white px-1 py-0.5 rounded border">.env</code>, lalu isi{' '}
                <strong>Project URL</strong> dan <strong>anon public key</strong> dari menu{' '}
                <em>Project Settings → API</em>.
              </p>
            </div>
          </li>

          <li className="flex gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="w-6 h-6 rounded-full bg-[#ee4d2d] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              3
            </span>
            <div>
              <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-[#ee4d2d]" />
                Restart Server Dev
              </p>
              <p className="text-slate-600 mt-0.5">
                Jalankan ulang <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border">npm run dev</code>{' '}
                lalu muat ulang halaman ini.
              </p>
            </div>
          </li>
        </ol>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Panduan lengkap deploy online gratis ke Vercel juga tersedia di file README.md.</span>
        </div>
      </div>
    </div>
  );
}
