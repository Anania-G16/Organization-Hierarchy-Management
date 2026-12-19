import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, QueryFailedError, Repository } from 'typeorm';

import { CreatePositionDto } from './dto/create-position.dto';
import { UpdatePositionDto } from './dto/update-position.dto';
import { PositionEntity } from './entities/position.entity';

export interface PositionTreeNode {
  id: string;
  name: string;
  description: string;
  parentId: string | null;
  createdAt: Date;
  updatedAt: Date;
  children: PositionTreeNode[];
}

@Injectable()
export class PositionsService {
  constructor(
    @InjectRepository(PositionEntity)
    private readonly positionRepository: Repository<PositionEntity>,
  ) {}

  /**
   * Creates a new position after validating parent existence and the single-root rule.
   */
  async create(dto: CreatePositionDto): Promise<PositionEntity> {
    const parentId = dto.parentId ?? null;

    if (parentId !== null) {
      await this.ensurePositionExists(parentId, 'Parent position');
    } else {
      await this.ensureNoExistingRoot();
    }

    const position = this.positionRepository.create({
      name: dto.name,
      description: dto.description,
      parentId,
    });

    return this.savePosition(position);
  }

  /**
   * Retrieves all positions as a nested hierarchy supporting arbitrary depth.
   */
  async findAllTree(): Promise<PositionTreeNode[]> {
    const positions = await this.findAllFlat();
    return this.buildHierarchyTree(positions);
  }

  /**
   * Retrieves all positions in a flat list ordered consistently.
   */
  async findAllFlat(): Promise<PositionEntity[]> {
    return this.positionRepository.find({
      order: { createdAt: 'ASC', name: 'ASC' },
    });
  }

  /**
   * Retrieves a single position along with its immediate parent and direct children.
   */
  async findOne(id: string): Promise<PositionEntity> {
    const position = await this.positionRepository.findOne({
      where: { id },
      relations: ['parent', 'children'],
    });

    if (!position) {
      throw new NotFoundException(`Position with id "${id}" not found`);
    }

    return position;
  }

  /**
   * Retrieves only the direct children of the specified position.
   */
  async findChildren(id: string): Promise<PositionEntity[]> {
    await this.ensurePositionExists(id, 'Position');

    return this.positionRepository.find({
      where: { parentId: id },
      order: { createdAt: 'ASC', name: 'ASC' },
    });
  }

  /**
   * Updates position details and/or parent while enforcing hierarchy invariants.
   */
  async update(id: string, dto: UpdatePositionDto): Promise<PositionEntity> {
    const position = await this.positionRepository.findOne({
      where: { id },
    });

    if (!position) {
      throw new NotFoundException(`Position with id "${id}" not found`);
    }

    if (dto.parentId !== undefined) {
      if (dto.parentId === id) {
        throw new BadRequestException('A position cannot be its own parent');
      }

      if (dto.parentId === null) {
        if (position.parentId !== null) {
          await this.ensureNoExistingRoot(id);
        }
      } else {
        await this.ensureValidParentAssignment(id, dto.parentId);
      }

      position.parentId = dto.parentId;
    }

    if (dto.name !== undefined) {
      position.name = dto.name;
    }

    if (dto.description !== undefined) {
      position.description = dto.description;
    }

    return this.savePosition(position);
  }

  /**
   * Deletes a position only if it has no direct child positions.
   */
  async remove(id: string): Promise<void> {
    await this.ensurePositionExists(id, 'Position');

    const childrenCount = await this.positionRepository.count({
      where: { parentId: id },
    });

    if (childrenCount > 0) {
      throw new ConflictException(
        'Cannot delete a position that has child positions. Reassign or delete its children first.',
      );
    }

    await this.positionRepository.delete(id);
  }

  private async ensureNoExistingRoot(
    excludePositionId?: string,
  ): Promise<void> {
    const existingRoots = await this.positionRepository.find({
      where: { parentId: IsNull() },
      select: ['id'],
    });

    const hasOtherRoot = existingRoots.some(
      (root) => root.id !== excludePositionId,
    );

    if (hasOtherRoot) {
      throw new ConflictException('Only one root position is allowed');
    }
  }

  private async ensurePositionExists(
    id: string,
    label: 'Position' | 'Parent position',
  ): Promise<void> {
    const count = await this.positionRepository.count({ where: { id } });
    if (count === 0) {
      throw new NotFoundException(`${label} with id "${id}" not found`);
    }
  }

  private async savePosition(
    position: PositionEntity,
  ): Promise<PositionEntity> {
    try {
      return await this.positionRepository.save(position);
    } catch (error) {
      if (this.isUniqueRootViolation(error)) {
        throw new ConflictException('Only one root position is allowed');
      }
      throw error;
    }
  }

  private isUniqueRootViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }
    const driverError = error.driverError as
      | { code?: string; constraint?: string }
      | undefined;
    return (
      driverError?.code === '23505' &&
      (!driverError.constraint ||
        driverError.constraint === 'UQ_positions_single_root')
    );
  }

  /**
   * Loads id/parentId pairs in a single query and walks upward from newParentId
   * to verify the parent exists and is not a descendant of positionId.
   */
  private async ensureValidParentAssignment(
    positionId: string,
    newParentId: string,
  ): Promise<void> {
    const nodes = await this.positionRepository.find({
      select: ['id', 'parentId'],
    });

    const parentById = new Map<string, string | null>();
    for (const node of nodes) {
      parentById.set(node.id, node.parentId);
    }

    if (!parentById.has(newParentId)) {
      throw new NotFoundException(
        `Parent position with id "${newParentId}" not found`,
      );
    }

    const visited = new Set<string>();
    let currentId: string | null = newParentId;

    while (currentId !== null) {
      if (currentId === positionId) {
        throw new ConflictException(
          'A position cannot be assigned to one of its descendants as its parent',
        );
      }

      if (visited.has(currentId)) {
        break;
      }

      visited.add(currentId);
      currentId = parentById.get(currentId) ?? null;
    }
  }

  /**
   * Assembles a nested tree in O(n) time from flat rows using a lookup map.
   */
  private buildHierarchyTree(positions: PositionEntity[]): PositionTreeNode[] {
    const nodeMap = new Map<string, PositionTreeNode>();
    const roots: PositionTreeNode[] = [];

    for (const pos of positions) {
      nodeMap.set(pos.id, {
        id: pos.id,
        name: pos.name,
        description: pos.description,
        parentId: pos.parentId,
        createdAt: pos.createdAt,
        updatedAt: pos.updatedAt,
        children: [],
      });
    }

    for (const pos of positions) {
      const node = nodeMap.get(pos.id);
      if (!node) {
        continue;
      }

      if (pos.parentId && nodeMap.has(pos.parentId)) {
        nodeMap.get(pos.parentId).children.push(node);
      } else {
        roots.push(node);
      }
    }

    return roots;
  }
}
