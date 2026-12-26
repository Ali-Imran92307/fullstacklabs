import { Body, Controller, Post } from '@nestjs/common';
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

  @Post()
  create(@Body() checkout: CheckoutDto) {
    return this.orders.place(checkout);
  }
}
