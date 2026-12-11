import { useState } from 'react';

import { Spacing } from '@/constants/theme';
import { formatDay, isIsoDate } from '@/lib/dates';
import { lookupFlight } from '@/lib/flights';
import { addItem } from '@/lib/api';
import type { FlightDetails, TransportDetails } from '@/lib/types';

import { ThemedText } from './themed-text';
import { Button, Card, Chip, ErrorText, Field, Row } from './ui';

type Kind = 'flight' | 'hotel' | 'transport' | 'activity';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'flight', label: '✈️ Flight' },
  { value: 'hotel', label: '🛏️ Hotel' },
  { value: 'transport', label: '🚆 Transport' },
  { value: 'activity', label: '📍 Activity' },
];
const MODES: TransportDetails['mode'][] = ['train', 'bus', 'car', 'ferry', 'transfer'];

export function AddItemForm({ tripId, days }: { tripId: string; days: string[] }) {
  const [kind, setKind] = useState<Kind>('flight');
  const [day, setDay] = useState(days[0] ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  // Shared and per-kind fields
  const [title, setTitle] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
  const [flight, setFlight] = useState<FlightDetails | null>(null);
  const [hotelName, setHotelName] = useState('');
  const [nights, setNights] = useState('1');
  const [mode, setMode] = useState<TransportDetails['mode']>('train');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [time, setTime] = useState('');
  const [place, setPlace] = useState('');
  const [notes, setNotes] = useState('');

  const reset = () => {
    setTitle('');
    setConfirmation('');
    setFlightNumber('');
    setFlight(null);
    setHotelName('');
    setNights('1');
    setFrom('');
    setTo('');
    setTime('');
    setPlace('');
    setNotes('');
    setError(null);
  };

  const validTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

  const save = async () => {
    setSaved(null);
    if (!isIsoDate(day)) return setError('Pick a day.');
    const conf = confirmation.trim() || undefined;
    try {
      if (kind === 'flight') {
        if (!flight) return setError('Look up the flight first.');
        await addItem(tripId, day, title || `Fly ${flight.from} to ${flight.to}`, { ...flight, confirmation: conf });
      } else if (kind === 'hotel') {
        const n = Number(nights);
        if (!hotelName.trim()) return setError('Enter the hotel name.');
        if (!Number.isInteger(n) || n < 1) return setError('Nights must be 1 or more.');
        const out = new Date(`${day}T00:00:00Z`);
        out.setUTCDate(out.getUTCDate() + n);
        await addItem(tripId, day, title || `Stay at ${hotelName.trim()}`, {
          kind: 'hotel',
          name: hotelName.trim(),
          checkIn: day,
          checkOut: out.toISOString().slice(0, 10),
          confirmation: conf,
        });
      } else if (kind === 'transport') {
        if (!from.trim() || !to.trim()) return setError('Enter where it leaves from and goes to.');
        if (!validTime(time)) return setError('Departure time must look like 09:30.');
        await addItem(tripId, day, title || `${mode[0].toUpperCase()}${mode.slice(1)} to ${to.trim()}`, {
          kind: 'transport',
          mode,
          from: from.trim(),
          to: to.trim(),
          departAt: `${day}T${time}`,
          confirmation: conf,
        });
      } else {
        if (!place.trim()) return setError('Enter a place.');
        if (time && !validTime(time)) return setError('Time must look like 09:30.');
        await addItem(tripId, day, title || place.trim(), {
          kind: 'activity',
          place: place.trim(),
          startsAt: time || undefined,
          notes: notes.trim() || undefined,
        });
      }
      reset();
      setSaved(`Added to ${formatDay(day)}.`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card>
      <ThemedText type="smallBold" style={{ fontSize: 18 }}>
        Add to itinerary
      </ThemedText>
      <Row>
        {KINDS.map((k) => (
          <Chip
            key={k.value}
            label={k.label}
            selected={k.value === kind}
            onPress={() => {
              setKind(k.value);
              setError(null);
            }}
          />
        ))}
      </Row>
      <ThemedText type="smallBold">Day</ThemedText>
      <Row style={{ gap: Spacing.one }}>
        {days.map((d) => (
          <Chip key={d} label={formatDay(d)} selected={d === day} onPress={() => setDay(d)} />
        ))}
      </Row>

      {kind === 'flight' && (
        <>
          <Row>
            <Field label="Flight number" value={flightNumber} onChangeText={setFlightNumber} placeholder="NH105" autoCapitalize="characters" />
            <Button
              label="Look up"
              variant="secondary"
              onPress={async () => {
                if (!flightNumber.trim()) return setError('Enter a flight number.');
                setError(null);
                setFlight(await lookupFlight(flightNumber, day));
              }}
            />
          </Row>
          {flight && (
            <ThemedText type="small">
              {flight.airline} {flight.flightNumber}: {flight.from} {flight.departAt.slice(11)} → {flight.to}{' '}
              {flight.arriveAt.slice(11)} (sample data until a flight API is connected)
            </ThemedText>
          )}
        </>
      )}
      {kind === 'hotel' && (
        <Row>
          <Field label="Hotel" value={hotelName} onChangeText={setHotelName} placeholder="Casa do Alfama" />
          <Field label="Nights" value={nights} onChangeText={setNights} keyboardType="number-pad" />
        </Row>
      )}
      {kind === 'transport' && (
        <>
          <Row>
            {MODES.map((m) => (
              <Chip key={m} label={m} selected={m === mode} onPress={() => setMode(m)} />
            ))}
          </Row>
          <Row>
            <Field label="From" value={from} onChangeText={setFrom} placeholder="Tokyo Station" />
            <Field label="To" value={to} onChangeText={setTo} placeholder="Kyoto Station" />
            <Field label="Departs" value={time} onChangeText={setTime} placeholder="10:00" />
          </Row>
        </>
      )}
      {kind === 'activity' && (
        <>
          <Row>
            <Field label="Place" value={place} onChangeText={setPlace} placeholder="Meiji Jingu" />
            <Field label="Time (optional)" value={time} onChangeText={setTime} placeholder="09:00" />
          </Row>
          <Field label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Go early" />
        </>
      )}
      <Row>
        <Field label="Title (optional)" value={title} onChangeText={setTitle} placeholder="Leave blank to auto-fill" />
        {kind !== 'activity' && (
          <Field label="Confirmation (optional)" value={confirmation} onChangeText={setConfirmation} placeholder="ABC123" />
        )}
      </Row>
      <ErrorText message={error} />
      {saved && (
        <ThemedText type="small" themeColor="textSecondary">
          {saved}
        </ThemedText>
      )}
      <Button label="Add" onPress={save} />
    </Card>
  );
}
