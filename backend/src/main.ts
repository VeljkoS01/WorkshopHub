import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {

    const app = await NestFactory.create(AppModule);

    app.enableCors({
        origin: [
            'http://localhost:4200',
            'http://127.0.0.1:4200'
        ],
        methods: [
            'GET',
            'HEAD',
            'POST',
            'PATCH',
            'DELETE',
            'OPTIONS'
        ],
        allowedHeaders: [
            'Content-Type',
            'Authorization'
        ],
        credentials: false
    });

    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true
        })
    );

    await app.listen(
        process.env.PORT ?? 3000
    );
}

await bootstrap();