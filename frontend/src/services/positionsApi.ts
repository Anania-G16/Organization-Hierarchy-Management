import {
  CreatePositionPayload,
  Position,
  PositionDetail,
  PositionTreeNode,
  UpdatePositionPayload,
} from '@/types/position';

import { apiClient } from './api';

export const positionsApi = {
  async getTree(): Promise<PositionTreeNode[]> {
    const response = await apiClient.get<PositionTreeNode[]>('/positions');
    return response.data;
  },

  async getById(id: string): Promise<PositionDetail> {
    const response = await apiClient.get<PositionDetail>(`/positions/${id}`);
    return response.data;
  },

  async getChildren(id: string): Promise<Position[]> {
    const response = await apiClient.get<Position[]>(
      `/positions/${id}/children`,
    );
    return response.data;
  },

  async create(payload: CreatePositionPayload): Promise<Position> {
    const response = await apiClient.post<Position>('/positions', payload);
    return response.data;
  },

  async update(id: string, payload: UpdatePositionPayload): Promise<Position> {
    const response = await apiClient.patch<Position>(
      `/positions/${id}`,
      payload,
    );
    return response.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/positions/${id}`);
  },
};
