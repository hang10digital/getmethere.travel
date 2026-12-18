import { Link, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BackLink } from '@/components/hero-top';
import { DraftBanner, LegalParagraph, LegalText, UpdatedLine } from '@/components/legal-ui';
import { heading, ThemedText } from '@/components/themed-text';
import { Card, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { legalDoc, LEGAL_DOCS } from '@/lib/legal-docs';
import { usePageMeta } from '@/lib/page-meta';

/** One legal page: the short version, then each section. Words live in src/lib/legal-docs.ts. */
export default function LegalDocScreen() {
  const { doc: id } = useLocalSearchParams<{ doc: string }>();
  const doc = legalDoc(id);
  usePageMeta(doc ? { title: doc.title, description: doc.summary } : null);

  if (!doc) {
    return (
      <Screen>
        <ThemedText {...heading(1)} type="subtitle">Page not found</ThemedText>
        <Link href="/legal">
          <ThemedText type="linkPrimary">See all legal pages</ThemedText>
        </Link>
      </Screen>
    );
  }

  return (
    <Screen>
      <BackLink parent={{ label: 'Legal', href: '/legal' }} />
      <View style={{ gap: Spacing.one }}>
        <ThemedText {...heading(1)} type="subtitle">{doc.title}</ThemedText>
        <UpdatedLine />
      </View>
      <View style={styles.body}>
        <DraftBanner />
        <Card style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold" {...heading(2)}>The short version</ThemedText>
          {doc.short.map((s) => (
            <LegalParagraph key={s} text={`• ${s}`} />
          ))}
        </Card>

        {doc.sections.map((s) => (
          <View key={s.heading} style={styles.section}>
            <ThemedText type="smallBold" style={styles.heading} {...heading(2)}>
              {s.heading}
            </ThemedText>
            {s.body.map((p, i) => (
              <LegalParagraph key={i} text={p} />
            ))}
          </View>
        ))}

        <View style={styles.others}>
          <ThemedText type="smallBold" {...heading(2)}>Other policies</ThemedText>
          <Row style={{ flexWrap: 'wrap', gap: Spacing.three }}>
            {LEGAL_DOCS.filter((d) => d.id !== doc.id).map((d) => (
              <LegalText key={d.id} type="small" text={`[[${d.title}|/legal/${d.id}]]`} />
            ))}
          </Row>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Long text reads best in a column; the page itself still matches the nav width.
  body: { gap: Spacing.four, maxWidth: 760 },
  section: { gap: Spacing.two },
  heading: { fontSize: 18, lineHeight: 26 },
  others: { gap: Spacing.two, paddingTop: Spacing.three },
});
