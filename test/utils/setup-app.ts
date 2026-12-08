import { Test, TestingModule, TestingModuleBuilder } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../../src/app.module';

export async function createTestApp(
    overrideBuilder?: (builder: TestingModuleBuilder) => TestingModuleBuilder,
): Promise<{ app: INestApplication; moduleFixture: TestingModule }> {
    let builder = Test.createTestingModule({
        imports: [AppModule],
    });

    if (overrideBuilder) {
        builder = overrideBuilder(builder);
    }

    const moduleFixture = await builder.compile();
    const app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
        }),
    );

    await app.init();
    return { app, moduleFixture };
}
