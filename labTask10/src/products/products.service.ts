import { Injectable, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductCategory } from './product-category.enum';
import { Product } from './product.entity';

const SEED_PRODUCTS: Partial<Product>[] = [
  { name: 'Cedar incense holder', category: ProductCategory.Home, price: 34, stock: 20 },
  { name: 'Linen market tote', category: ProductCategory.Wear, price: 42, stock: 20 },
];

@Injectable()
export class ProductsService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
  ) {}

  // Seed the starter products once, when the table is empty.
  async onApplicationBootstrap() {
    if ((await this.products.count()) === 0) {
      await this.products.save(this.products.create(SEED_PRODUCTS));
    }
  }

  findAll(category?: ProductCategory): Promise<Product[]> {
    return this.products.find({
      where: category ? { category } : {},
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.products.findOneBy({ id });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  create(input: CreateProductDto): Promise<Product> {
    const product = this.products.create({ ...input, stock: input.stock ?? 0 });
    return this.products.save(product);
  }

  async update(id: number, input: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    this.products.merge(product, input);
    return this.products.save(product);
  }

  async remove(id: number): Promise<{ message: string }> {
    const result = await this.products.delete(id);
    if (!result.affected) throw new NotFoundException('Product not found');
    return { message: 'Product deleted' };
  }
}
