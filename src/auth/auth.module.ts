import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from './entities/user.entity';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigType } from '@nestjs/config';
import jwtConfig from '../config/jwt.config';
import { ProfileModule } from '../profile/profile.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from '../common/guards/jwt-authorize.guard';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [TypeOrmModule.forFeature([Users]),
  ConfigModule.forFeature(jwtConfig),
  JwtModule.registerAsync({
    imports: [ConfigModule.forFeature(jwtConfig)],
    inject: [jwtConfig.KEY],
    useFactory: async (jwtCfg: ConfigType<typeof jwtConfig>) => {
      return {
        secret: jwtCfg.secret,
        signOptions: {
          expiresIn: jwtCfg.duration as any,
        },
      };
    },
  }),
    ProfileModule,
    MailModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
  exports: [TypeOrmModule]
})
export class AuthModule { }
