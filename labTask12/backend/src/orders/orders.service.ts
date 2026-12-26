import { ConflictException, Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Product } from '../products/product.entity';
import { Order } from './order.entity';
import type { CheckoutDto } from './orders.controller';
import type { Profile } from '../auth/auth.service';

@Injectable()
export class OrdersService {
  constructor(private readonly db: DataSource) {}

  list(customerId?: string) {
    return this.db.getRepository(Order).find({
      where: customerId ? { customerId } : {},
      select: { id: true, createdAt: true, items: true, totalCents: true, customerEmail: true },
      order: { createdAt: 'DESC' },
    });
  }

  async place(input: CheckoutDto, user: Profile) {
    const checkoutId = input.checkoutId.toLowerCase();
    const quantities = new Map(input.items.map(item => [item.id, item.quantity]));
    return this.db.transaction(async manager => {
      // Serialize retries even when the original request is still committing.
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [checkoutId]);
      const previous = await manager.findOneBy(Order, { checkoutId });
      if (previous) {
        if (previous.customerId !== user.id || previous.items.length !== quantities.size ||
            previous.items.some(item => quantities.get(item.id) !== item.quantity)) {
          throw new ConflictException('Checkout ID already used for a different cart.');
        }
        return previous;
      }

      const products = await manager.find(Product, {
        where: { id: In([...quantities.keys()]) },
        order: { id: 'ASC' },
        lock: { mode: 'pessimistic_write' },
      });
      if (products.length !== quantities.size) {
        throw new ConflictException('A product is no longer available. Remove it before checking out.');
      }
      const items = products.map(product => {
        const quantity = quantities.get(product.id)!;
        if (product.stock < quantity) {
          throw new ConflictException(`Only ${product.stock} left for ${product.name}. Please update your cart.`);
        }
        product.stock -= quantity;
        return { id: product.id, name: product.name, quantity, unitPriceCents: Math.round(product.price * 100) };
      });
      const totalCents = items.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0);
      await manager.save(products);
      return manager.save(Order, {
        checkoutId, items, totalCents, customerId: user.id, customerEmail: user.email,
      });
    });
  }
}
