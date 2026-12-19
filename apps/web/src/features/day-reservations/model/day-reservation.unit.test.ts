import { describe, expect, it } from 'vitest';

import { canMarkNoShow, type DayReservation, minutesSinceStart } from './day-reservation';

const DATE = '2030-06-15';
const DINNER: DayReservation = {
  id: '01900000-0000-7000-8000-000000000a01',
  time: '21:00',
  partySize: 2,
  status: 'confirmed',
  tableCode: 'T4',
  zone: 'dining_room',
  customerName: 'Ana García',
  customerPhone: '+34600000101',
  customerNoShowCount: 1,
};

describe('minutesSinceStart', () => {
  describe('given a reservation at 21:00', () => {
    it('should count the minutes once it has started', () => {
      expect(minutesSinceStart(DATE, DINNER, new Date('2030-06-15T21:25:30'))).toBe(25);
    });

    it('should be zero when it starts right now', () => {
      expect(minutesSinceStart(DATE, DINNER, new Date('2030-06-15T21:00:00'))).toBe(0);
    });

    it('should be null before it starts', () => {
      expect(minutesSinceStart(DATE, DINNER, new Date('2030-06-15T20:59:00'))).toBeNull();
    });
  });
});

describe('canMarkNoShow', () => {
  const started = new Date('2030-06-15T21:05:00');

  it('should allow a confirmed reservation that has started', () => {
    expect(canMarkNoShow(DATE, DINNER, started)).toBe(true);
  });

  it('should refuse one that has not started', () => {
    expect(canMarkNoShow(DATE, DINNER, new Date('2030-06-15T20:00:00'))).toBe(false);
  });

  it.each(['pending', 'cancelled', 'no_show'] as const)('should refuse a %s one', (status) => {
    expect(canMarkNoShow(DATE, { ...DINNER, status }, started)).toBe(false);
  });
});
