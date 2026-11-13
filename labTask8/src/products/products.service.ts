import { Injectable, NotFoundException } from '@nestjs/common';

export type ProductCategory = 'home' | 'wear' | 'paper';

export interface Product {
  id: number;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
}

export interface ProductInput {
  name: string;
  category: ProductCategory;
  price: number;
  stock?: number;
}

@Injectable()
export class ProductsService {
  private readonly products: Product[] = [
    { id: 1, name: 'Cedar incense holder', category: 'home', price: 34, stock: 20 },
    { id: 2, name: 'Linen market tote', category: 'wear', price: 42, stock: 20 },
  ];

  private nextId = 3;

  findAll(category?: ProductCategory): Product[] {
    return category
      ? this.products.filter((product) => product.category === category)
      : this.products;
  }

  findOne(id: number): Product {
    const product = this.products.find((item) => item.id === id);
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  create(input: ProductInput): Product {
    const product = { id: this.nextId++, stock: 0, ...input };
    this.products.push(product);
    return product;
  }

  update(id: number, input: Partial<ProductInput>): Product {
    const product = this.findOne(id);
    Object.assign(product, input);
    return product;
  }

  remove(id: number): { message: string } {
    const index = this.products.findIndex((product) => product.id === id);
    if (index < 0) throw new NotFoundException('Product not found');
    this.products.splice(index, 1);
    return { message: 'Product deleted' };
  }
}
