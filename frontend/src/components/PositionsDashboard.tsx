'use client';

import { notifications } from '@mantine/notifications';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchPositionDetail,
  fetchPositionsTree,
  selectPosition,
} from '@/store/positionsSlice';
import {
  collectBranchIds,
  countTreeNodes,
  PositionDetail,
} from '@/types/position';

import { DeletePositionModal } from './DeletePositionModal';
import { OrgHeader } from './OrgHeader';
import { OrgTreeChart } from './OrgTreeChart';
import { PositionDetailsPanel } from './PositionDetailsPanel';
import { PositionFormModal } from './PositionFormModal';

type FormModalState =
  | { opened: false }
  | { opened: true; mode: 'create'; initialParentId: string | null }
  | { opened: true; mode: 'edit'; editingPosition: PositionDetail };

export function PositionsDashboard() {
  const dispatch = useAppDispatch();
  const {
    tree,
    selectedId,
    selectedDetail,
    loadingTree,
    loadingDetail,
    error,
  } = useAppSelector((state) => state.positions);

  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [formModal, setFormModal] = useState<FormModalState>({ opened: false });
  const [deleteTarget, setDeleteTarget] = useState<PositionDetail | null>(null);

  useEffect(() => {
    dispatch(fetchPositionsTree());
  }, [dispatch]);

  useEffect(() => {
    if (selectedId) {
      dispatch(fetchPositionDetail(selectedId));
    }
  }, [dispatch, selectedId]);

  const totalPositions = useMemo(() => countTreeNodes(tree), [tree]);
  const branchIds = useMemo(() => collectBranchIds(tree), [tree]);

  const handleSelectPosition = useCallback(
    (id: string) => {
      dispatch(selectPosition(id));
    },
    [dispatch],
  );

  const handleToggleCollapse = useCallback((id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleExpandAll = useCallback(() => {
    setCollapsedIds(new Set());
  }, []);

  const handleCollapseAll = useCallback(() => {
    setCollapsedIds(new Set(branchIds));
  }, [branchIds]);

  const handleRefresh = useCallback(() => {
    dispatch(fetchPositionsTree());
    if (selectedId) {
      dispatch(fetchPositionDetail(selectedId));
    }
  }, [dispatch, selectedId]);

  const openCreateModal = useCallback((initialParentId: string | null = null) => {
    setFormModal({
      opened: true,
      mode: 'create',
      initialParentId,
    });
  }, []);

  const openEditModal = useCallback((detail: PositionDetail) => {
    setFormModal({
      opened: true,
      mode: 'edit',
      editingPosition: detail,
    });
  }, []);

  const handleMutationSuccess = useCallback(
    (message: string, refreshId?: string) => {
      notifications.show({
        color: 'teal',
        title: 'Success',
        message,
      });
      if (refreshId) {
        dispatch(fetchPositionDetail(refreshId));
      }
    },
    [dispatch],
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:h-screen lg:overflow-hidden">
      <OrgHeader
        totalPositions={totalPositions}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onExpandAll={handleExpandAll}
        onCollapseAll={handleCollapseAll}
        onRefresh={handleRefresh}
        onCreateNew={() => openCreateModal(tree[0]?.id ?? null)}
        loading={loadingTree}
        hasBranches={branchIds.length > 0}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:min-h-0 lg:flex-row lg:items-start lg:overflow-hidden">
        <OrgTreeChart
          tree={tree}
          loading={loadingTree}
          error={error}
          selectedId={selectedId}
          collapsedIds={collapsedIds}
          searchQuery={searchQuery}
          onSelect={handleSelectPosition}
          onToggleCollapse={handleToggleCollapse}
          onAddChild={(parentId) => openCreateModal(parentId)}
          onCreateRoot={() => openCreateModal(null)}
          onRetry={handleRefresh}
        />

        <PositionDetailsPanel
          detail={selectedDetail}
          loading={loadingDetail}
          onSelectPosition={handleSelectPosition}
          onAddChild={(parentId) => openCreateModal(parentId)}
          onEdit={openEditModal}
          onDelete={(detail) => setDeleteTarget(detail)}
        />
      </main>

      <PositionFormModal
        opened={formModal.opened}
        mode={formModal.opened ? formModal.mode : 'create'}
        initialParentId={
          formModal.opened && formModal.mode === 'create'
            ? formModal.initialParentId
            : null
        }
        editingPosition={
          formModal.opened && formModal.mode === 'edit'
            ? formModal.editingPosition
            : null
        }
        onClose={() => setFormModal({ opened: false })}
        onSuccess={handleMutationSuccess}
      />

      <DeletePositionModal
        opened={deleteTarget !== null}
        position={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onSuccess={handleMutationSuccess}
      />
    </div>
  );
}
