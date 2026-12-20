import { describe, expect, it } from 'vitest';

import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER, XOAN } from '#test/fixtures/casa-xantar.js';

import { Reservation } from '../reservation.js';
import { chooseLeftOut } from './ignored-reservation.policy.js';

const anasReservation = Reservation.restore({
  id: '01900000-0000-7000-8000-000000003001',
  restaurantId: CASA_XANTAR.id,
  tableId: exampleTable('T1').id,
  customerId: ANA.id,
  partySize: PartySize.of(2),
  slot: TimeSlot.starting(Temporal.Instant.from(SATURDAY_DINNER.startsAt), CASA_XANTAR.reservationDurationMinutes),
  status: 'confirmed',
});

describe('ignored-reservation policy', () => {
  it('should leave out nothing when no reservation is named', () => {
    expect(chooseLeftOut({ kind: 'staff' }, anasReservation, undefined)).toBe(false);
  });

  it('should leave out nothing when another reservation is named', () => {
    expect(chooseLeftOut({ kind: 'staff' }, anasReservation, 'another-id')).toBe(false);
  });

  it('should let a customer leave out their own reservation', () => {
    expect(chooseLeftOut({ kind: 'customer', customerId: ANA.id }, anasReservation, anasReservation.id)).toBe(true);
  });

  it("should not let a customer leave out another customer's reservation", () => {
    expect(chooseLeftOut({ kind: 'customer', customerId: XOAN.id }, anasReservation, anasReservation.id)).toBe(false);
  });

  it('should let staff and service accounts leave out any reservation', () => {
    expect(chooseLeftOut({ kind: 'staff' }, anasReservation, anasReservation.id)).toBe(true);
    expect(
      chooseLeftOut({ kind: 'service_account', serviceAccountId: 'key' }, anasReservation, anasReservation.id),
    ).toBe(true);
  });
});
