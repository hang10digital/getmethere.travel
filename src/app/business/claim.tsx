import { Link, router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { placeHrefFor } from '@/components/business-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadPlace } from '@/lib/api';
import {
  BUSINESS_LIMITS,
  cancelClaim,
  claimPlace,
  confirmClaimCode,
  ManualCheck,
  sendClaimCode,
  siteDomain,
  useMyBusinesses,
  type Claim,
} from '@/lib/business';
import { usePageTitle } from '@/lib/nav-trail';
import { selectCurrentUser, selectPlaceRow, useStore } from '@/lib/store';

/**
 * Claiming a place's page: a few details about you, then verify. Fastest is a code sent to an email
 * address on the place's own website domain; otherwise (or as well) our team checks it by hand.
 */
export default function ClaimScreen() {
  usePageTitle('Claim your place');
  const params = useLocalSearchParams<{ place?: string; name?: string; cat?: string; sub?: string; where?: string; claim?: string }>();
  const user = useStore(selectCurrentUser);
  const mine = useMyBusinesses(user?.id);
  const [claimId, setClaimId] = useState<string | null>(params.claim ?? null);
  const known: Claim | undefined = mine.data?.claims.find((c) => c.id === claimId);
  const placeKey = known ? `${known.city_key}/${known.slug}` : (params.place ?? '');
  const name = known?.place_name ?? params.name ?? '';
  const category = (known?.category ?? params.cat) as 'stay' | 'activity' | undefined;
  const location = known?.location ?? params.where;
  const row = useStore(selectPlaceRow(placeKey), placeKey);
  useLoad(() => (placeKey ? loadPlace(placeKey) : Promise.resolve()), placeKey);
  const site = siteDomain((row?.info as { osm?: { website?: string } } | undefined)?.osm?.website);
  const owned = mine.data?.businesses.find((b) => `${b.city_key}/${b.slug}` === placeKey);

  if (!user) {
    return (
      <Screen>
        <Card>
          <ThemedText type="smallBold">Sign in to claim a place</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Your business page is linked to your getmethere account.
          </ThemedText>
          <Button label="Sign in" onPress={() => router.push('/sign-in')} />
        </Card>
      </Screen>
    );
  }
  if (!placeKey || !name || (category !== 'stay' && category !== 'activity')) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">
          Pick your place first.{' '}
          <Link href="/business">
            <ThemedText style={{ color: Accent }}>Find your place</ThemedText>
          </Link>
        </ThemedText>
      </Screen>
    );
  }
  if (owned) {
    return (
      <Screen>
        <ThemedText type="subtitle">You run {name}</ThemedText>
        <Button label="Manage your page" onPress={() => router.replace(`/business/${owned.id}` as Href)} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.kicker}>
          CLAIM YOUR PLACE · FREE
        </ThemedText>
        <ThemedText type="subtitle">{name}</ThemedText>
        <Link href={placeHrefFor({ key: placeKey, name, category, subtype: params.sub, location })}>
          <ThemedText type="small" style={{ color: Accent }}>
            {location ? `${location} · ` : ''}See the page →
          </ThemedText>
        </Link>
      </View>
      <View style={styles.narrow}>
        {claimId ? (
          <Verify key={`${claimId}:${known ? 1 : 0}`} claim={known} claimId={claimId} name={name} site={site} />
        ) : (
          <AboutYou
            defaultName={user.name}
            onSubmit={async (f) => {
              const id = await claimPlace({ placeKey, name, location, category, subtype: params.sub, ...f });
              setClaimId(id);
              router.setParams({ claim: id });
            }}
          />
        )}
      </View>
    </Screen>
  );
}

function AboutYou({ defaultName, onSubmit }: { defaultName: string; onSubmit: (f: { contactName: string; role: string; phone: string; note: string }) => Promise<void> }) {
  const [contactName, setContactName] = useState(defaultName);
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Card style={styles.card}>
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        1. About you
      </ThemedText>
      <Field label="Your name" value={contactName} onChangeText={setContactName} maxLength={BUSINESS_LIMITS.contactName} />
      <Field label="Your role" placeholder="Owner, manager, marketing…" value={role} onChangeText={setRole} maxLength={BUSINESS_LIMITS.role} />
      <Field label="A phone number we can call to check (optional)" value={phone} onChangeText={setPhone} maxLength={BUSINESS_LIMITS.phone} keyboardType="phone-pad" />
      <Field
        label="Anything that helps us check (optional)"
        placeholder="e.g. a link to your staff page, or where your name appears on your site"
        value={note}
        onChangeText={setNote}
        maxLength={BUSINESS_LIMITS.note}
        multiline
      />
      <ErrorText message={error} />
      <Button
        label={busy ? 'Saving…' : 'Next: verify'}
        disabled={busy || !contactName.trim()}
        onPress={async () => {
          setBusy(true);
          setError(null);
          try {
            await onSubmit({ contactName, role, phone, note });
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
    </Card>
  );
}

function Verify({ claim, claimId, name, site }: { claim?: Claim; claimId: string; name: string; site: string | null }) {
  const [email, setEmail] = useState(claim?.work_email ?? '');
  const [to, setTo] = useState<string | null>(claim?.email_verified_at ? null : (claim?.work_email ?? null));
  const [verified, setVerified] = useState<string | null>(claim?.email_verified_at ? claim.work_email : null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);
  const run = async (f: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await f();
    } catch (e) {
      if (e instanceof ManualCheck) setManual(e.message);
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Card style={styles.card}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          2. Verify
        </ThemedText>
        {verified ? (
          <ThemedText type="small">
            ✓ You verified <ThemedText type="smallBold">{verified}</ThemedText>. Our team will check that domain belongs to {name} and approve your
            claim, usually within two working days.
          </ThemedText>
        ) : manual ? (
          <ThemedText type="small">{manual}</ThemedText>
        ) : (
          <>
            <ThemedText type="small">
              {site ? (
                <>
                  Fastest: we email a 6-digit code to an address ending in <ThemedText type="smallBold">@{site}</ThemedText>, the domain of {name}’s
                  website. The right code approves your claim straight away.
                </>
              ) : (
                <>
                  Fastest: verify an email address on {name}’s own domain (not Gmail, Outlook or similar). We send it a 6-digit code, then our
                  team only has to check the domain is yours.
                </>
              )}
            </ThemedText>
            <Row>
              <Field
                label="Your work email"
                placeholder={site ? `you@${site}` : 'you@yourbusiness.com'}
                value={email}
                onChangeText={setEmail}
                maxLength={BUSINESS_LIMITS.email}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <Button
                label={to ? 'Send again' : 'Send code'}
                variant={to ? 'secondary' : 'primary'}
                disabled={busy || !email.includes('@')}
                onPress={() =>
                  run(async () => {
                    const r = await sendClaimCode(claimId, email);
                    setTo(r.to);
                  })
                }
              />
            </Row>
            {to ? (
              <>
                <ThemedText type="small" themeColor="textSecondary">
                  We sent a code to {to}. It works for 30 minutes.
                </ThemedText>
                <Row>
                  <Field label="Code" placeholder="123456" value={code} onChangeText={setCode} maxLength={7} keyboardType="number-pad" />
                  <Button
                    label="Confirm"
                    disabled={busy || code.replace(/\D/g, '').length !== 6}
                    onPress={() =>
                      run(async () => {
                        const r = await confirmClaimCode(claimId, code);
                        if (r.status === 'approved') router.replace(`/business/${r.business_id}?welcome=1` as Href);
                        else if (r.status === 'email_verified') setVerified(to);
                        else setError(r.tries_left ? `That code isn’t right. ${r.tries_left} ${r.tries_left === 1 ? 'try' : 'tries'} left.` : 'That code isn’t right. Send a new one.');
                      })
                    }
                  />
                </Row>
              </>
            ) : null}
          </>
        )}
        <ErrorText message={error} />
        <View style={[styles.rule]} />
        <ThemedText type="small" themeColor="textSecondary">
          {verified ? 'Our' : 'No work email? That’s fine: our'} team checks every claim by hand too, usually within two working days, and may call the
          number you gave. You’ll see the result on your{' '}
          <Link href="/business">
            <ThemedText type="small" style={{ color: Accent }}>
              business page
            </ThemedText>
          </Link>
          .
        </ThemedText>
      </Card>
      <Row style={{ alignItems: 'center' }}>
        <Button label="Done for now" variant="secondary" onPress={() => router.replace('/business')} />
        <Button
          label="Cancel this claim"
          variant="secondary"
          onPress={() =>
            run(async () => {
              await cancelClaim(claimId);
              router.replace('/business');
            })
          }
        />
      </Row>
    </>
  );
}

const styles = StyleSheet.create({
  kicker: { letterSpacing: 1.2, fontSize: 12 },
  narrow: { maxWidth: 640, width: '100%', gap: Spacing.three },
  card: { gap: Spacing.three, padding: Spacing.four },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: '#8884' },
});
