import {
  Body, Controller, Delete, Get, Param, ParseEnumPipe, Post, Put, Query,
} from '@nestjs/common';
import { ProductCategory } from './product-category.enum';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ParsePositiveIntPipe } from './pipes/parse-positive-int.pipe';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(
    @Query('category', new ParseEnumPipe(ProductCategory, { optional: true }))
    category?: ProductCategory,
  ) {
    return this.productsService.findAll(category);
  }

  @Get(':id')
  findOne(@Param('id', ParsePositiveIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Post()
  create(@Body() input: CreateProductDto) {
    return this.productsService.create(input);
  }

  @Put(':id')
  update(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Body() input: UpdateProductDto,
  ) {
    return this.productsService.update(id, input);
  }

  @Delete(':id')
  remove(@Param('id', ParsePositiveIntPipe) id: number) {
    return this.productsService.remove(id);
  }
}
