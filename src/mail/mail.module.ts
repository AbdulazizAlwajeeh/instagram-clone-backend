import { Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';
import mailConfig from '../config/mail.config';
import { MailService } from './mail.service';

@Module({
    imports: [
        ConfigModule.forFeature(mailConfig),
        MailerModule.forRootAsync({
            imports: [ConfigModule.forFeature(mailConfig)],
            inject: [mailConfig.KEY],
            useFactory: (config: ConfigType<typeof mailConfig>) => ({
                transport: {
                    host: config.host,
                    port: config.port,
                    secure: config.secure,
                    ...(config.user && config.pass) ?
                        {
                            auth: {
                                user: config.user,
                                pass: config.pass,
                            },
                        } : {}
                },
                defaults: {
                    from: config.from,
                },
            }),
        }),
    ],
    providers: [MailService],
    exports: [MailService],
})
export class MailModule { }