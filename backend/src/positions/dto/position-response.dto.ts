import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PositionResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'CTO' })
  name: string;

  @ApiProperty({ example: 'Chief Technology Officer' })
  description: string;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  parentId: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class PositionDetailResponseDto extends PositionResponseDto {
  @ApiPropertyOptional({ type: () => PositionResponseDto, nullable: true })
  parent: PositionResponseDto | null;

  @ApiProperty({ type: () => [PositionResponseDto] })
  children: PositionResponseDto[];
}

export class PositionTreeNodeDto extends PositionResponseDto {
  @ApiProperty({ type: () => [PositionTreeNodeDto] })
  children: PositionTreeNodeDto[];
}
