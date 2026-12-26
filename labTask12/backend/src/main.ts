import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response, NextFunction } from 'express';
import { join } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors();
  if (process.env.PUBLIC_DEMO === 'true') {
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
      if (process.env.READ_ONLY !== 'true' && req.method === 'POST' &&
          ['/api/products', '/api/orders'].includes(req.path)) return next();
      res.status(403).json({ message: 'This action is disabled on the public store.' });
    });
    app.useStaticAssets(join(__dirname, '..', 'public'));
  }
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
