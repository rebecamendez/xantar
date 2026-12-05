import { Module } from '@nestjs/common';

import { AuthModule } from './interfaces/auth/auth.module.js';
import { HttpInterfaceModule } from './interfaces/http/http-interface.module.js';
import { SharedModule } from './shared/shared.module.js';

@Module({
  imports: [SharedModule, AuthModule, HttpInterfaceModule],
})
export class AppModule {}
