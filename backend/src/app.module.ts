import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PositionEntity } from './positions/entities/position.entity';
import { PositionsModule } from './positions/positions.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.getOrThrow<string>('DATABASE_URL'),
        ssl: {
          rejectUnauthorized: false,
        },
        entities: [PositionEntity],
        synchronize: configService.get<string>('NODE_ENV') !== 'production',
      }),
    }),

    PositionsModule,
  ],
})
export class AppModule {}
