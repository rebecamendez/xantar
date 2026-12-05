import { ApiProperty } from '@nestjs/swagger';

import {
  type CreateReservationResult,
  RESERVATION_STATUSES,
  type ReservationStatus,
} from '../../../../modules/reservations/application/create-reservation/create-reservation.command.js';
import { toLocal } from '../../../../shared/domain/local-date-time.js';

export class CreateReservationResponse {
  @ApiProperty({ format: 'uuid' })
  public id!: string;

  @ApiProperty({ example: 'T3' })
  public tableCode!: string;

  @ApiProperty({ enum: RESERVATION_STATUSES })
  public status!: ReservationStatus;

  @ApiProperty({ format: 'date', example: '2030-06-15', description: "Local date, in the restaurant's time zone." })
  public date!: string;

  @ApiProperty({ example: '21:00', description: "Local time, in the restaurant's time zone." })
  public time!: string;

  @ApiProperty({ example: 'Europe/Madrid', description: "The restaurant's IANA time zone." })
  public timeZone!: string;

  @ApiProperty({ format: 'date-time', example: '2030-06-15T19:00:00Z', description: 'UTC.' })
  public startsAt!: string;

  @ApiProperty({ format: 'date-time', example: '2030-06-15T20:30:00Z', description: 'UTC.' })
  public endsAt!: string;
}

export function toResponse(result: CreateReservationResult): CreateReservationResponse {
  return {
    id: result.reservationId,
    tableCode: result.tableCode,
    status: result.status,
    ...toLocal(result.startsAt, result.timeZone),
    timeZone: result.timeZone,
    startsAt: result.startsAt.toString(),
    endsAt: result.endsAt.toString(),
  };
}
