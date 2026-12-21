'use client';

import { yupResolver } from '@hookform/resolvers/yup';
import {
  Alert,
  Button,
  Modal,
  Select,
  Textarea,
  TextInput,
} from '@mantine/core';
import { AlertCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import * as yup from 'yup';

import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { createPosition, updatePosition } from '@/store/positionsSlice';
import {
  collectSubtreeIds,
  findNodeInTree,
  flattenPositionTree,
  PositionDetail,
} from '@/types/position';

interface PositionFormValues {
  name: string;
  description: string;
  parentId: string | null;
}

export interface PositionFormModalProps {
  opened: boolean;
  mode: 'create' | 'edit';
  initialParentId?: string | null;
  editingPosition?: PositionDetail | null;
  onClose: () => void;
  onSuccess: (message: string, updatedId?: string) => void;
}

function buildPositionSchema(
  requireParent: boolean,
): yup.ObjectSchema<PositionFormValues> {
  return yup.object({
    name: yup
      .string()
      .trim()
      .required('Position name is required')
      .max(255, 'Position name must not exceed 255 characters'),
    description: yup
      .string()
      .trim()
      .required('Position description is required'),
    parentId: yup
      .string()
      .nullable()
      .defined()
      .test(
        'parent-required',
        'Please select a parent position',
        (value) =>
          !requireParent || (value !== null && value.trim().length > 0),
      ),
  });
}

export function PositionFormModal({
  opened,
  mode,
  initialParentId = null,
  editingPosition = null,
  onClose,
  onSuccess,
}: PositionFormModalProps) {
  const dispatch = useAppDispatch();
  const { tree, mutating } = useAppSelector((state) => state.positions);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const hasExistingRoot = tree.length > 0;
  const isEditingRoot = mode === 'edit' && editingPosition?.parentId === null;
  const requireParent =
    (mode === 'create' && hasExistingRoot) ||
    (mode === 'edit' && !isEditingRoot);

  const schema = useMemo(
    () => buildPositionSchema(requireParent),
    [requireParent],
  );

  const parentOptions = useMemo(() => {
    const flat = flattenPositionTree(tree);
    let excludedIds = new Set<string>();

    if (mode === 'edit' && editingPosition) {
      const node = findNodeInTree(tree, editingPosition.id);
      if (node) {
        excludedIds = collectSubtreeIds(node);
      } else {
        excludedIds = new Set([editingPosition.id]);
      }
    }

    return flat
      .filter((item) => !excludedIds.has(item.id))
      .map((item) => ({
        value: item.id,
        label:
          item.depth > 0
            ? `${'— '.repeat(Math.min(item.depth, 4))}${item.name}`
            : item.name,
      }));
  }, [tree, mode, editingPosition]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PositionFormValues>({
    resolver: yupResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      parentId: null,
    },
  });

  useEffect(() => {
    if (!opened) {
      return;
    }

    setSubmitError(null);

    if (mode === 'edit' && editingPosition) {
      reset({
        name: editingPosition.name,
        description: editingPosition.description,
        parentId: editingPosition.parentId,
      });
      return;
    }

    reset({
      name: '',
      description: '',
      parentId: initialParentId ?? tree[0]?.id ?? null,
    });
  }, [opened, mode, editingPosition, initialParentId, tree, reset]);

  const onSubmit = async (values: PositionFormValues) => {
    setSubmitError(null);

    const payload = {
      name: values.name.trim(),
      description: values.description.trim(),
      parentId: values.parentId || null,
    };

    if (mode === 'create') {
      const result = await dispatch(createPosition(payload));
      if (createPosition.fulfilled.match(result)) {
        onSuccess(`Position "${result.payload.created.name}" created.`);
        onClose();
      } else {
        setSubmitError(result.payload ?? 'Failed to create position.');
      }
      return;
    }

    if (!editingPosition) {
      return;
    }

    const result = await dispatch(
      updatePosition({
        id: editingPosition.id,
        payload,
      }),
    );
    if (updatePosition.fulfilled.match(result)) {
      onSuccess(
        `Position "${result.payload.updated.name}" updated.`,
        result.payload.updated.id,
      );
      onClose();
    } else {
      setSubmitError(result.payload ?? 'Failed to update position.');
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <span className="text-base font-semibold text-slate-900">
          {mode === 'create' ? 'Create Position' : 'Edit Position'}
        </span>
      }
      centered
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {submitError && (
          <Alert
            color="red"
            variant="light"
            icon={<AlertCircle size={16} />}
            title="Could not save position"
          >
            {submitError}
          </Alert>
        )}

        <TextInput
          label="Position Name"
          placeholder="e.g. Chief Technology Officer"
          withAsterisk
          error={errors.name?.message}
          {...register('name')}
        />

        <Textarea
          label="Description"
          placeholder="Describe responsibilities and reporting scope"
          withAsterisk
          minRows={3}
          autosize
          error={errors.description?.message}
          {...register('description')}
        />

        {mode === 'create' && !hasExistingRoot ? (
          <TextInput
            label="Parent Position"
            value="None (Root Position)"
            disabled
            description="No root position exists yet — this will be created as the organization root."
          />
        ) : isEditingRoot ? (
          <TextInput
            label="Parent Position"
            value="None (Root Position)"
            disabled
            description="The single root position cannot report to its own descendants."
          />
        ) : (
          <Controller
            name="parentId"
            control={control}
            render={({ field }) => (
              <Select
                label="Parent Position"
                placeholder="Select parent position"
                withAsterisk
                searchable
                allowDeselect={false}
                data={parentOptions}
                value={field.value}
                onChange={(val) => field.onChange(val)}
                error={errors.parentId?.message}
                description={
                  mode === 'edit'
                    ? 'Self and descendant positions are excluded to prevent circular hierarchy.'
                    : 'Every position below the root reports to one immediate parent.'
                }
              />
            )}
          />
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="default" onClick={onClose} disabled={mutating}>
            Cancel
          </Button>
          <Button type="submit" loading={mutating}>
            {mode === 'create' ? 'Create Position' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
