import type { PartySize } from './value-objects/party-size.js';
import type { TimeSlot } from './value-objects/time-slot.js';

export const RESERVATION_STATUSES = ['pending', 'confirmed', 'cancelled', 'no_show'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

/** The statuses that hold a table. */
export const ACTIVE_STATUSES = ['pending', 'confirmed'] as const satisfies readonly ReservationStatus[];

export interface ReservationProps {
  readonly id: string;
  readonly restaurantId: string;
  readonly tableId: string;
  readonly customerId: string;
  readonly partySize: PartySize;
  readonly slot: TimeSlot;
  readonly status: ReservationStatus;
}

export class Reservation {
  public readonly id: string;
  public readonly restaurantId: string;
  public readonly tableId: string;
  public readonly customerId: string;
  public readonly partySize: PartySize;
  public readonly slot: TimeSlot;
  public readonly status: ReservationStatus;

  private constructor(props: ReservationProps) {
    this.id = props.id;
    this.restaurantId = props.restaurantId;
    this.tableId = props.tableId;
    this.customerId = props.customerId;
    this.partySize = props.partySize;
    this.slot = props.slot;
    this.status = props.status;
  }

  /** A new reservation is confirmed straight away: table assignment is automatic. */
  public static create(props: Omit<ReservationProps, 'status'>): Reservation {
    return new Reservation({ ...props, status: 'confirmed' });
  }

  /** Rebuilds a stored reservation. Only repositories call this. */
  public static restore(props: ReservationProps): Reservation {
    return new Reservation(props);
  }

  public cancel(): Reservation {
    return new Reservation({
      id: this.id,
      restaurantId: this.restaurantId,
      tableId: this.tableId,
      customerId: this.customerId,
      partySize: this.partySize,
      slot: this.slot,
      status: 'cancelled',
    });
  }

  /** The same reservation at another time, for another party, at the table chosen for it. */
  public modify(change: {
    readonly partySize: PartySize;
    readonly slot: TimeSlot;
    readonly tableId: string;
  }): Reservation {
    return new Reservation({
      id: this.id,
      restaurantId: this.restaurantId,
      customerId: this.customerId,
      status: this.status,
      ...change,
    });
  }

  public markNoShow(): Reservation {
    return new Reservation({
      id: this.id,
      restaurantId: this.restaurantId,
      tableId: this.tableId,
      customerId: this.customerId,
      partySize: this.partySize,
      slot: this.slot,
      status: 'no_show',
    });
  }

  public isActive(): boolean {
    return ACTIVE_STATUSES.some((status) => status === this.status);
  }
}
