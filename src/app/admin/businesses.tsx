import { Link } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Action, AdminNav, ListRow, Tag } from '@/components/admin-ui';
import { placeHrefFor } from '@/components/business-ui';
import { FilterRow, Pill, SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ago } from '@/lib/admin';
import {
  adminBusinesses,
  adminClaims,
  adminDecideClaim,
  adminSetBusiness,
  siteDomain,
  useBusinessLoad,
  yearFromToday,
  type AdminBusiness,
  type AdminClaim,
} from '@/lib/business';
import { LIMITS } from '@/lib/limits';

type ClaimFilter = 'pending' | 'approved' | 'rejected' | 'all';
const CLAIM_FILTERS: { value: ClaimFilter; label: string }[] = [
  { value: 'pending', label: 'Waiting' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

/** Business claims to check, and every claimed place: plan, paid-until, Featured, pause, remove owner. */
export default function AdminBusinesses() {
  const [filter, setFilter] = useState<ClaimFilter>('pending');
  const [search, setSearch] = useState('');
  const claims = useBusinessLoad(() => adminClaims(filter), `claims:${filter}`);
  const businesses = useBusinessLoad(() => adminBusinesses(search.trim()), `biz:${search.trim()}`);

  return (
    <Screen>
      <AdminNav
        title="Businesses"
        intro="Owners claim places for free. Email-code claims approve themselves; the rest wait here. No payments yet: switch a business to paid by hand."
      />

      <View style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          Claims
        </ThemedText>
        <FilterRow>
          {CLAIM_FILTERS.map((f) => (
            <Pill key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
          ))}
        </FilterRow>
        <ErrorText message={claims.error} />
        {claims.loading && !claims.data ? (
          <ThemedText type="small" themeColor="textSecondary">
            Loading…
          </ThemedText>
        ) : !claims.data?.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            {filter === 'pending' ? 'No claims waiting.' : 'None here.'}
          </ThemedText>
        ) : null}
        <View>
          {(claims.data ?? []).map((c, i, all) => (
            <ClaimRow key={c.id} claim={c} last={i === all.length - 1} />
          ))}
        </View>
      </View>

      <View style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          Claimed places
        </ThemedText>
        <SearchBox value={search} onChange={setSearch} placeholder="Search by place, city or owner email" />
        <ErrorText message={businesses.error} />
        {businesses.data && !businesses.data.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            No businesses yet.
          </ThemedText>
        ) : null}
        <View>
          {(businesses.data ?? []).map((b, i, all) => (
            <BusinessRow key={b.id} business={b} last={i === all.length - 1} />
          ))}
        </View>
      </View>
    </Screen>
  );
}

function ClaimRow({ claim: c, last }: { claim: AdminClaim; last: boolean }) {
  const theme = useTheme();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const site = siteDomain(c.website);
  const emailDomain = c.work_email?.split('@')[1];
  const act = (approve: boolean) => async () => {
    setError(null);
    try {
      await adminDecideClaim(c.id, approve, reason);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <ListRow last={last}>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
          <Link href={placeHrefFor({ city_key: c.city_key, slug: c.slug, name: c.place_name, category: c.category, location: c.location })}>
            <ThemedText type="smallBold">{c.place_name}</ThemedText>
          </Link>
          {c.status !== 'pending' ? <Tag label={c.verified_by === 'email' ? 'Email code' : c.status} tone={c.status === 'rejected' ? 'danger' : 'accent'} /> : null}
          {c.owned_by_other ? <Tag label="Has an owner" tone="danger" /> : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {[c.location, `${c.contact_name}${c.role ? `, ${c.role}` : ''}`, c.user_email, c.phone].filter(Boolean).join(' · ')}
        </ThemedText>
        {c.note ? <ThemedText type="small">“{c.note}”</ThemedText> : null}
        <ThemedText type="small" themeColor="textSecondary">
          Website on file: {site ?? 'none'}
          {c.work_email
            ? ` · ${c.email_verified_at ? 'Verified' : 'Code sent to'} ${c.work_email}${site && emailDomain && (emailDomain === site || emailDomain.endsWith(`.${site}`)) ? ' (matches the website)' : c.email_verified_at ? ' (check this domain is theirs)' : ''}`
            : ''}
          {c.reason ? ` · ${c.reason}` : ''}
        </ThemedText>
        {c.status === 'pending' ? (
          <View style={{ flexDirection: 'row', gap: Spacing.three, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}>
            <Action label="Approve" tone="accent" onPress={act(true)} disabled={c.owned_by_other} />
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Reason, if rejecting (they see it)"
              placeholderTextColor={theme.textSecondary}
              maxLength={LIMITS.adminReason}
              style={{ flex: 1, minWidth: 200, borderWidth: 1, borderColor: theme.backgroundSelected, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, color: theme.text }}
            />
            <Action label="Reject" tone="danger" confirm="Tap again to reject" onPress={act(false)} />
          </View>
        ) : null}
        <ErrorText message={error} />
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ minWidth: 64, textAlign: 'right', alignSelf: 'flex-start' }}>
        {ago(c.created_at)}
      </ThemedText>
    </ListRow>
  );
}

function BusinessRow({ business: b, last }: { business: AdminBusiness; last: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const run = (p: Parameters<typeof adminSetBusiness>[1]) => async () => {
    setError(null);
    try {
      await adminSetBusiness(b.id, p);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <ListRow last={last}>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
          <Link href={placeHrefFor({ city_key: b.city_key, slug: b.slug, name: b.name, category: b.category, subtype: b.subtype, location: b.location })}>
            <ThemedText type="smallBold">{b.name}</ThemedText>
          </Link>
          <Tag label={b.paid ? `Paid${b.paid_until ? ` to ${b.paid_until}` : ''}` : b.plan === 'paid' ? 'Paid (lapsed)' : 'Free'} tone={b.paid ? 'accent' : undefined} />
          {b.status !== 'active' ? <Tag label="Paused" tone="danger" /> : null}
          {!b.featured_ok ? <Tag label="Not featured" /> : null}
          {b.upgrade_requested_at ? <Tag label={`Wants paid · ${ago(b.upgrade_requested_at)}`} tone="accent" /> : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {[b.location, b.owner_name ?? (b.owner_id ? null : 'No owner'), b.owner_email, `${Number(b.views_30).toLocaleString()} views in 30 days`].filter(Boolean).join(' · ')}
        </ThemedText>
        <View style={{ flexDirection: 'row', gap: Spacing.three, flexWrap: 'wrap', marginTop: 4 }}>
          {b.paid ? (
            <Action label="Set free" onPress={run({ plan: 'free' })} />
          ) : (
            <Action label="Paid for a year" tone="accent" onPress={run({ plan: 'paid', paidUntil: yearFromToday() })} />
          )}
          <Action label={b.featured_ok ? 'Stop featuring' : 'Allow featuring'} onPress={run({ featuredOk: !b.featured_ok })} />
          <Action
            label={b.status === 'active' ? 'Pause' : 'Resume'}
            tone={b.status === 'active' ? 'danger' : 'accent'}
            confirm={b.status === 'active' ? 'Tap again to pause' : undefined}
            onPress={run({ status: b.status === 'active' ? 'suspended' : 'active' })}
          />
          {b.owner_id ? <Action label="Remove owner" tone="danger" confirm="Tap again to remove" onPress={run({ removeOwner: true })} /> : null}
        </View>
        <ErrorText message={error} />
      </View>
      <ThemedText type="small" style={{ color: Accent, minWidth: 64, textAlign: 'right', alignSelf: 'flex-start' }}>
        {ago(b.created_at)}
      </ThemedText>
    </ListRow>
  );
}
