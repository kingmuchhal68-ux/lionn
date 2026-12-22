import type { User } from 'firebase/auth';
import { Lock, LogIn, LogOut, ShieldCheck, Volume2, VolumeX, X } from 'lucide-react';
import { formatPts } from '../data/initialData';
import type { BackendUserAccount } from '../lib/firestoreService';

interface WalletDrawerProps {
  open: boolean;
  authReady: boolean;
  authUser: User | null;
  account: BackendUserAccount | null;
  isAdmin: boolean;
  soundEnabled: boolean;
  authBusy: boolean;
  authError: string | null;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleSound: () => void;
  onGoDashboard: () => void;
  onGoAdmin: () => void;
}

export function WalletDrawer({
  open,
  authReady,
  authUser,
  account,
  isAdmin,
  soundEnabled,
  authBusy,
  authError,
  onClose,
  onSignIn,
  onSignOut,
  onToggleSound,
  onGoDashboard,
  onGoAdmin,
}: WalletDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l gold-hairline bg-[#0E0E11] text-[#F4F1EA]"
        aria-label="Account and Virtual Points Wallet"
      >
        <div className="flex items-center justify-between border-b gold-hairline px-6 py-5">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-wider text-[#E8C96A]">
              Demo Points Wallet
            </h2>
            <p className="mt-0.5 text-xs text-[#A39E93]">
              Admin-controlled backend balance · Zero real-money value
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border gold-hairline text-[#A39E93] hover:text-[#F4F1EA] cursor-pointer"
            aria-label="Close wallet drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {!authReady ? (
            <div className="border border-white/10 bg-[#141418] p-6 text-sm text-[#A39E93]">
              Checking authentication session...
            </div>
          ) : !authUser ? (
            <div className="border gold-hairline-strong bg-[#141418] p-6 space-y-4">
              <p className="font-display text-lg font-semibold text-[#F4F1EA]">
                Sign In to Access Your Account
              </p>
              <p className="text-xs leading-relaxed text-[#A39E93]">
                Sign in with Google to view your backend-stored fictional demo points balance and
                immutable transaction history. New accounts start at 0 demo points until credited
                by an authenticated administrator.
              </p>
              {authError && (
                <div className="border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {authError}
                </div>
              )}
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="gold-button flex w-full items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                {authBusy ? 'Signing In...' : 'Sign In with Google'}
              </button>
            </div>
          ) : (
            <>
              <div className="border gold-hairline-strong bg-[#141418] p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F4F1EA]">
                      {account?.displayName || authUser.displayName || 'Member'}
                    </p>
                    <p className="truncate text-xs text-[#A39E93]">{authUser.email}</p>
                  </div>
                  <span className="font-mono text-xs text-[#E8C96A] shrink-0">
                    {isAdmin ? 'Admin' : 'User'}
                  </span>
                </div>

                <div className="mt-5 border-t border-white/8 pt-4">
                  <p className="text-xs font-medium text-[#A39E93]">
                    Official Virtual Points Balance
                  </p>
                  <p className="mt-1.5 font-mono text-4xl font-semibold tabular-nums gold-text-gradient">
                    {formatPts(account?.balance ?? 0)}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/8 pt-4 text-xs">
                  <div>
                    <p className="text-[#A39E93]">Total Admin Credits</p>
                    <p className="mt-1 font-mono font-medium tabular-nums text-emerald-400">
                      +{formatPts(account?.totalAdded ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#A39E93]">Total Admin Deductions</p>
                    <p className="mt-1 font-mono font-medium tabular-nums text-rose-400">
                      -{formatPts(account?.totalDeducted ?? 0)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 border gold-hairline bg-[#16140F] p-4 text-xs leading-relaxed text-[#E8C96A]/90">
                <Lock className="h-4 w-4 shrink-0 text-[#D4AF37] mt-0.5" />
                <p>
                  This balance is read-only for members and enforced by backend security rules.
                  Only authenticated administrators can add or deduct fictional demo points.
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoDashboard();
                  }}
                  className="flex w-full items-center justify-center rounded-md border gold-hairline bg-[#141418] px-4 py-2.5 text-sm font-medium text-[#E8C96A] hover:bg-[#1C1C22] transition-colors cursor-pointer"
                >
                  Open Dashboard &amp; Ledger
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoAdmin();
                    }}
                    className="gold-button flex w-full items-center justify-center rounded-md px-4 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    Open Admin Points Console
                  </button>
                )}

                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex w-full items-center justify-center gap-2 rounded-md border border-white/10 bg-transparent px-4 py-2.5 text-sm font-medium text-[#A39E93] hover:bg-[#18181C] hover:text-[#F4F1EA] transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </>
          )}

          <div className="border-t border-white/8 pt-5">
            <button
              type="button"
              onClick={onToggleSound}
              className="flex w-full items-center justify-between rounded-md border border-white/10 bg-[#141418] px-4 py-3 text-sm text-[#F4F1EA] hover:bg-[#18181C] cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[#D4AF37]" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#A39E93]" />
                )}
                Arcade Sound Effects
              </span>
              <span className="font-mono text-xs text-[#A39E93]">
                {soundEnabled ? 'On' : 'Muted'}
              </span>
            </button>
          </div>

          <div className="flex items-start gap-3 border border-white/8 bg-[#121215] p-4 text-xs leading-relaxed text-[#A39E93]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#D4AF37] mt-0.5" />
            <p>
              LION EXCHANGE uses an admin-controlled virtual points wallet stored in Firebase
              Firestore with timestamps and audit logs. No cash deposits, no withdrawals, no
              payment gateway, and no cash prizes are ever supported.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
