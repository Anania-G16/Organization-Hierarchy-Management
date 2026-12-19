import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';

import { PositionEntity } from './entities/position.entity';
import { PositionsService } from './positions.service';

type MockRepository = {
  create: jest.Mock;
  save: jest.Mock;
  find: jest.Mock;
  findOne: jest.Mock;
  count: jest.Mock;
  delete: jest.Mock;
};

const createMockRepository = (): MockRepository => ({
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  count: jest.fn(),
  delete: jest.fn(),
});

const makePosition = (
  overrides: Partial<PositionEntity> = {},
): PositionEntity => {
  const now = new Date('2026-01-01T00:00:00.000Z');
  return {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'CEO',
    description: 'Chief Executive Officer',
    parentId: null,
    parent: null,
    children: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
};

describe('PositionsService', () => {
  let service: PositionsService;
  let repository: MockRepository;

  const ceoId = '11111111-1111-4111-8111-111111111111';
  const ctoId = '22222222-2222-4222-8222-222222222222';
  const leadId = '33333333-3333-4333-8333-333333333333';
  const devId = '44444444-4444-4444-8444-444444444444';
  const missingId = '99999999-9999-4999-8999-999999999999';

  beforeEach(async () => {
    repository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PositionsService,
        {
          provide: getRepositoryToken(PositionEntity),
          useValue: repository,
        },
      ],
    }).compile();

    service = module.get<PositionsService>(PositionsService);
  });

  describe('create', () => {
    it('creates a root position when no root exists', async () => {
      const created = makePosition({ id: ceoId, parentId: null });
      repository.find.mockResolvedValue([]);
      repository.create.mockReturnValue(created);
      repository.save.mockResolvedValue(created);

      const result = await service.create({
        name: 'CEO',
        description: 'Chief Executive Officer',
      });

      expect(repository.find).toHaveBeenCalledTimes(1);
      expect(repository.create).toHaveBeenCalledWith({
        name: 'CEO',
        description: 'Chief Executive Officer',
        parentId: null,
      });
      expect(result).toEqual(created);
    });

    it('creates a child position when the parent exists', async () => {
      const child = makePosition({
        id: ctoId,
        name: 'CTO',
        description: 'Chief Technology Officer',
        parentId: ceoId,
      });
      repository.count.mockResolvedValue(1);
      repository.create.mockReturnValue(child);
      repository.save.mockResolvedValue(child);

      const result = await service.create({
        name: 'CTO',
        description: 'Chief Technology Officer',
        parentId: ceoId,
      });

      expect(repository.count).toHaveBeenCalledWith({ where: { id: ceoId } });
      expect(result).toEqual(child);
    });

    it('throws NotFoundException when parentId does not exist', async () => {
      repository.count.mockResolvedValue(0);

      await expect(
        service.create({
          name: 'CTO',
          description: 'Chief Technology Officer',
          parentId: missingId,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('throws ConflictException when creating a duplicate root position', async () => {
      repository.find.mockResolvedValue([{ id: ceoId }]);

      await expect(
        service.create({
          name: 'Second CEO',
          description: 'Another root',
          parentId: null,
        }),
      ).rejects.toThrow(ConflictException);
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('translates PostgreSQL unique root index violation into ConflictException', async () => {
      const entity = makePosition({ id: ctoId, parentId: null });
      repository.find.mockResolvedValue([]);
      repository.create.mockReturnValue(entity);
      repository.save.mockRejectedValue(
        new QueryFailedError('INSERT INTO positions ...', [], {
          code: '23505',
          constraint: 'UQ_positions_single_root',
        } as unknown as Error),
      );

      await expect(
        service.create({
          name: 'Concurrent CEO',
          description: 'Raced root insert',
          parentId: null,
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findAllTree & queries', () => {
    it('constructs a multi-level hierarchy tree in order', async () => {
      const ceo = makePosition({ id: ceoId, name: 'CEO', parentId: null });
      const cto = makePosition({ id: ctoId, name: 'CTO', parentId: ceoId });
      const lead = makePosition({
        id: leadId,
        name: 'Frontend Lead',
        parentId: ctoId,
      });
      const dev = makePosition({
        id: devId,
        name: 'Frontend Developer',
        parentId: leadId,
      });

      repository.find.mockResolvedValue([ceo, cto, lead, dev]);

      const tree = await service.findAllTree();

      expect(tree).toHaveLength(1);
      expect(tree[0].id).toBe(ceoId);
      expect(tree[0].children).toHaveLength(1);
      expect(tree[0].children[0].id).toBe(ctoId);
      expect(tree[0].children[0].children[0].id).toBe(leadId);
      expect(tree[0].children[0].children[0].children[0].id).toBe(devId);
    });

    it('returns an empty array when no positions exist', async () => {
      repository.find.mockResolvedValue([]);

      const tree = await service.findAllTree();

      expect(tree).toEqual([]);
    });

    it('retrieves a single position with parent and children', async () => {
      const ceo = makePosition({ id: ceoId, name: 'CEO' });
      const lead = makePosition({ id: leadId, name: 'Lead', parentId: ctoId });
      const cto = makePosition({
        id: ctoId,
        name: 'CTO',
        parentId: ceoId,
        parent: ceo,
        children: [lead],
      });
      repository.findOne.mockResolvedValue(cto);

      const result = await service.findOne(ctoId);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { id: ctoId },
        relations: ['parent', 'children'],
      });
      expect(result).toEqual(cto);
    });

    it('throws NotFoundException when findOne cannot find the position', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.findOne(missingId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('retrieves direct children of a position', async () => {
      const cto = makePosition({ id: ctoId, name: 'CTO', parentId: ceoId });
      repository.count.mockResolvedValue(1);
      repository.find.mockResolvedValue([cto]);

      const children = await service.findChildren(ceoId);

      expect(repository.find).toHaveBeenCalledWith({
        where: { parentId: ceoId },
        order: { createdAt: 'ASC', name: 'ASC' },
      });
      expect(children).toEqual([cto]);
    });

    it('throws NotFoundException when requesting children of a missing position', async () => {
      repository.count.mockResolvedValue(0);

      await expect(service.findChildren(missingId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('performs a partial update without modifying parentId', async () => {
      const existing = makePosition({
        id: ctoId,
        name: 'CTO',
        description: 'Old description',
        parentId: ceoId,
      });
      const saved = makePosition({
        ...existing,
        name: 'VP of Engineering',
      });

      repository.findOne.mockResolvedValue(existing);
      repository.save.mockResolvedValue(saved);

      const result = await service.update(ctoId, { name: 'VP of Engineering' });

      expect(repository.find).not.toHaveBeenCalled();
      expect(repository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: ctoId,
          name: 'VP of Engineering',
          description: 'Old description',
          parentId: ceoId,
        }),
      );
      expect(result.name).toBe('VP of Engineering');
    });

    it('moves a position to a valid non-descendant parent', async () => {
      const dev = makePosition({ id: devId, name: 'Dev', parentId: leadId });
      const updated = makePosition({ ...dev, parentId: ctoId });

      repository.findOne.mockResolvedValue(dev);
      repository.find.mockResolvedValue([
        { id: ceoId, parentId: null },
        { id: ctoId, parentId: ceoId },
        { id: leadId, parentId: ctoId },
        { id: devId, parentId: leadId },
      ]);
      repository.save.mockResolvedValue(updated);

      const result = await service.update(devId, { parentId: ctoId });

      expect(result.parentId).toBe(ctoId);
    });

    it('throws NotFoundException when updating a missing position', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(
        service.update(missingId, { name: 'Updated' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when new parentId does not exist', async () => {
      const cto = makePosition({ id: ctoId, parentId: ceoId });
      repository.findOne.mockResolvedValue(cto);
      repository.find.mockResolvedValue([
        { id: ceoId, parentId: null },
        { id: ctoId, parentId: ceoId },
      ]);

      await expect(
        service.update(ctoId, { parentId: missingId }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException on self-parenting', async () => {
      const cto = makePosition({ id: ctoId, parentId: ceoId });
      repository.findOne.mockResolvedValue(cto);

      await expect(service.update(ctoId, { parentId: ctoId })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws ConflictException when assigning a descendant as parent (circular hierarchy)', async () => {
      const cto = makePosition({ id: ctoId, parentId: ceoId });
      repository.findOne.mockResolvedValue(cto);
      repository.find.mockResolvedValue([
        { id: ceoId, parentId: null },
        { id: ctoId, parentId: ceoId },
        { id: leadId, parentId: ctoId },
        { id: devId, parentId: leadId },
      ]);

      await expect(service.update(ctoId, { parentId: devId })).rejects.toThrow(
        ConflictException,
      );
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('throws ConflictException when promoting a child to root while a root already exists', async () => {
      const cto = makePosition({ id: ctoId, parentId: ceoId });
      repository.findOne.mockResolvedValue(cto);
      repository.find.mockResolvedValue([{ id: ceoId }]);

      await expect(service.update(ctoId, { parentId: null })).rejects.toThrow(
        ConflictException,
      );
      expect(repository.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('deletes a leaf position with no children', async () => {
      repository.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
      repository.delete.mockResolvedValue({ affected: 1 });

      await service.remove(devId);

      expect(repository.delete).toHaveBeenCalledWith(devId);
    });

    it('throws ConflictException when deleting a position that has children', async () => {
      repository.count.mockResolvedValueOnce(1).mockResolvedValueOnce(2);

      await expect(service.remove(ctoId)).rejects.toThrow(ConflictException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when deleting a missing position', async () => {
      repository.count.mockResolvedValueOnce(0);

      await expect(service.remove(missingId)).rejects.toThrow(
        NotFoundException,
      );
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });
});
