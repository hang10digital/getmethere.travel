import { useEffect, useState } from 'react';

import { deleteContentVote, loadContentVotes, voteContent, type ContentVote, type VoteKind } from '@/lib/api';
import { selectCurrentUser, useStore } from '@/lib/store';

/**
 * Votes and comments on a neighbourhood or city (content_votes), the same as on a place: one up or down
 * vote per person, tap again to take it back, and one optional comment. `key` as in hearts.
 */
export function useContentVotes(kind: VoteKind, key: string) {
  const user = useStore(selectCurrentUser);
  const [votes, setVotes] = useState<ContentVote[]>([]);
  useEffect(() => {
    if (!key) return;
    let live = true;
    loadContentVotes(kind, key).then((v) => live && setVotes(v));
    return () => {
      live = false;
    };
  }, [kind, key]);
  const mine = user ? votes.find((v) => v.userId === user.id) : undefined;
  const save = async (vote: 1 | -1 | null, note: string) => {
    const row = await voteContent(kind, key, vote, note);
    setVotes((vs) => [row, ...vs.filter((v) => v.userId !== row.userId)]);
  };
  const remove = async () => {
    await deleteContentVote(kind, key);
    setVotes((vs) => vs.filter((v) => v.userId !== user?.id));
  };
  return { votes, mine, save, remove, signedIn: !!user };
}
