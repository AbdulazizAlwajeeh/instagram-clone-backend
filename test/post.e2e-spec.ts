import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './utils/setup-app';
import { authenticateUser, createUser } from './utils/auth-helper';
import TestAgent from 'supertest/lib/agent';
import { clearTables } from './utils/clear-table-helper';
import { DataSource } from 'typeorm';
import { Users } from '../src/auth/entities/user.entity';
import { Posts } from '../src/post/entities/post.entity';
import { CreatePostDto } from '../src/post/dto/create-post.dto';
import { CreateCommentDto } from '../src/post/dto/create-comment.dto';

describe('ChatsController (e2e)', () => {
    let app: INestApplication;
    let agent: TestAgent;
    let user2: string;
    let post1: Posts;
    let post2: Posts;
    let token2: string;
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

        ({ token: token2 } = await authenticateUser(app, {
            email: 'jane.doe@example1.com',
            password: 'StrongPassword123!',
        }));

    });

    afterAll(async () => {
        if (dataSource?.isInitialized) {
            await clearTables(dataSource, [Posts])
        }

        if (app) {
            await app.close();
        }
    });

    describe('POST /posts', () => {
        it('should return a post (201)', () => {
            return agent
                .post('/posts')
                .send({ caption: 'Hey guys', mediaUrl: 'abcd.com' } satisfies CreatePostDto)
                .expect(201)
                .expect((res) => {
                    post1 = res.body as Posts;
                    expect(res.body).toHaveProperty('id');
                });
        });

        it('should fail if mediaUrl isn\'t provided(400)', () => {
            return agent
                .post('/posts')
                .send({ caption: 'Hey guys' })
                .expect(400)
                .expect((res) => {
                    expect(res.body.message[0]).toBe("mediaUrl should not be empty");
                });
        });

        it('should fail since token isn\'t provided(401)', () => {
            return request(app.getHttpServer())
                .post('/posts')
                .send({ caption: 'Hey guys', mediaUrl: 'abcd.com' } satisfies CreatePostDto)
                .expect(401)
        });
    });

    describe('GET /posts', () => {
        it('should return a post by ID (200)', () => {
            return agent
                .get('/posts')
                .expect(200)
                .query({ id: post1.id })
                .expect((res) => {
                    expect(res.body[0]).toHaveProperty('id');
                });
        });

        it('should return an array of posts (Explore) (200)', async () => {
            const res = await request(app.getHttpServer())
                .post('/posts')
                .send({ caption: 'Hey gals', mediaUrl: 'efg.com' } satisfies CreatePostDto)
                .set('Authorization', `Bearer ${token2}`)
                .expect(201);

            post2 = res.body as Posts;

            await agent
                .get('/posts')
                .expect(200)
                .expect((res) => {
                    expect(Array.isArray(res.body)).toBe(true);
                    expect(res.body[0]).toHaveProperty('id');
                });
        });

        it('should return an array of posts (Feed) (200)', async () => {
            const initialFeed = await agent
                .get('/posts/feed')
                .expect(200);

            const initialPostIds = initialFeed.body.map((post: Posts) => post.id);
            expect(initialPostIds).not.toContain(post2.id);

            await agent
                .post(`/profiles/${user2}/follow`)
                .expect(201);

            const updatedFeed = await agent
                .get('/posts/feed')
                .expect(200);

            const updatedPostIds = updatedFeed.body.map((post: Posts) => post.id);
            expect(updatedPostIds).toContain(post2.id);
        });
    })

    describe('POST /posts/id/like', () => {
        it('should like a post (200)', () => {
            return agent
                .post(`/posts/${post2.id}/like`)
                .expect(200)
                .expect((res) => {
                    expect(res.body).toHaveProperty('id');
                });
        })

        it('should unlike a post (200)', () => {
            return agent
                .post(`/posts/${post2.id}/like`)
                .expect(200)
                .expect((res) => {
                    expect(res.body).not.toHaveProperty('id');
                });
        })
    })

    describe('POST /posts/id/comments', () => {
        it('should comment on a post (201)', () => {
            return agent
                .post(`/posts/${post2.id}/comments`)
                .send({ message: 'Nice photo' } satisfies CreateCommentDto)
                .expect(201)
                .expect((res) => {
                    expect(res.body).toHaveProperty('id');
                });
        })

        it('should fail since the comment is empty (400)', () => {
            return agent
                .post(`/posts/${post2.id}/comments`)
                .send({ message: '' } satisfies CreateCommentDto)
                .expect(400)
                .expect((res) => {
                    expect(res.body.message[0]).toBe('Comment message cannot be empty');
                });
        })
    })

    describe('GET /posts/id/comments', () => {
        it('should return an array of comments (200)', () => {
            return agent
                .get(`/posts/${post2.id}/comments`)
                .expect(200)
                .expect((res) => {
                    expect(Array.isArray(res.body)).toBe(true);
                    expect(res.body[0]).toHaveProperty('id');
                });
        })
    })

    describe('POST /posts/id/report', () => {
        it('should report a post (200)', () => {
            return agent
                .post(`/posts/${post2.id}/report`)
                .expect(200)
                .expect((res) => {
                    expect(res.body).toHaveProperty('id');
                });
        })

        it('should fail since it is already reported (409)', () => {
            return agent
                .post(`/posts/${post2.id}/report`)
                .expect(409)
                .expect((res) => {
                    expect(res.body.message).toBe('You have already reported this post')
                });
        })
    })
})