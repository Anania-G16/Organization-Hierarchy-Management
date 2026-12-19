import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

import { CreatePositionDto } from './dto/create-position.dto';
import {
  PositionDetailResponseDto,
  PositionResponseDto,
  PositionTreeNodeDto,
} from './dto/position-response.dto';
import { UpdatePositionDto } from './dto/update-position.dto';
import { PositionEntity } from './entities/position.entity';
import { PositionsService, PositionTreeNode } from './positions.service';

@ApiTags('positions')
@Controller('positions')
export class PositionsController {
  constructor(private readonly positionsService: PositionsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new organizational position' })
  @ApiCreatedResponse({
    description: 'Position created successfully',
    type: PositionResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid request payload' })
  @ApiNotFoundResponse({ description: 'Parent position not found' })
  @ApiConflictResponse({
    description: 'A root position already exists',
  })
  create(
    @Body() createPositionDto: CreatePositionDto,
  ): Promise<PositionEntity> {
    return this.positionsService.create(createPositionDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Retrieve organizational hierarchy tree or flat list',
  })
  @ApiQuery({
    name: 'format',
    required: false,
    enum: ['tree', 'flat'],
    description: 'Response format: nested tree (default) or flat list',
  })
  @ApiOkResponse({
    description: 'Positions retrieved successfully',
    type: [PositionTreeNodeDto],
  })
  @ApiBadRequestResponse({ description: 'Invalid format query parameter' })
  findAll(
    @Query('format') format?: string,
  ): Promise<PositionTreeNode[] | PositionEntity[]> {
    if (format === undefined || format === 'tree') {
      return this.positionsService.findAllTree();
    }
    if (format === 'flat') {
      return this.positionsService.findAllFlat();
    }
    throw new BadRequestException('format must be either "tree" or "flat"');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve one position by ID' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({
    description: 'Position retrieved successfully',
    type: PositionDetailResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  @ApiNotFoundResponse({ description: 'Position not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<PositionEntity> {
    return this.positionsService.findOne(id);
  }

  @Get(':id/children')
  @ApiOperation({ summary: 'Retrieve direct children of a position' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({
    description: 'Direct child positions retrieved successfully',
    type: [PositionResponseDto],
  })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  @ApiNotFoundResponse({ description: 'Position not found' })
  findChildren(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PositionEntity[]> {
    return this.positionsService.findChildren(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a position or change its parent' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({
    description: 'Position updated successfully',
    type: PositionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid payload, UUID format, or self-parent assignment',
  })
  @ApiNotFoundResponse({ description: 'Position or parent not found' })
  @ApiConflictResponse({
    description: 'Circular hierarchy or duplicate root conflict',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePositionDto: UpdatePositionDto,
  ): Promise<PositionEntity> {
    return this.positionsService.update(id, updatePositionDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a leaf position (no children allowed)' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiNoContentResponse({ description: 'Position deleted successfully' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  @ApiNotFoundResponse({ description: 'Position not found' })
  @ApiConflictResponse({
    description: 'Cannot delete a position that still has child positions',
  })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.positionsService.remove(id);
  }
}
