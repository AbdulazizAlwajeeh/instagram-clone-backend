import { BadRequestException, Injectable } from '@nestjs/common';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { Users } from './entities/user.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ProfileService } from '../profile/profile.service';
import { AuthErrorCode, AuthException } from './exceptions/auth.exception';
import { MailService } from '../mail/mail.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Users)
    private readonly userRepo: Repository<Users>,
    private readonly profileService: ProfileService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) { }

  async verifyEmail(token: string): Promise<void> {
    let payload: { sub: string };

    try {
      payload = await this.jwtService.verifyAsync(token);
    } catch {
      throw new BadRequestException('Invalid or expired verification token');
    }


    const user = await this.userRepo.findOne({ where: { id: payload.sub } });

    await this.userRepo.update(user!.id, { isVerified: true });
  }

  async signup(signupDto: SignupDto) {
    const { email, password, username } = signupDto;

    const existingUser = await this.userRepo.findOne({ where: { email } });
    if (existingUser?.isVerified) { throw new AuthException(AuthErrorCode.email_exists); }

    let targetUser = existingUser;

    if (!targetUser) {
      const { isTaken } = await this.profileService.isUsernameTaken(username);
      if (isTaken) { throw new AuthException(AuthErrorCode.username_exists); }

      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = this.userRepo.create({ email, encryptedPassword: hashedPassword });
      targetUser = await this.userRepo.save(newUser);

      await this.profileService.create(targetUser.id, username);
    }

    const token = await this.jwtService.signAsync({ sub: targetUser.id });

    await this.mailService.sendEmailVerificationLink(targetUser.email, token);

    return {
      message: 'User registered successfully',
      userId: targetUser.id
    };
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    const user = await this.userRepo.findOne({ where: { email } });
    if (!user) {
      throw new AuthException(AuthErrorCode.invalid_credentials);
    }

    if (!user.isVerified) {
      throw new AuthException(AuthErrorCode.email_not_confirmed);
    }

    const isPasswordMatching = await bcrypt.compare(password, user.encryptedPassword);
    if (!isPasswordMatching) {
      throw new AuthException(AuthErrorCode.invalid_credentials);
    }

    const payload = { sub: user.id, email: user.email };

    return {
      id: user.id,
      access_token: await this.jwtService.signAsync(payload),
    };
  }
}
