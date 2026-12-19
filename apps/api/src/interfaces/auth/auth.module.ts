import { AuthenticationModule, type JwtSignerOptions } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Module } from '@nestjs/common';

import { AppConfig } from '#shared/config/app-config.js';

import { JwtUserProvider } from './authentication/providers/jwt-user.provider.js';
import { ServiceAccountKeyProvider } from './authentication/providers/service-account-key.provider.js';
import { MyReservationsPolicy } from './authorization/my-reservations.policy.js';
import { RestaurantAccessPolicy } from './authorization/restaurant-access.policy.js';

/** Verify only: the identity provider issues the tokens (ADR 0002). */
function accessTokenOptions(config: AppConfig): JwtSignerOptions {
  return { key: config.jwt.secret, issuer: config.jwt.issuer, audience: config.jwt.audience, ttl: '15m' };
}

/** Both guards are global. A handler without `@Can()` refuses everyone, unless it is `@Public()`. */
@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({ accessToken: accessTokenOptions(config), refreshToken: false }),
    }),
    AuthorizationModule.forRoot(),
  ],
  providers: [JwtUserProvider, ServiceAccountKeyProvider, RestaurantAccessPolicy, MyReservationsPolicy],
})
export class AuthModule {}
