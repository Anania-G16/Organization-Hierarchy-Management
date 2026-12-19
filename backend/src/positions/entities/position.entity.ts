import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

// Protected from TypeORM schema diffing (synchronize: false); created as an
// expression partial unique index on ((1)) WHERE "parentId" IS NULL in PositionsModule.
@Index('UQ_positions_single_root', { synchronize: false })
@Entity('positions')
export class PositionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, nullable: false })
  name: string;

  @Column({ type: 'text', nullable: false })
  description: string;

  @Index()
  @Column({ name: 'parentId', type: 'uuid', nullable: true })
  parentId: string | null;

  @ManyToOne(() => PositionEntity, (position) => position.children, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'parentId' })
  parent: PositionEntity | null;

  @OneToMany(() => PositionEntity, (position) => position.parent)
  children: PositionEntity[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
