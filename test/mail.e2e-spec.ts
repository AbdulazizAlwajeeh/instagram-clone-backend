import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { SMTPServer } from 'smtp-server';
import { simpleParser } from 'mailparser';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { clearTables } from './utils/clear-table-helper';
import { Users } from '../src/auth/entities/user.entity';

describe('Auth Email Flow (SMTP)', () => {
    let app: INestApplication;
    let dataSource: DataSource;
    let smtpServer: SMTPServer;
    let capturedEmails: any[] = [];

    beforeAll(async () => {
        smtpServer = new SMTPServer({
            authOptional: true,
            disabledCommands: ['STARTTLS'],
            onData(stream, session, callback) {
                simpleParser(stream, (err, parsed) => {
                    if (err) return callback(err);
                    capturedEmails.push(parsed);
                    callback();
                });
            },
            onAuth(auth, session, callback) {
                callback(null, { user: auth.username || 'testuser' });
            },
        });

        await new Promise<void>((resolve) => smtpServer.listen(1025, '127.0.0.1', resolve));

        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
        await app.init();

        dataSource = app.get(DataSource);
        await clearTables(dataSource, [Users]);
    });

    beforeEach(async () => {
        capturedEmails = [];
    });

    afterAll(async () => {
        await app.close();
        await new Promise<void>((resolve) => smtpServer.close(resolve));
    });

    it('sends a real verification email on signup and verifies the user via the link', async () => {
        const email = 'newuser@example.com';

        await request(app.getHttpServer())
            .post('/auth/signup')
            .send({ username: 'newuser', email, password: 'Password123!' })
            .expect(201);

        expect(capturedEmails).toHaveLength(1);
        expect(capturedEmails[0].to?.text).toBe(email);
        expect(capturedEmails[0].subject).toBe('Verify your email address');

        const emailText: string = capturedEmails[0].text ?? '';
        const match = emailText.match(/https?:\/\/[^\s]+\/auth\/verify-email\?token=[^\s]+/);
        expect(match).not.toBeNull();

        const verificationUrl = new URL(match![0]);
        const pathWithQuery = `${verificationUrl.pathname}${verificationUrl.search}`;

        const res = await request(app.getHttpServer())
            .get(pathWithQuery)
            .expect(200)
            .expect('Content-Type', /html/);

        expect(res.text).toContain('Email Verified!');

        const user = await dataSource.getRepository(Users).findOneBy({ email });
        expect(user?.isVerified).toBe(true);
    });

    it('redirects with error status when verification token is invalid', async () => {
        const res = await request(app.getHttpServer())
            .get('/auth/verify-email?token=invalid.jwt.token')
            .expect(400)
            .expect('Content-Type', /html/);

        expect(res.text).toContain('Verification Failed');
    });
});
