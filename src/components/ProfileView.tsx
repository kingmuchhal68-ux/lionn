import type { User } from 'firebase/auth';
import { Lock, LogOut, Save, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatPts } from '../data/initialData';
import {
  formatFirestoreTime,
  updateUserProfile,
  type BackendUserAccount,
} from '../lib/firestoreService';

interface ProfileViewProps {
  authUser: User;
  account: BackendUserAccount;
  isAdmin: boolean;
  onAccountUpdated: (next: BackendUserAccount) => void;
  onSignOut: () => void;
  onGoAdmin: () => void;
}

export function ProfileView({
  authUser,
  account,
  isAdmin,
  onAccountUpdated,
  onSignOut,
  onGoAdmin,
}: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(account.displayName);
  const [photoURL, setPhotoURL] = useState(account.photoURL);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDisplayName(account.displayName);
    setPhotoURL(account.photoURL);
  }, [account.displayName, account.photoURL]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      const updated = await updateUserProfile({
        uid: authUser.uid,
        displayName,
        photoURL,
      });
      onAccountUpdated(updated);
      setMsg({ kind: 'ok', text: 'Profile saved to the database.' });
    } catch (err) {
      setMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to save profile changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Editable Profile Form */}
      <form
        onSubmit={handleSave}
        className="border gold-hairline-strong bg-[#121215] p-6 space-y-5 lg:col-span-7"
      >
        <div className="flex items-center gap-4 border-b border-white/10 pb-5">
          {account.photoURL && account.photoURL.startsWith('https://') ? (
            <img
              src={account.photoURL}
              alt={account.displayName}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-full object-cover border gold-hairline-strong"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full border gold-hairline-strong bg-[#18181D] text-[#D4AF37]">
              <UserIcon className="h-6 w-6" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl font-semibold text-[#F4F1EA]">
              {account.displayName}
            </h2>
            <p className="truncate text-xs text-[#A39E93]">
              {account.email} · {isAdmin ? 'Administrator' : 'Standard Member'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="profile-username" className="block text-xs text-[#A39E93]">
              Display Username
            </label>
            <input
              id="profile-username"
              type="text"
              minLength={2}
              maxLength={80}
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-white/12 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F4F1EA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="profile-avatar" className="block text-xs text-[#A39E93]">
              Avatar URL (Optional)
            </label>
            <input
              id="profile-avatar"
              type="url"
              maxLength={500}
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-md border border-white/12 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder-[#A39E93]/50 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <p className="text-xs text-[#A39E93]">Verified Email</p>
            <p className="mt-1 font-mono text-xs text-[#F4F1EA] break-all">{account.email}</p>
          </div>
          <div>
            <p className="text-xs text-[#A39E93]">Account ID (UID)</p>
            <p className="mt-1 font-mono text-xs text-[#A39E93] break-all">{account.uid}</p>
          </div>
          <div>
            <p className="text-xs text-[#A39E93]">Registered On</p>
            <p className="mt-1 font-mono text-xs text-[#F4F1EA]">
              {formatFirestoreTime(account.createdAt)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A39E93]">Last Updated</p>
            <p className="mt-1 font-mono text-xs text-[#F4F1EA]">
              {formatFirestoreTime(account.updatedAt)}
            </p>
          </div>
        </div>

        {msg && (
          <div
            className={`border px-3.5 py-2.5 text-xs ${
              msg.kind === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            }`}
          >
            {msg.text}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="gold-button inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-transparent px-4 py-2.5 text-xs font-medium text-[#A39E93] hover:text-[#F4F1EA] hover:bg-[#18181D] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Log Out
          </button>
        </div>
      </form>

      {/* Read-Only Account Security & RBAC Permissions */}
      <aside className="space-y-5 lg:col-span-5">
        <div className="border border-white/10 bg-[#121215] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#E8C96A]">
            <Lock className="h-4 w-4" />
            <h3 className="font-display text-base font-medium">Read-Only Points Summary</h3>
          </div>
          <p className="font-mono text-3xl font-semibold tabular-nums gold-text-gradient">
            {formatPts(account.balance)}{' '}
            <span className="text-xs font-sans font-normal text-[#A39E93]">demo pts</span>
          </p>
          <div className="grid grid-cols-2 gap-3 border-t border-white/8 pt-3 text-xs">
            <div>
              <p className="text-[#A39E93]">Role</p>
              <p className="mt-0.5 font-mono font-semibold text-[#E8C96A]">
                {account.role.toUpperCase()}
              </p>
            </div>
            <div>
              <p className="text-[#A39E93]">Status</p>
              <p
                className={`mt-0.5 font-mono font-semibold ${
                  account.status === 'active' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {account.status.toUpperCase()}
              </p>
            </div>
            <div>
              <p className="text-[#A39E93]">Total Credited</p>
              <p className="mt-0.5 font-mono tabular-nums text-emerald-400">
                +{formatPts(account.totalAdded)}
              </p>
            </div>
            <div>
              <p className="text-[#A39E93]">Total Deducted</p>
              <p className="mt-0.5 font-mono tabular-nums text-rose-400">
                -{formatPts(account.totalDeducted)}
              </p>
            </div>
          </div>
        </div>

        <div className="border border-white/10 bg-[#121215] p-6 space-y-3 text-xs leading-relaxed text-[#A39E93]">
          <div className="flex items-center gap-2 text-[#F4F1EA]">
            <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
            <h3 className="font-display text-sm font-medium">Role-Based Access Rules</h3>
          </div>
          <p>
            Members can edit only their display username and avatar URL. Balance, role, status,
            and transaction history are protected by backend security rules and cannot be altered
            by user accounts.
          </p>
          <p>
            Only verified administrators can add or deduct fictional demo points, and every admin
            change is stored with a server timestamp inside the immutable audit log.
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={onGoAdmin}
              className="mt-2 gold-button w-full rounded-md py-2 text-xs font-semibold cursor-pointer"
            >
              Open Admin User Management
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
