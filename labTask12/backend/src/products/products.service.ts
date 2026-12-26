import { Injectable, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductCategory } from './product-category.enum';
import { Product } from './product.entity';

export const SEED_PRODUCTS: Partial<Product>[] = [
  {
    name: 'Cedar incense holder', category: ProductCategory.Home, price: 34, stock: 20,
    image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Linen market tote', category: ProductCategory.Wear, price: 42, stock: 20,
    image: 'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Sienna ceramic mug', category: ProductCategory.Home, price: 28, stock: 20,
    image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'The Sunday notebook', category: ProductCategory.Paper, price: 18, stock: 20,
    image: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Everyday wool cap', category: ProductCategory.Wear, price: 36, stock: 20,
    image: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Wildflower print', category: ProductCategory.Paper, price: 24, stock: 20,
    image: 'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=800&q=85',
  },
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
