import {
  MiddlewareConsumer, Module, NestModule,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabaseModule } from './database/database.module';
import { Product } from './products/product.entity';
import { Account, Session } from './auth/account.entity';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { SignedIn, AdminOnly } from './auth/access.guard';
import { Order } from './orders/order.entity';
import { OrdersController } from './orders/orders.controller';
import { OrdersService } from './orders/orders.service';
import { ProductsController } from './products/products.controller';
import { ProductsService } from './products/products.service';
import { RequestContextGuard } from './pipeline/request-context.guard';
import { RequestTimingInterceptor } from './pipeline/request-timing.interceptor';
import { ApiExceptionFilter } from './pipeline/api-exception.filter';
import { RequestContextMiddleware } from './pipeline/request-context.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    TypeOrmModule.forFeature([Product, Order, Account, Session]),
  ],
  controllers: [ProductsController, OrdersController, AuthController],
  providers: [
    AuthService, SignedIn, AdminOnly,
    ProductsService,
    OrdersService,
    { provide: APP_GUARD, useClass: RequestContextGuard },
    { provide: APP_INTERCEPTOR, useClass: RequestTimingInterceptor },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestContextMiddleware)
      .forRoutes(ProductsController, OrdersController, AuthController);
  }
}
