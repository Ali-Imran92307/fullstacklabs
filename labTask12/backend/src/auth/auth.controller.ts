import { Body, Controller, Get, Headers, Post, UseGuards } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { AuthService, Profile } from './auth.service';
import { CurrentUser, SignedIn } from './access.guard';

class Credentials {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(10, 128)
  password!: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('signup')
  signup(@Body() input: Credentials) {
    return this.auth.authenticate(input.email, input.password, true);
  }

  @Post('login')
  login(@Body() input: Credentials) {
    return this.auth.authenticate(input.email, input.password, false);
  }

  @Get('me')
  @UseGuards(SignedIn)
  me(@CurrentUser() user: Profile) { return user; }

  @Post('logout')
  @UseGuards(SignedIn)
  logout(@Headers('authorization') header: string) {
    return this.auth.logout(header);
  }
}
