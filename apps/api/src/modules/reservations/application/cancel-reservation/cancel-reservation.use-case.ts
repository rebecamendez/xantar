import { Injectable } from '@nestjs/common';

import { assertMayCancel } from '#modules/reservations/domain/policies/cancellation.policy.js';
import { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { ReservationNotFoundError } from '#modules/reservations/domain/reservation.errors.js';
import { Clock } from '#shared/domain/clock.js';

import type { CancelReservationCommand, CancelReservationResult } from './cancel-reservation.command.js';

@Injectable()
export class CancelReservationUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly clock: Clock,
  ) {}

  public async execute(command: CancelReservationCommand): Promise<CancelReservationResult> {
    const reservation = await this.reservations.findById(command.restaurantId, command.reservationId);
    if (!reservation) throw new ReservationNotFoundError(command.reservationId);
    assertMayCancel(command.actor, reservation, this.clock.now());

    const cancelled = reservation.cancel();
    await this.reservations.save(cancelled);

    return { reservationId: cancelled.id, status: cancelled.status };
  }
}
