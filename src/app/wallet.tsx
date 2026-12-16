import { Redirect } from 'expo-router';

/** Cards & memberships now lives in Settings. Old links, emails and bookmarks land on its tab. */
export default function WalletRedirect() {
  return <Redirect href="/settings/wallet" />;
}
