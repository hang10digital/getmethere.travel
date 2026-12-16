#!/usr/bin/env python3
"""Build the SQL for one city's events.

    python3 scripts/events/build_events.py san-diego

Reads scripts/events/data/<city>.py (the events, see its docstring) and
scripts/events/data/<city>-photos.json (event id -> Wikimedia Commons file, credit, licence),
and writes supabase/events/events-<city>.sql. Rows are upserted by id, so re-running the file
updates the events. Events dropped from the data file are hidden, not deleted, so saves keep working.
"""
import datetime
import hashlib
import importlib.util
import json
import pathlib
import sys
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parents[2]
OCCASIONS = {'new-year', 'christmas', 'carnival', 'pride', 'blossom', 'lunar-new-year', 'day-of-the-dead'}
KINDS = {'festival', 'parade', 'holiday', 'sport', 'music', 'arts', 'food', 'nature', 'show'}


def q(v):
    if v is None:
        return 'null'
    return "'" + str(v).replace("'", "''") + "'"


def commons_url(name, width):
    """A 1280px thumbnail on upload.wikimedia.org (the original when it is smaller)."""
    name = name.replace(' ', '_')
    h = hashlib.md5(name.encode()).hexdigest()
    enc = urllib.parse.quote(name)
    base = f'https://upload.wikimedia.org/wikipedia/commons'
    if width and width <= 1280:
        return f'{base}/{h[0]}/{h[:2]}/{enc}'
    thumb = f'{base}/thumb/{h[0]}/{h[:2]}/{enc}/1280px-{enc}'
    return thumb + ('.png' if name.lower().endswith('.svg') else '')


def main(slug):
    spec = importlib.util.spec_from_file_location('events', ROOT / 'scripts/events/data' / f'{slug}.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    photos_path = ROOT / 'scripts/events/data' / f'{slug}-photos.json'
    photos = json.loads(photos_path.read_text()) if photos_path.exists() else {}
    world = getattr(mod, 'WORLD', False)
    city = None if world else mod.CITY
    country = getattr(mod, 'COUNTRY', None)
    city_name = getattr(mod, 'CITY_NAME', None)
    today = datetime.date.today().isoformat()
    ids = set()
    rows = []
    for e in mod.EVENTS:
        assert e['kind'] in KINDS, e['id']
        assert len(e['summary']) <= 400, e['id']
        assert e.get('sources'), f"{e['id']} has no source"
        assert e.get('occasion') in OCCASIONS | {None}, e['id']
        ev_city = e['city'] if world else city
        if world:
            assert e.get('country') and len(e['country']) == 2 and e.get('city_name'), e['id']
            assert e.get('runs') or e.get('dates'), f"{e['id']} has no dates"
        full_id = f"{ev_city}|{e['id']}"
        assert full_id not in ids, full_id
        ids.add(full_id)
        p = photos.get(full_id) if world else photos.get(e['id'])
        photo = commons_url(p['file'], p.get('width')) if p else None
        credit = None
        if p:
            credit = ', '.join(x for x in [p.get('credit'), p.get('license')] if x) or None
        link = 'https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote(p['file'].replace(' ', '_')) if p else None
        sources = 'array[' + ', '.join(q(s) for s in e['sources']) + ']::text[]'
        rows.append('(' + ', '.join([
            q(full_id), q(ev_city), q(e['name']), q(e['kind']), q(e['summary']),
            q(json.dumps(e['runs'])) + '::jsonb', q(json.dumps(e.get('dates') or [])) + '::jsonb',
            q(e['when']), q(e.get('area')), q(e.get('venue')), q(e.get('place')), q(e.get('location')),
            q(e.get('cost')), q(e.get('cost_note')), q(e.get('official')), sources,
            q(photo), q(credit), q(link), str(e.get('fame', 1)), q(today),
            q(e.get('country', country)), q(e.get('city_name', city_name)), 'true' if world else 'false', q(e.get('occasion')),
        ]) + ')')
    out = [
        f'-- {"World" if world else city.title()} events ({len(rows)}), built {today} by scripts/events/build_events.py {slug}.',
        '-- Needs city-events.sql and world-events.sql first. Safe to run more than once: rows are updated in place,',
        '-- and events no longer in the list are hidden (not deleted, so saves keep working).',
        '',
        'insert into public.city_events (id, city_key, name, kind, summary, runs, dates, when_text, area, venue,',
        '  place_title, location, cost, cost_note, official_url, sources, photo_url, photo_credit, photo_link, fame, last_checked_at,',
        '  country, city_name, world, occasion)',
        'values',
        ',\n'.join(rows),
        'on conflict (id) do update set',
        '  city_key = excluded.city_key, name = excluded.name, kind = excluded.kind, summary = excluded.summary,',
        '  runs = excluded.runs, dates = excluded.dates, when_text = excluded.when_text, area = excluded.area,',
        '  venue = excluded.venue, place_title = excluded.place_title, location = excluded.location, cost = excluded.cost,',
        '  cost_note = excluded.cost_note, official_url = excluded.official_url, sources = excluded.sources,',
        '  photo_url = excluded.photo_url, photo_credit = excluded.photo_credit, photo_link = excluded.photo_link,',
        '  fame = excluded.fame, hidden = false, last_checked_at = excluded.last_checked_at,',
        '  country = coalesce(excluded.country, city_events.country), city_name = coalesce(excluded.city_name, city_events.city_name),',
        '  world = excluded.world or city_events.world, occasion = coalesce(excluded.occasion, city_events.occasion), updated_at = now();',
        '',
        (f"update public.city_events set hidden = true, updated_at = now() where world" if world
         else f"update public.city_events set hidden = true, updated_at = now() where city_key = {q(city)} and not world"),
        '  and id not in (' + ', '.join(q(i) for i in sorted(ids)) + ');',
        '',
    ]
    dest = ROOT / 'supabase/events' / f'events-{slug}.sql'
    dest.write_text('\n'.join(out))
    print(f'{dest.relative_to(ROOT)}: {len(rows)} events, {len([i for i in ids if (i if world else i.split('|', 1)[1]) in photos])} with photos')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'san-diego')
