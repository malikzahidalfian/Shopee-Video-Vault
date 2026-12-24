import { useState, useEffect } from 'react';
import { X, Store, Loader2, Mail, Lock, AlertCircle, UserCheck } from 'lucide-react';
import { ACCOUNT_COLORS } from '../lib/format';
import { useBackButton } from '../lib/useBackButton';

export default function AccountModal({ open, initialAccount, onClose, onSave }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [operatorEmail, setOperatorEmail] = useState('');
  const [operatorPassword, setOperatorPassword] = useState('');
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useBackButton(open && !saving, onClose);

  useEffect(() => {
    if (open) {
      setName(initialAccount?.name || '');
      setUsername(initialAccount?.username || '');
      setOperatorEmail(initialAccount?.operator_email || '');
      setOperatorPassword('');
      setColor(initialAccount?.color || ACCOUNT_COLORS[0]);
      setError('');
    }
  }, [open, initialAccount]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim()) return;

    const cleanEmail = operatorEmail.trim().toLowerCase();
    const isNewEmail = cleanEmail && cleanEmail !== (initialAccount?.operator_email || '').toLowerCase();

    if (cleanEmail && operatorPassword && operatorPassword.length < 6) {
      setError('Password operator minimal 6 karakter.');
      return;
    }

    if (isNewEmail && !operatorPassword) {
      setError('Isi Password Operator (min. 6 karakter) untuk membuat akun login operator ini.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: initialAccount?.id,
        name: name.trim(),
        username: username.trim().replace(/^@/, ''),
        operator_email: cleanEmail,
        operator_password: operatorPassword,
        color,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan akun.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full my-6 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-[#ee4d2d]" />
            <h2 className="font-bold text-slate-900">
              {initialAccount ? 'Edit Akun Shopee' : 'Tambah Akun Shopee'}
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Akun / Toko Shopee <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Toko Fashion Wanita / Akun Affiliate 1"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-[#ee4d2d] focus:ring-2 focus:ring-orange-100 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Username Shopee (Opsional)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                @
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username_shopee"
                className="w-full pl-8 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-[#ee4d2d] focus:ring-2 focus:ring-orange-100 outline-none"
              />
            </div>
          </div>

          {/* Pengaturan Login Operator Langsung dari Admin */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>Atur Login Operator Akun Ini (Opsional)</span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Email Login Operator
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={operatorEmail}
                  onChange={(e) => setOperatorEmail(e.target.value)}
                  placeholder="misal: operator1@toko.com"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#ee4d2d] outline-none"
                />
              </div>
            </div>

            {operatorEmail.trim() && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Password Operator{' '}
                  {initialAccount?.operator_email === operatorEmail.trim().toLowerCase()
                    ? '(kosongkan jika tidak membuat akun baru)'
                    : '(min. 6 karakter)'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={operatorPassword}
                    onChange={(e) => setOperatorPassword(e.target.value)}
                    placeholder="Contoh: shopee123"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#ee4d2d] outline-none"
                  />
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Setelah disimpan, staf tinggal buka web ini dan klik <strong>Masuk</strong> pakai
              email & password di atas — hanya akun ini saja yang akan muncul.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Warna Label Akun
            </label>
            <div className="flex items-center gap-2.5 flex-wrap">
              {ACCOUNT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                    color === c ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Pilih warna ${c}`}
                />
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#ee4d2d] hover:bg-[#d73d1f] text-white text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {initialAccount ? 'Simpan Perubahan' : 'Simpan Akun'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
