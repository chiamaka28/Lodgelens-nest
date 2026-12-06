import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { LodgesModule } from './lodges/lodges.module';
import { UsersModule } from './users/users.module';
import { NotificationModule } from './notification/notification.module';
import { ReviewsModule } from './reviews/reviews.module';
import { CloudinaryModule } from './common/cloudinary/cloudinary.module';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000, 
        limit: 100,
      },
    ]),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.getOrThrow<string>('DATABASE_URL'),
        ssl: true,
        autoLoadEntities: true,
        synchronize: false,
        extra: {
          connectTimeoutMS: 10000,
        },
      }),
    }),
    AuthModule,
    LodgesModule,
    UsersModule,
    NotificationModule,
    ReviewsModule,
    CloudinaryModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
