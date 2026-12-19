import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreatePositionDto {
  @ApiProperty({
    example: 'CTO',
    description: 'Name of the organizational position',
    maxLength: 255,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Position name must be a string' })
  @IsNotEmpty({ message: 'Position name is required' })
  @MaxLength(255, { message: 'Position name must not exceed 255 characters' })
  name: string;

  @ApiProperty({
    example: 'Chief Technology Officer overseeing all engineering teams',
    description: 'Detailed description of the position',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Position description must be a string' })
  @IsNotEmpty({ message: 'Position description is required' })
  description: string;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description:
      'UUID of the immediate parent position, or null for a root position',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsUUID('all', { message: 'parentId must be a valid UUID' })
  parentId?: string | null;
}
