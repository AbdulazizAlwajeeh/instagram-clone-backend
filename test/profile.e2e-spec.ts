import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './utils/setup-app';
import { authenticateUser, createUser } from './utils/auth-helper';
import TestAgent from 'supertest/lib/agent';
import { clearTables } from './utils/clear-table-helper';
import { DataSource } from 'typeorm';
import { Users } from '../src/auth/entities/user.entity';

describe('ChatsController (e2e)', () => {
    let app: INestApplication;
    let agent: TestAgent;
    let user2: string;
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

    describe('GET /profiles', () => {
        it('should return a profile (200)', () => {
            return agent
                .get(`/profiles/${user2}`)
                .expect(200)
                .expect((res) => {
                    expect(res.body).toHaveProperty('id');
                })
        })

        it('should fail since profile ID doesn\t exist (404)', () => {
            return agent
                .get('/profiles/3b241101-e2bb-4255-8caf-4136c566a962')
                .expect(404)
                .expect((res) => {
                    expect(res.body.message).toBe('Not Found');
                })
        })
    });

    describe('POST /profiles/id/follow', () => {
        it('should follow a profile (201)', () => {
            return agent
                .post(`/profiles/${user2}/follow`)
                .expect(201)
                .expect((res) => {
                    expect(res.body).toHaveProperty('followerId');
                });
        });

        it('should unfollow a profile (201)', () => {
            return agent
                .post(`/profiles/${user2}/follow`)
                .expect(201)
                .expect((res) => {
                    expect(res.body).toHaveProperty('affected');
                });
        });
    });

    describe('PATCH /profiles', () => {
        it('should update a profile (200)', () => {
            return agent
                .patch('/profiles')
                .send({ avatarUrl: 'avatar.jpg' })
                .expect(200)
                .expect((res) => {
                    expect(res.body).toHaveProperty('id');
                })
        })

        it('should fail since username is already taken (409)', () => {
            return agent
                .patch('/profiles')
                .send({ username: 'janedoe1' })
                .expect(409)
                .expect((res) => {
                    expect(res.body.message).toBe('Username is already taken');
                })
        })
    });
})