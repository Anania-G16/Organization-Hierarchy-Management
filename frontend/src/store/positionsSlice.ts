import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';

import { extractApiErrorMessage } from '@/services/api';
import { positionsApi } from '@/services/positionsApi';
import {
  CreatePositionPayload,
  findNodeInTree,
  Position,
  PositionDetail,
  PositionTreeNode,
  UpdatePositionPayload,
} from '@/types/position';

interface PositionsState {
  tree: PositionTreeNode[];
  selectedId: string | null;
  selectedDetail: PositionDetail | null;
  loadingTree: boolean;
  loadingDetail: boolean;
  mutating: boolean;
  error: string | null;
}

const initialState: PositionsState = {
  tree: [],
  selectedId: null,
  selectedDetail: null,
  loadingTree: false,
  loadingDetail: false,
  mutating: false,
  error: null,
};

export const fetchPositionsTree = createAsyncThunk<
  PositionTreeNode[],
  void,
  { rejectValue: string }
>('positions/fetchTree', async (_, { rejectWithValue }) => {
  try {
    return await positionsApi.getTree();
  } catch (error) {
    return rejectWithValue(
      extractApiErrorMessage(error, 'Failed to load organizational structure.'),
    );
  }
});

export const fetchPositionDetail = createAsyncThunk<
  PositionDetail,
  string,
  { rejectValue: string }
>('positions/fetchDetail', async (id, { rejectWithValue }) => {
  try {
    return await positionsApi.getById(id);
  } catch (error) {
    return rejectWithValue(
      extractApiErrorMessage(error, 'Failed to load position details.'),
    );
  }
});

export const createPosition = createAsyncThunk<
  { created: Position; tree: PositionTreeNode[] },
  CreatePositionPayload,
  { rejectValue: string }
>('positions/create', async (payload, { rejectWithValue }) => {
  try {
    const created = await positionsApi.create(payload);
    const tree = await positionsApi.getTree();
    return { created, tree };
  } catch (error) {
    return rejectWithValue(
      extractApiErrorMessage(error, 'Failed to create position.'),
    );
  }
});

export const updatePosition = createAsyncThunk<
  { updated: Position; tree: PositionTreeNode[] },
  { id: string; payload: UpdatePositionPayload },
  { rejectValue: string }
>('positions/update', async ({ id, payload }, { rejectWithValue }) => {
  try {
    const updated = await positionsApi.update(id, payload);
    const tree = await positionsApi.getTree();
    return { updated, tree };
  } catch (error) {
    return rejectWithValue(
      extractApiErrorMessage(error, 'Failed to update position.'),
    );
  }
});

export const deletePosition = createAsyncThunk<
  { deletedId: string; tree: PositionTreeNode[] },
  string,
  { rejectValue: string }
>('positions/delete', async (id, { rejectWithValue }) => {
  try {
    await positionsApi.remove(id);
    const tree = await positionsApi.getTree();
    return { deletedId: id, tree };
  } catch (error) {
    return rejectWithValue(
      extractApiErrorMessage(error, 'Failed to delete position.'),
    );
  }
});

const positionsSlice = createSlice({
  name: 'positions',
  initialState,
  reducers: {
    selectPosition(state, action: PayloadAction<string | null>) {
      state.selectedId = action.payload;
      if (action.payload === null) {
        state.selectedDetail = null;
      }
    },
    clearPositionsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPositionsTree.pending, (state) => {
        state.loadingTree = true;
        state.error = null;
      })
      .addCase(fetchPositionsTree.fulfilled, (state, action) => {
        state.loadingTree = false;
        state.tree = action.payload;

        if (action.payload.length === 0) {
          state.selectedId = null;
          state.selectedDetail = null;
          return;
        }

        const stillExists =
          state.selectedId !== null &&
          findNodeInTree(action.payload, state.selectedId) !== null;

        if (!stillExists) {
          state.selectedId = action.payload[0].id;
        }
      })
      .addCase(fetchPositionsTree.rejected, (state, action) => {
        state.loadingTree = false;
        state.error = action.payload ?? 'Failed to load organizational structure.';
      })
      .addCase(fetchPositionDetail.pending, (state) => {
        state.loadingDetail = true;
      })
      .addCase(fetchPositionDetail.fulfilled, (state, action) => {
        state.loadingDetail = false;
        if (state.selectedId === action.payload.id) {
          state.selectedDetail = action.payload;
        }
      })
      .addCase(fetchPositionDetail.rejected, (state, action) => {
        state.loadingDetail = false;
        state.error = action.payload ?? 'Failed to load position details.';
      })
      .addCase(createPosition.pending, (state) => {
        state.mutating = true;
      })
      .addCase(createPosition.fulfilled, (state, action) => {
        state.mutating = false;
        state.tree = action.payload.tree;
        state.selectedId = action.payload.created.id;
      })
      .addCase(createPosition.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(updatePosition.pending, (state) => {
        state.mutating = true;
      })
      .addCase(updatePosition.fulfilled, (state, action) => {
        state.mutating = false;
        state.tree = action.payload.tree;
        state.selectedId = action.payload.updated.id;
      })
      .addCase(updatePosition.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(deletePosition.pending, (state) => {
        state.mutating = true;
      })
      .addCase(deletePosition.fulfilled, (state, action) => {
        state.mutating = false;
        state.tree = action.payload.tree;

        if (state.selectedId === action.payload.deletedId) {
          const fallbackParentId =
            state.selectedDetail?.id === action.payload.deletedId
              ? state.selectedDetail.parentId
              : null;

          if (
            fallbackParentId &&
            findNodeInTree(action.payload.tree, fallbackParentId)
          ) {
            state.selectedId = fallbackParentId;
          } else {
            state.selectedId = action.payload.tree[0]?.id ?? null;
          }

          if (state.selectedId === null) {
            state.selectedDetail = null;
          }
        }
      })
      .addCase(deletePosition.rejected, (state) => {
        state.mutating = false;
      });
  },
});

export const { selectPosition, clearPositionsError } = positionsSlice.actions;
export default positionsSlice.reducer;
