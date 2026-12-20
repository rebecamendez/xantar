import { Injectable } from '@nestjs/common';

import { assertMayCancel } from '#modules/reservations/domain/policies/cancellation.policy.js';
import { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { ReservationNotFoundError } from '#modules/reservations/domain/reservation.errors.js';
import { Clock } from '#shared/domain/clock.js';
import { UnitOfWork } from '#shared/domain/unit-of-work.js';

import type { CancelReservationCommand, CancelReservationResult } from './cancel-reservation.command.js';

@Injectable()
export class CancelReservationUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  public execute(command: CancelReservationCommand): Promise<CancelReservationResult> {
    return this.unitOfWork.run(async () => {
      const reservation = await this.reservations.findByIdForUpdate(command.restaurantId, command.reservationId);
      if (!reservation) throw new ReservationNotFoundError(command.reservationId);
      assertMayCancel(command.actor, reservation, this.clock.now());

      const cancelled = reservation.cancel();
      await this.reservations.save(cancelled);

      return { reservationId: cancelled.id, status: cancelled.status };
    });
  }
}
