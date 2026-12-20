import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { Public } from '../common/decorators/public.decorator';
import { buildVerificationPageHtml } from './templates/verification-page.template';

@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Get('verify-email')
  async verifyEmail(
    @Query('token') token: string,
    @Res() res: Response,
  ): Promise<void> {

    if (!token) {
      res.status(400).type('html').send(
        buildVerificationPageHtml({
          title: 'Invalid Link',
          message: 'This verification link is missing a token. Please request a new one in the app.',
          isSuccess: false,
        }),
      );
      return;
    }

    try {
      await this.authService.verifyEmail(token);
      res.status(200).type('html').send(
        buildVerificationPageHtml({
          title: 'Email Verified!',
          message: 'Your email has been confirmed. You can now return to the app and log in.',
          isSuccess: true,
        }),
      );
    } catch {
      res.status(400).type('html').send(
        buildVerificationPageHtml({
          title: 'Verification Failed',
          message: 'This link may have expired or already been used. Please request a new verification email.',
          isSuccess: false,
        }),
      );
    }
  }

  @Post('signup')
  async signup(@Body() signupDto: SignupDto) {
    return this.authService.signup(signupDto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK) // Sets the response status to 200 OK instead of the standard 201 Created for POSTs
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }
}
