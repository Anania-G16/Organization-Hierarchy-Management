import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { PositionEntity } from './entities/position.entity';
import { PositionsController } from './positions.controller';
import { PositionsService, PositionTreeNode } from './positions.service';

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

describe('PositionsController', () => {
  let controller: PositionsController;
  let service: {
    create: jest.Mock;
    findAllTree: jest.Mock;
    findAllFlat: jest.Mock;
    findOne: jest.Mock;
    findChildren: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  beforeEach(async () => {
    service = {
      create: jest.fn(),
      findAllTree: jest.fn(),
      findAllFlat: jest.fn(),
      findOne: jest.fn(),
      findChildren: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PositionsController],
      providers: [
        {
          provide: PositionsService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<PositionsController>(PositionsController);
  });

  it('delegates create to PositionsService', async () => {
    const dto = { name: 'CEO', description: 'Chief Executive Officer' };
    const created = makePosition();
    service.create.mockResolvedValue(created);

    const result = await controller.create(dto);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(created);
  });

  it('returns the hierarchy tree by default on findAll', async () => {
    const tree: PositionTreeNode[] = [{ ...makePosition(), children: [] }];
    service.findAllTree.mockResolvedValue(tree);

    const result = await controller.findAll();

    expect(service.findAllTree).toHaveBeenCalledTimes(1);
    expect(service.findAllFlat).not.toHaveBeenCalled();
    expect(result).toEqual(tree);
  });

  it('returns a flat list when format=flat is passed', async () => {
    const flat = [makePosition()];
    service.findAllFlat.mockResolvedValue(flat);

    const result = await controller.findAll('flat');

    expect(service.findAllFlat).toHaveBeenCalledTimes(1);
    expect(service.findAllTree).not.toHaveBeenCalled();
    expect(result).toEqual(flat);
  });

  it('throws BadRequestException for an invalid format query value', () => {
    expect(() => controller.findAll('xml')).toThrow(BadRequestException);
  });

  it('delegates findOne to PositionsService', async () => {
    const pos = makePosition();
    service.findOne.mockResolvedValue(pos);

    const result = await controller.findOne(pos.id);

    expect(service.findOne).toHaveBeenCalledWith(pos.id);
    expect(result).toEqual(pos);
  });

  it('delegates findChildren to PositionsService', async () => {
    const child = makePosition({
      id: '22222222-2222-4222-8222-222222222222',
      name: 'CTO',
      parentId: '11111111-1111-4111-8111-111111111111',
    });
    service.findChildren.mockResolvedValue([child]);

    const result = await controller.findChildren(
      '11111111-1111-4111-8111-111111111111',
    );

    expect(service.findChildren).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
    );
    expect(result).toEqual([child]);
  });

  it('delegates update to PositionsService', async () => {
    const updated = makePosition({ name: 'Managing Director' });
    const dto = { name: 'Managing Director' };
    service.update.mockResolvedValue(updated);

    const result = await controller.update(updated.id, dto);

    expect(service.update).toHaveBeenCalledWith(updated.id, dto);
    expect(result).toEqual(updated);
  });

  it('delegates remove to PositionsService', async () => {
    service.remove.mockResolvedValue(undefined);

    await controller.remove('11111111-1111-4111-8111-111111111111');

    expect(service.remove).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
    );
  });
});
