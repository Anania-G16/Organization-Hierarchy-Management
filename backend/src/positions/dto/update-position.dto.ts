import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class UpdatePositionDto {
  @ApiPropertyOptional({
    example: 'VP of Engineering',
    description: 'Updated name of the organizational position',
    maxLength: 255,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString({ message: 'Position name must be a string' })
  @IsNotEmpty({ message: 'Position name cannot be empty' })
  @MaxLength(255, { message: 'Position name must not exceed 255 characters' })
  name?: string;

  @ApiPropertyOptional({
    example: 'Leads platform and product engineering teams',
    description: 'Updated description of the position',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString({ message: 'Position description must be a string' })
  @IsNotEmpty({ message: 'Position description cannot be empty' })
  description?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description:
      'New parent position UUID, or null to make this a root position',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsUUID('all', { message: 'parentId must be a valid UUID' })
  parentId?: string | null;
}
