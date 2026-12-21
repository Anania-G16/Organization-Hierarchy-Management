'use client';

import { Alert, Button, Modal } from '@mantine/core';
import { AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { deletePosition } from '@/store/positionsSlice';
import { PositionDetail } from '@/types/position';

interface DeletePositionModalProps {
  opened: boolean;
  position: PositionDetail | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function DeletePositionModal({
  opened,
  position,
  onClose,
  onSuccess,
}: DeletePositionModalProps) {
  const dispatch = useAppDispatch();
  const mutating = useAppSelector((state) => state.positions.mutating);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (opened) {
      setDeleteError(null);
    }
  }, [opened, position?.id]);

  const handleConfirmDelete = async () => {
    if (!position) {
      return;
    }

    setDeleteError(null);
    const result = await dispatch(deletePosition(position.id));
    if (deletePosition.fulfilled.match(result)) {
      onSuccess(`Position "${position.name}" deleted.`);
      onClose();
    } else {
      setDeleteError(result.payload ?? 'Failed to delete position.');
    }
  };

  const hasChildren = (position?.children.length ?? 0) > 0;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <span className="text-base font-semibold text-slate-900">
          Delete Position
        </span>
      }
      centered
      size="sm"
    >
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-slate-900">
            {position?.name}
          </span>
          ? This action cannot be undone.
        </p>

        {hasChildren && !deleteError && (
          <Alert
            color="orange"
            variant="light"
            icon={<AlertTriangle size={16} />}
            title="Has child positions"
          >
            This position has {position?.children.length} direct child{' '}
            {position?.children.length === 1 ? 'position' : 'positions'}. Reassign
            or delete them first.
          </Alert>
        )}

        {deleteError && (
          <Alert
            color="red"
            variant="light"
            icon={<AlertTriangle size={16} />}
            title="Deletion restricted"
          >
            {deleteError}
          </Alert>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="default" onClick={onClose} disabled={mutating}>
            Cancel
          </Button>
          <Button
            color="red"
            loading={mutating}
            onClick={handleConfirmDelete}
          >
            Delete
          </Button>
        </div>
      </div>
    </Modal>
  );
}
