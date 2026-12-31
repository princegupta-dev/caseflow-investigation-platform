import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';
import { portNumber } from './database/database-options.js';

async function bootstrap() {
  const port = portNumber('PORT', process.env.PORT ?? '3000');
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.enableShutdownHooks();
  await app.listen(port);
}
await bootstrap();
