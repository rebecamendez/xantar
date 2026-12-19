import { Module } from '@nestjs/common';

import { AuthModule } from '#interfaces/auth/auth.module.js';
import { HttpInterfaceModule } from '#interfaces/http/http-interface.module.js';
import { McpInterfaceModule } from '#interfaces/mcp/mcp-interface.module.js';
import { TableUsageModule } from '#modules/restaurants/infrastructure/table-usage.module.js';
import { SharedModule } from '#shared/shared.module.js';

@Module({
  // The logging guards go before AuthModule's, so a refused request is named too.
  imports: [SharedModule, HttpInterfaceModule, McpInterfaceModule, AuthModule, TableUsageModule],
})
export class AppModule {}
