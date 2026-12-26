import { Transform, Type } from 'class-transformer';
import {
  IsEnum, IsInt, IsNumber, IsOptional, IsPositive, IsString, IsUrl, Max, MaxLength, Min, MinLength,
} from 'class-validator';
import { ProductCategory } from '../product-category.enum';

export class CreateProductDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MaxLength(120)
  @MinLength(1)
  name!: string;

  @IsEnum(ProductCategory)
  category!: ProductCategory;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Max(99999999.99)
  @IsPositive()
  price!: number;

  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  image?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  stock?: number;
}
