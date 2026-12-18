const baseClass = "rounded-lg px-3 py-2 text-center text-sm font-medium transition-colors";
const enabledClass = `${baseClass} bg-black text-white hover:bg-slate-800`;
const disabledClass = `${baseClass} cursor-not-allowed bg-slate-200 text-slate-500`;

function WalletLink({ href, label, enabled }: { href: string; label: string; enabled: boolean }) {
  if (!enabled) {
    return (
      <span className={disabledClass} title="Not configured on this server yet">
        {label} (unavailable)
      </span>
    );
  }
  // Plain anchors: these routes return a file or an external redirect, not a page.
  return (
    <a href={href} className={enabledClass}>
      {label}
    </a>
  );
}

export function WalletButtons({
  cardId,
  appleEnabled,
  googleEnabled,
}: {
  cardId: string;
  appleEnabled: boolean;
  googleEnabled: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <WalletLink
        href={`/api/wallet/apple/${cardId}`}
        label="Add to Apple Wallet"
        enabled={appleEnabled}
      />
      <WalletLink
        href={`/api/wallet/google/${cardId}`}
        label="Add to Google Wallet"
        enabled={googleEnabled}
      />
    </div>
  );
}
