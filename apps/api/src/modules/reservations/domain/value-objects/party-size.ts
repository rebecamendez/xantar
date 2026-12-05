import { InvalidPartySizeError } from '../reservation.errors.js';

export class PartySize {
  private constructor(public readonly value: number) {}

  public static of(value: number): PartySize {
    if (!Number.isInteger(value) || value < 1) throw new InvalidPartySizeError(value);
    return new PartySize(value);
  }
}
