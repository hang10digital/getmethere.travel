-- Travel documents (Mark, 2026-12-14): text only, never uploads or scans.
-- Passport country + expiry (number optional), Known Traveler Number (TSA PreCheck / Global Entry /
-- NEXUS / SENTRI), Redress number, seat and meal preferences, and member numbers for loyalty programs
-- and memberships (keyed by the wallet's program ids).
--
-- Privacy:
--  * The whole record is one encrypted blob (pgcrypto pgp_sym_encrypt, AES-256). The key lives in
--    Supabase Vault (secret 'travel_documents_key'), so a database dump, backup or table export
--    holds only ciphertext without the key.
--  * Nobody reads or writes the table directly: no grants, RLS on with no policies. The only way in
--    is the three functions below, and each one only ever touches auth.uid()'s own row.
--  * Admins get no access. Never on public profiles, never copied with trips.
-- Plan: saving needs a paid plan (any plan but Free; admins too). Reading and deleting always work,
-- so someone who downgrades can still see and remove what they stored.
-- Re-runnable.

create extension if not exists pgcrypto with schema extensions;

-- One key for the table, made once and kept in Vault.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'travel_documents_key') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'base64'), 'travel_documents_key',
      'Encrypts public.travel_documents. Losing it makes stored travel documents unreadable.');
  end if;
end $$;

create table if not exists public.travel_documents (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  secret bytea not null,
  updated_at timestamptz not null default now()
);
alter table public.travel_documents enable row level security;
revoke all on table public.travel_documents from public, anon, authenticated;

create or replace function public.travel_documents_key() returns text
language sql stable security definer set search_path = public as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'travel_documents_key' limit 1;
$$;
revoke all on function public.travel_documents_key() from public, anon, authenticated;

/** Your own travel documents, decrypted, or null if you have none. */
create or replace function public.my_travel_documents() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r public.travel_documents;
begin
  if auth.uid() is null then return null; end if;
  select * into r from travel_documents where user_id = auth.uid();
  if not found then return null; end if;
  return extensions.pgp_sym_decrypt(r.secret, travel_documents_key())::jsonb
    || jsonb_build_object('updatedAt', r.updated_at);
end;
$$;

/** Saves (replaces) your own travel documents. Paid plans only. */
create or replace function public.save_travel_documents(doc jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  k text := travel_documents_key();
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if not exists (select 1 from profiles p where p.id = auth.uid() and p.plan <> 'free')
     and not exists (select 1 from admins a where a.user_id = auth.uid()) then
    raise exception 'PAID_DOCS: Travel documents come with a paid plan.';
  end if;
  if doc is null or jsonb_typeof(doc) <> 'object' then raise exception 'Travel documents must be an object.'; end if;
  if length(doc::text) > 8000 then raise exception 'That''s too much to store in travel documents.'; end if;
  if k is null then raise exception 'The travel documents key is missing: run travel-documents.sql again.'; end if;
  doc := doc - 'updatedAt';
  insert into travel_documents (user_id, secret, updated_at)
  values (auth.uid(), extensions.pgp_sym_encrypt(doc::text, k, 'cipher-algo=aes256'), now())
  on conflict (user_id) do update set secret = excluded.secret, updated_at = excluded.updated_at;
end;
$$;

/** Deletes all your travel documents. Always allowed. */
create or replace function public.delete_travel_documents() returns void
language sql volatile security definer set search_path = public as $$
  delete from travel_documents where user_id = auth.uid();
$$;

revoke all on function public.my_travel_documents() from public, anon;
revoke all on function public.save_travel_documents(jsonb) from public, anon;
revoke all on function public.delete_travel_documents() from public, anon;
grant execute on function public.my_travel_documents() to authenticated;
grant execute on function public.save_travel_documents(jsonb) to authenticated;
grant execute on function public.delete_travel_documents() to authenticated;

notify pgrst, 'reload schema';
