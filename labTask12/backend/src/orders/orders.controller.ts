import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, SignedIn, AdminOnly } from '../auth/access.guard';
import type { Profile } from '../auth/auth.service';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayNotEmpty, ArrayUnique, IsArray, IsInt, IsObject, IsUUID, Max, Min, ValidateNested,
} from 'class-validator';
import { OrdersService } from './orders.service';

class CartItem {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  id!: number;

  @IsInt()
  @Min(1)
  @Max(1000)
  quantity!: number;
}

export class CheckoutDto {
  @IsUUID('4')
  checkoutId!: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(100)
  @IsObject({ each: true })
  @ArrayUnique((item: CartItem) => item?.id)
  @ValidateNested({ each: true })
  @Type(() => CartItem)
  items!: CartItem[];
}

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get('mine')
  @UseGuards(SignedIn)
  mine(@CurrentUser() user: Profile) { return this.orders.list(user.id); }

  @Get()
  @UseGuards(AdminOnly)
  all() { return this.orders.list(); }

  @Post()
  @UseGuards(SignedIn)
  create(@Body() checkout: CheckoutDto, @CurrentUser() user: Profile) {
    return this.orders.place(checkout, user);
  }
}
