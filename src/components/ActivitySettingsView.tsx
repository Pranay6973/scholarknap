import { Activity, Download, LogOut, ShieldCheck, Trash2, User } from 'lucide-react';
import HoldButton from '@/components/reactbits/HoldButton';
import SpecularButton from '@/components/reactbits/SpecularButton';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import { getWorkspaceStorageBytes, PBKDF2_ITERATIONS, type AuthSession, type UserWorkspace } from '@/lib/auth';
import { downloadTextFile } from '@/lib/format';
import { useTheme } from '@/lib/theme';

interface ActivitySettingsViewProps {
  session: AuthSession;
  workspace: UserWorkspace;
  onClearActivity: () => void;
  onResetWorkspace: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
  onNotify: (title: string, desc: string) => void;
}

export function ActivitySettingsView({
  session,
  workspace,
  onClearActivity,
  onResetWorkspace,
  onSignOut,
  onDeleteAccount,
  onNotify,
}: ActivitySettingsViewProps) {
  const { theme, isDark } = useTheme();

  function exportBackup() {
    const safe = {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      notice: 'Plaintext JSON backup (excludes password hash/salt). Store securely.',
      account: { fullName: session.fullName, email: session.email },
      workspace,
    };
    downloadTextFile('scholarknap-backup.json', JSON.stringify(safe, null, 2));
    onNotify('Backup downloaded', 'Saved scholarknap-backup.json (excludes credentials).');
  }

  const storageKb = (getWorkspaceStorageBytes(session.userId) / 1024).toFixed(1);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Real Activity Log (empty until user takes actions) */}
      <SpotlightCard theme={theme} className="sk-panel xl:col-span-7 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-300">
              <Activity className="w-3.5 h-3.5" />
              Real Activity Log
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              Your Workspace Timeline
            </h2>
          </div>
          {workspace.activity.length > 0 && (
            <button
              type="button"
              onClick={onClearActivity}
              className="text-xs font-medium text-slate-500 hover:text-rose-500 cursor-pointer"
            >
              Clear log
            </button>
          )}
        </div>

        {workspace.activity.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No activity recorded yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Your real actions — running live GradBuddy plans, adding scholarships, saving offers, or generating appeal letters — will appear here as you use ScholarKnap.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200/80 dark:divide-slate-800/80 max-h-[460px] overflow-y-auto pr-1">
            {workspace.activity.map((item) => (
              <li key={item.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-slate-900 dark:text-white">{item.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{item.detail}</div>
                </div>
                <time className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                  {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </SpotlightCard>

      {/* Account & Privacy Controls */}
      <div className="xl:col-span-5 space-y-5">
        <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-6 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-sky-600 dark:text-sky-300">
            <User className="w-3.5 h-3.5" />
            Account Details
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between gap-2 py-2 border-b border-slate-200/80 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Name</span>
              <span className="font-medium text-slate-900 dark:text-white">{session.fullName}</span>
            </div>
            <div className="flex justify-between gap-2 py-2 border-b border-slate-200/80 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Email</span>
              <span className="font-mono text-xs text-slate-900 dark:text-white">{session.email}</span>
            </div>
            <div className="flex justify-between gap-2 py-2">
              <span className="text-slate-500 dark:text-slate-400">Tracked Scholarships</span>
              <span className="font-mono text-teal-600 dark:text-teal-300 font-semibold tabular-nums">
                {workspace.scholarships.length}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-2">
              <span className="text-slate-500 dark:text-slate-400">Saved Offers</span>
              <span className="font-mono text-sky-600 dark:text-sky-300 font-semibold tabular-nums">
                {workspace.offers.length} / 4
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <SpecularButton
              size="sm"
              tint={isDark ? '#38bdf8' : '#0284c7'}
              tintOpacity={isDark ? 0.25 : 0.92}
              textColor="#ffffff"
              onClick={exportBackup}
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON Backup
            </SpecularButton>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </SpotlightCard>

        <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-6 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            Local Security &amp; Data Audit
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2 py-1.5 border-b border-dashed border-stone-200 dark:border-slate-800">
              <span className="text-stone-500 dark:text-slate-400">Password KDF</span>
              <span className="font-mono text-stone-900 dark:text-slate-100">PBKDF2-SHA256 ({PBKDF2_ITERATIONS.toLocaleString()} iter.)</span>
            </div>
            <div className="flex justify-between gap-2 py-1.5 border-b border-dashed border-stone-200 dark:border-slate-800">
              <span className="text-stone-500 dark:text-slate-400">Workspace Storage</span>
              <span className="font-mono text-stone-900 dark:text-slate-100 tabular-nums">{storageKb} KB local</span>
            </div>
            <div className="flex justify-between gap-2 py-1.5 border-b border-dashed border-stone-200 dark:border-slate-800">
              <span className="text-stone-500 dark:text-slate-400">Credential Exposure</span>
              <span className="font-mono text-emerald-700 dark:text-emerald-400">0 hashes/salts exported</span>
            </div>
            <div className="flex justify-between gap-2 py-1.5">
              <span className="text-stone-500 dark:text-slate-400">Central Admin DB</span>
              <span className="font-mono text-stone-900 dark:text-slate-100">None (by design)</span>
            </div>
          </div>
          <p className="text-[11px] text-stone-500 dark:text-slate-400 leading-relaxed">
            No centralized admin route exists — eliminating server-side breach and privilege-escalation risk while keeping student financial records strictly on your device.
          </p>
        </SpotlightCard>

        <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-6 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-rose-600 dark:text-rose-300">
            <Trash2 className="w-3.5 h-3.5" />
            Data Management
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            You own 100% of your data. Hold either button to confirm permanent removal from this device.
          </p>
          <div className="flex flex-wrap gap-3">
            <HoldButton
              size="sm"
              holdTime={900}
              backgroundColor={isDark ? 'rgba(245, 158, 11, 0.14)' : '#fef3c7'}
              fillColor="#d97706"
              textColor={isDark ? '#fcd34d' : '#92400e'}
              fillTextColor="#ffffff"
              doneLabel="Workspace Reset"
              onHold={onResetWorkspace}
            >
              Hold to Reset Data
            </HoldButton>
            <HoldButton
              size="sm"
              holdTime={1000}
              backgroundColor={isDark ? 'rgba(244, 63, 94, 0.14)' : '#ffe4e6'}
              fillColor="#e11d48"
              textColor={isDark ? '#fda4af' : '#be123c'}
              fillTextColor="#ffffff"
              doneLabel="Deleted"
              onHold={onDeleteAccount}
            >
              Hold to Delete Account
            </HoldButton>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}
