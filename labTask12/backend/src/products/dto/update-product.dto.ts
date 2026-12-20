import { Type } from 'class-transformer';
import {
  IsEnum, IsInt, IsNumber, IsOptional, IsPositive, IsString, IsUrl, Min, MinLength,
} from 'class-validator';
import { ProductCategory } from '../product-category.enum';

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsEnum(ProductCategory)
  category?: ProductCategory;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  price?: number;

  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  image?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock?: number;
}
