import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { LoginDto } from '../../src/auth/dto/login.dto';
import { SignupDto } from '../../src/auth/dto/signup.dto';

export async function authenticateUser(
    app: INestApplication,
    credentials: { email: string; password: string },
) {

    const { email, password } = credentials;

    const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password } as LoginDto)
        .expect(200);

    return {
        token: loginRes.body.access_token,
    };
}

export async function createUser(
    app: INestApplication,
    credentials: { username: string, email: string; password: string },
): Promise<string> {

    const { username, email, password } = credentials;

    const signupRes = await request(app.getHttpServer())
        .post('/auth/signup')
        .send({ username, email, password } as SignupDto)
        .expect(201);

    return signupRes.body.userId;
}
