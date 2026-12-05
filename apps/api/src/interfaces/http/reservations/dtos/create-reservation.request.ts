import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsUUID, Matches, Min } from 'class-validator';

import {
  TABLE_ZONES,
  type TableZone,
} from '../../../../modules/reservations/application/create-reservation/create-reservation.command.js';
import { LOCAL_DATE_PATTERN, LOCAL_TIME_PATTERN } from '../../../../shared/domain/local-date-time.js';

export class CreateReservationRequest {
  @ApiProperty({
    format: 'uuid',
    example: '01900000-0000-7000-8000-000000000101',
    description: 'The customer the table is for.',
  })
  @IsUUID()
  public customerId!: string;

  @ApiProperty({ minimum: 1, example: 2 })
  @IsInt()
  @Min(1)
  public partySize!: number;

  @ApiProperty({ example: '2030-06-15', description: "Local date, in the restaurant's time zone." })
  @Matches(LOCAL_DATE_PATTERN, { message: 'date must be YYYY-MM-DD' })
  public date!: string;

  @ApiProperty({ example: '21:00', description: "Local time, in the restaurant's time zone." })
  @Matches(LOCAL_TIME_PATTERN, { message: 'time must be HH:mm' })
  public time!: string;

  @ApiPropertyOptional({ enum: TABLE_ZONES, description: 'Only book in this zone.' })
  @IsOptional()
  @IsIn(TABLE_ZONES)
  public zone?: TableZone;
}
