import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProblemDetailsResponse {
  @ApiProperty({ example: 'urn:xantar:problem:reservation.outside_open_shift' })
  public type!: string;

  @ApiProperty({ example: 'Unprocessable Entity' })
  public title!: string;

  @ApiProperty({ example: 422 })
  public status!: number;

  @ApiPropertyOptional()
  public detail?: string;

  @ApiPropertyOptional({
    description:
      'Stable error code: `auth.*` for authentication and role checks, `<module>.*` for business rules. Clients may branch on it.',
  })
  public code?: string;

  @ApiPropertyOptional({ type: [String], description: 'What is wrong with the input (400 only).' })
  public errors?: string[];
}
