'use client';

import { ActionIcon, Badge, Button, Skeleton, Tooltip } from '@mantine/core';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';

import { PositionDetail } from '@/types/position';

interface PositionDetailsPanelProps {
  detail: PositionDetail | null;
  loading: boolean;
  onSelectPosition: (id: string) => void;
  onAddChild: (parentId: string) => void;
  onEdit: (detail: PositionDetail) => void;
  onDelete: (detail: PositionDetail) => void;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return dateString;
  }
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function PositionDetailsPanel({
  detail,
  loading,
  onSelectPosition,
  onAddChild,
  onEdit,
  onDelete,
}: PositionDetailsPanelProps) {
  return (
    <aside className="flex w-full shrink-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:max-h-full lg:w-[360px] xl:w-[390px]">
      <div className="shrink-0 border-b border-slate-100 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-slate-800">
          Position Details
        </h2>
      </div>

      {loading && !detail ? (
        <div className="space-y-4 p-5">
          <Skeleton height={24} width="65%" />
          <Skeleton height={54} />
          <Skeleton height={44} />
          <Skeleton height={80} />
        </div>
      ) : !detail ? (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <UserCheck size={20} />
          </div>
          <p className="text-sm font-medium text-slate-700">
            No position selected
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Select any position in the chart to view its hierarchy and actions.
          </p>
        </div>
      ) : (
        <div className="subtle-scrollbar flex min-h-0 flex-col justify-between overflow-y-auto overscroll-contain p-5">
          <div className="space-y-5">
            {/* Title & Actions */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-slate-900">
                    {detail.name}
                  </h3>
                  {detail.parentId === null ? (
                    <Badge size="xs" variant="light" color="indigo">
                      Root
                    </Badge>
                  ) : (
                    <Badge size="xs" variant="light" color="gray">
                      Position
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Tooltip label="Edit position">
                  <ActionIcon
                    variant="light"
                    color="indigo"
                    aria-label="Edit position"
                    onClick={() => onEdit(detail)}
                  >
                    <Pencil size={15} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label="Delete position">
                  <ActionIcon
                    variant="light"
                    color="red"
                    aria-label="Delete position"
                    onClick={() => onDelete(detail)}
                  >
                    <Trash2 size={15} />
                  </ActionIcon>
                </Tooltip>
              </div>
            </div>

            {/* Description */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Description
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {detail.description}
              </p>
            </div>

            {/* Parent */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Reports To (Parent)
              </p>
              {detail.parent ? (
                <button
                  type="button"
                  onClick={() => onSelectPosition(detail.parent!.id)}
                  className="mt-1.5 flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700"
                >
                  <span>{detail.parent.name}</span>
                  <ArrowUpRight size={15} className="text-slate-400" />
                </button>
              ) : (
                <div className="mt-1.5 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-500">
                  None — Top-level Root Position
                </div>
              )}
            </div>

            {/* Direct Children */}
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Direct Children
                </p>
                <Badge size="xs" variant="outline" color="gray">
                  {detail.children.length}
                </Badge>
              </div>

              {detail.children.length === 0 ? (
                <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs text-slate-500">
                  <Users size={14} className="text-slate-400" />
                  <span>No direct child positions yet.</span>
                </div>
              ) : (
                <ul className="subtle-scrollbar mt-1.5 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                  {detail.children.map((child) => (
                    <li key={child.id}>
                      <button
                        type="button"
                        onClick={() => onSelectPosition(child.id)}
                        className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate text-sm font-medium text-slate-800">
                            {child.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {child.description}
                          </p>
                        </div>
                        <ArrowRight
                          size={14}
                          className="shrink-0 text-slate-400"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-4">
            <Button
              fullWidth
              variant="light"
              leftSection={<Plus size={16} />}
              onClick={() => onAddChild(detail.id)}
            >
              Add Child Position
            </Button>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Calendar size={12} />
                Created {formatDate(detail.createdAt)}
              </span>
              <span>Updated {formatDate(detail.updatedAt)}</span>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
