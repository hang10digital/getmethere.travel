import { useUserLists } from "@/components/list-ui";
import { useLoad } from "@/hooks/use-load";
import { loadFollows, loadItemsFor, loadMyTrips, loadProfile } from "@/lib/api";
import { badgeReport, socialOf, type BadgeReport } from "@/lib/badges";
import { formatShortDistance, usePrefs } from "@/lib/prefs";
import {
  followGraph,
  selectCurrentUser,
  selectFollowEdges,
  selectMyTripsAll,
  selectUser,
  useStore,
  type State,
} from "@/lib/store";
import type { ItineraryItem, Trip, User } from "@/lib/types";

/**
 * A traveller's badges, loading what they need: all of your own trips, or someone else's public ones (the
 * same trips their profile counts). Shared by the badges pages and Edit profile (which skins are unlocked).
 */
export function useBadgeReport(id: string | undefined): {
  user?: User;
  self: boolean;
  report?: BadgeReport;
  /** The trips counted (all of yours, or their public ones) and their plans, for pages built on the same data. */
  trips: Trip[];
  items: ItineraryItem[];
  error: string | null;
} {
  const uid = id ?? "";
  const me = useStore(selectCurrentUser);
  const self = !!uid && me?.id === uid;
  const user = useStore(selectUser(uid), uid);
  const mine = useStore(selectMyTripsAll);
  const theirs = useStore(
    (s: State) =>
      s.trips.filter(
        (t) =>
          (t.ownerId === uid || t.memberIds.includes(uid)) &&
          t.visibility === "public",
      ),
    uid,
  );
  const trips = self ? mine : theirs;
  const tripIds = trips.map((t) => t.id).join(",");
  const items = useStore(
    (s: State) => s.items.filter((i) => tripIds.includes(i.tripId)),
    tripIds,
  );
  const { error } = useLoad(
    () =>
      uid
        ? Promise.all([
            loadProfile(uid),
            loadFollows(uid),
            self ? loadMyTrips() : null,
          ])
        : Promise.resolve(),
    `${uid}:${self}`,
  );
  const edges = useStore(selectFollowEdges);
  const followers = followGraph(edges, uid).followers.length;
  const { lists } = useUserLists(uid);
  useLoad(() => loadItemsFor(trips.map((t) => t.id)), tripIds);
  usePrefs(); // miles or km
  if (!user) return { self, error, trips, items };
  const report = badgeReport(
    user,
    trips,
    items,
    formatShortDistance,
    socialOf(user.id, trips, followers, lists, items),
  );
  return { user, self, report, error, trips, items };
}
