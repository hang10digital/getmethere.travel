import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { LoungeEditor } from "@/components/admin-edit";
import { ExploreIndexTool } from "@/components/admin-explore-index";
import { HiddenPlacesTool } from "@/components/admin-hidden-places";
import { PlacePhotosTool } from "@/components/admin-place-photos";
import { PhotoSubmissionsTool } from "@/components/admin-photo-submissions";
import { AdminNav } from "@/components/admin-ui";
import { Photo } from "@/components/place-card";
import { ThemedText } from "@/components/themed-text";
import { Button, Chip, ChipRow, Field, Screen } from "@/components/ui";
import { Accent, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { AIRPORTS, allLoungesWithEdits, type Lounge } from "@/lib/lounges";
import { contentEdits, useContentVersion } from "@/lib/site-content";

/**
 * Site content admins can change without a code change: place photos (fill in all at once here, or
 * change one from its place page) and lounges. Cards, deals and city picks come next.
 */
export default function AdminContent() {
  useContentVersion();
  const theme = useTheme();
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<"edited" | "hidden" | null>(null);
  const [editing, setEditing] = useState<Lounge | "new" | null>(null);

  const all = allLoungesWithEdits(contentEdits("lounge"));
  const q = search.trim().toLowerCase();
  // The full list runs to hundreds of rows: it only shows once you search or pick Edited / Hidden.
  const listing = !!q || !!show;
  const rows = listing
    ? all.filter(
        ({ lounge, edit }) =>
          (!q ||
            `${lounge.name} ${lounge.terminal} ${lounge.airport}`
              .toLowerCase()
              .includes(q)) &&
          (!show || (show === "hidden" ? edit?.hidden : !!edit)),
      )
    : [];
  const edited = all.filter((x) => x.edit).length;
  const hidden = all.filter((x) => x.edit?.hidden).length;

  return (
    <Screen>
      <AdminNav
        title="Content"
        intro="Change what the site shows. Edits go live for everyone as soon as you save."
      />

      <ExploreIndexTool />
      <PhotoSubmissionsTool />
      <PlacePhotosTool />
      <HiddenPlacesTool />

      <View style={styles.head}>
        <ThemedText type="subtitle" style={{ fontSize: 22 }}>
          Lounges
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
          {all.length} lounges at {AIRPORTS.length} airports
        </ThemedText>
        <Button
          label="+ Add a lounge"
          variant="secondary"
          onPress={() => setEditing("new")}
        />
      </View>

      <Field
        label="Find a lounge"
        value={search}
        onChangeText={setSearch}
        placeholder="Name, terminal or airport code (e.g. JFK)"
      />
      <ChipRow>
        <Chip
          label={`Edited (${edited})`}
          selected={show === "edited"}
          onPress={() => setShow(show === "edited" ? null : "edited")}
        />
        <Chip
          label={`Hidden (${hidden})`}
          selected={show === "hidden"}
          onPress={() => setShow(show === "hidden" ? null : "hidden")}
        />
      </ChipRow>

      <View style={{ gap: Spacing.two }}>
        {rows.map(({ lounge, edit }) => (
          <Pressable
            key={lounge.id}
            onPress={() => setEditing(lounge)}
            style={({ pressed }) => [
              styles.row,
              {
                borderColor: theme.backgroundSelected,
                opacity: pressed ? 0.8 : edit?.hidden ? 0.55 : 1,
              },
            ]}
          >
            <View style={styles.thumb}>
              <Photo
                id={lounge.id}
                url={lounge.photo?.url}
                icon="🛋️"
                height={56}
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText type="smallBold">{lounge.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {lounge.airport} · {lounge.terminal}
              </ThemedText>
            </View>
            {edit ? (
              <ThemedText
                type="small"
                style={{
                  color: edit.hidden ? "#D93F3F" : Accent,
                  fontWeight: "600",
                }}
              >
                {edit.hidden ? "Hidden" : edit.added ? "Added" : "Edited"}
              </ThemedText>
            ) : null}
            {!edit?.hidden ? (
              <Link
                href={`/lounges/${lounge.id}`}
                onPress={(e) => e.stopPropagation()}
              >
                <ThemedText type="small" themeColor="textSecondary">
                  View ›
                </ThemedText>
              </Link>
            ) : null}
          </Pressable>
        ))}
        {listing && rows.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            No lounges match.
          </ThemedText>
        ) : null}
      </View>

      {editing ? (
        <LoungeEditor
          lounge={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing.three,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    borderWidth: 1,
    borderRadius: 12,
    padding: Spacing.two,
  },
  thumb: { width: 84, borderRadius: 8, overflow: "hidden" },
});
