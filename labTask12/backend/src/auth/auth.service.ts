import { ConflictException, HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { DataSource, LessThan, MoreThan } from 'typeorm';
import { Account, Session } from './account.entity';

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
function profile(account: Account) {
  return {
    id: account.id,
    email: account.email,
    role: account.id === process.env.ADMIN_USER_ID ? 'admin' : 'customer',
  };
}
export type Profile = ReturnType<typeof profile>;

@Injectable()
export class AuthService {
  constructor(private readonly db: DataSource) {}

  private attempts = new Map<string, number>();
  private resetAt = 0;
  private active = 0;

  async authenticate(email: string, password: string, signup: boolean) {
    if (Date.now() >= this.resetAt) {
      this.attempts.clear();
      this.resetAt = Date.now() + 60000;
    }
    const count = this.attempts.get(email) ?? 0;
    if (count >= 10 || this.active >= 4) {
      throw new HttpException('Too many attempts. Try again in a minute.', 429);
    }
    this.attempts.set(email, count + 1);
    this.active++;
    try {
      const existing = await this.db.getRepository(Account).findOne({
        where: { email }, select: { id: true, email: true, passwordHash: true },
      });
      const [salt, expected] = existing?.passwordHash.split(':') ?? [randomBytes(16).toString('hex')];
      const key = await derive(password, salt);
      let account = existing;
      if (signup) {
        if (existing) throw new ConflictException('Email already registered. Please log in.');
        try {
          account = await this.db.getRepository(Account).save({
            email, passwordHash: salt + ':' + key.toString('hex'),
          });
        } catch (err) {
          if ((err as {code?: string}).code === '23505') throw new ConflictException('Email already registered.');
          throw err;
        }
      } else if (!existing || !timingSafeEqual(key, Buffer.from(expected, 'hex'))) {
        throw new UnauthorizedException('Incorrect email or password.');
      }
      const token = randomBytes(32).toString('hex');
      await this.db.getRepository(Session).delete({ expires: LessThan(new Date()) });
      await this.db.getRepository(Session).insert({
        digest: digest(token), accountId: account!.id, expires: new Date(Date.now() + 86400000),
      });
      return { token, user: profile(account!) };
    } finally {
      this.active--;
    }
  }

  async user(header?: string) {
    const token = header?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    const session = token && await this.db.getRepository(Session).findOneBy({
      digest: digest(token), expires: MoreThan(new Date()),
    });
    const account = session && await this.db.getRepository(Account).findOneBy({ id: session.accountId });
    if (!account) throw new UnauthorizedException('Please log in to continue.');
    return profile(account);
  }

  async logout(header: string) {
    await this.db.getRepository(Session).delete({ digest: digest(header.slice(7)) });
    return { success: true };
  }
}
