import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './utils/setup-app';
import { authenticateUser, createUser } from './utils/auth-helper';
import { CreateMessageDto } from '../src/chat/dto/create-message.dto';
import TestAgent from 'supertest/lib/agent';
import { clearTables } from './utils/clear-table-helper';
import { DataSource } from 'typeorm';
import { Users } from '../src/auth/entities/user.entity';
import { Chats } from '../src/chat/entities/chat.entity';

describe('ChatsController (e2e)', () => {
    let app: INestApplication;
    let agent: TestAgent;
    let user2: string;
    let chatId: string;
    let dataSource: DataSource;

    beforeAll(async () => {
        ({ app } = await createTestApp());
        dataSource = app.get(DataSource);


        await clearTables(dataSource, [Users])

        await createUser(app, {
            username: 'johndoe1',
            email: 'john.doe@example1.com',
            password: 'StrongPassword123!',
        });

        const { token } = await authenticateUser(app, {
            email: 'john.doe@example1.com',
            password: 'StrongPassword123!',
        });

        agent = request.agent(app.getHttpServer());
        agent.auth(token, { type: 'bearer' });

        user2 = await createUser(app, {
            username: 'janedoe1',
            email: 'jane.doe@example1.com',
            password: 'StrongPassword123!',
        });

    });

    afterAll(async () => {
        if (app) {
            await app.close();
        }
    });

    describe('GET /chats/messages?targetUserId', () => {
        it('should return messages of a chat by user ID (200)', () => {
            return agent
                .get('/chats/messages')
                .query({ targetUserId: user2 })
                .expect(200)
                .expect((res) => {
                    expect(Array.isArray(res.body)).toBe(true);
                });
        });
    });

    describe('GET /chats', () => {
        it('should return an array of the user\'s chats (200)', async () => {
            const res = await agent
                .get('/chats')
                .expect(200);
            chatId = res.body[0].id;
            expect(Array.isArray(res.body)).toBe(true);
        });
    });

    describe('GET /chats/messages?chatId', () => {
        it('should return messages of a chat by its ID (200)', () => {
            return agent
                .get('/chats/messages')
                .query({ chatId: chatId })
                .expect(200)
                .expect((res) => {
                    expect(Array.isArray(res.body)).toBe(true);
                });
        });
    })

    describe('POST /chats', () => {
        it('should create a new message (201)', () => {
            return agent
                .post(`/chats/${chatId}`)
                .send({ content: 'Hi' } satisfies CreateMessageDto)
                .expect(201)
                .expect((res) => {
                    expect(res.body).toHaveProperty('id');
                });
        });

        it('should fail validation when payload is invalid since content is empty (400)', () => {
            return agent
                .post(`/chats/${chatId}`)
                .send({ content: '' } satisfies CreateMessageDto)
                .expect(400)
                .expect((res) => {
                    expect(res.body.message[0]).toBe("content should not be empty");
                })
        });

        it('should fail since token isn\'t provided (401)', () => {
            return request(app.getHttpServer())
                .post(`/chats/${chatId}`)
                .send({ content: 'Hi' } satisfies CreateMessageDto)
                .expect(401)
        });
    });
})