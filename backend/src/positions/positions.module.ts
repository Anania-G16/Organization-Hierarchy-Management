import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { PositionEntity } from './entities/position.entity';
import { PositionsController } from './positions.controller';
import { PositionsService } from './positions.service';

@Module({
  imports: [TypeOrmModule.forFeature([PositionEntity])],
  controllers: [PositionsController],
  providers: [PositionsService],
  exports: [TypeOrmModule, PositionsService],
})
export class PositionsModule implements OnModuleInit {
  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit(): Promise<void> {
    // PostgreSQL treats NULLs as distinct in standard UNIQUE("parentId") indexes,
    // so we index a constant expression to enforce at most one root row concurrently.
    await this.dataSource.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS "UQ_positions_single_root" ON "positions" ((1)) WHERE "parentId" IS NULL',
    );
  }
}
