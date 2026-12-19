import { Injectable } from '@nestjs/common';

import { assertMayMarkNoShow } from '#modules/reservations/domain/policies/no-show-marking.policy.js';
import { NoShowHistoryPort } from '#modules/reservations/domain/ports/no-show-history.port.js';
import { ReservationRepository } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { ReservationNotFoundError } from '#modules/reservations/domain/reservation.errors.js';
import { Clock } from '#shared/domain/clock.js';
import { UnitOfWork } from '#shared/domain/unit-of-work.js';

import type { MarkNoShowCommand, MarkNoShowResult } from './mark-no-show.command.js';

@Injectable()
export class MarkNoShowUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly noShowHistory: NoShowHistoryPort,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  public execute(command: MarkNoShowCommand): Promise<MarkNoShowResult> {
    return this.unitOfWork.run(async () => {
      const reservation = await this.reservations.findByIdForUpdate(command.restaurantId, command.reservationId);
      if (!reservation) throw new ReservationNotFoundError(command.reservationId);
      assertMayMarkNoShow(reservation, this.clock.now());

      const marked = reservation.markNoShow();
      await this.reservations.save(marked);
      await this.noShowHistory.recordNoShow(marked.customerId);

      return { reservationId: marked.id, status: marked.status };
    });
  }
}
