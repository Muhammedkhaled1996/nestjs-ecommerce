import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const port = process.env.PORT ?? 3000
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({
    forbidNonWhitelisted: true,
    stopAtFirstError: true
  }))
  await app.listen(port, () => {
    console.log(`Server is running on port ${port} 👌`);

  });
}
await bootstrap();
