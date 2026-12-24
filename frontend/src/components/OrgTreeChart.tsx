'use client';

import { Alert, Button, Skeleton } from '@mantine/core';
import { AlertCircle, GitFork, Plus, RefreshCw } from 'lucide-react';

import { PositionTreeNode } from '@/types/position';

import { OrgTreeNode } from './OrgTreeNode';

interface OrgTreeChartProps {
  tree: PositionTreeNode[];
  loading: boolean;
  error: string | null;
  selectedId: string | null;
  collapsedIds: Set<string>;
  searchQuery: string;
  onSelect: (id: string) => void;
  onToggleCollapse: (id: string) => void;
  onAddChild: (parentId: string) => void;
  onCreateRoot: () => void;
  onRetry: () => void;
}

export function OrgTreeChart({
  tree,
  loading,
  error,
  selectedId,
  collapsedIds,
  searchQuery,
  onSelect,
  onToggleCollapse,
  onAddChild,
  onCreateRoot,
  onRetry,
}: OrgTreeChartProps) {
  return (
    <section className="flex min-h-[500px] flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">
            Organizational Chart
          </h2>
          <p className="text-xs text-slate-500">
            Click any position card to inspect details or manage direct reports
          </p>
        </div>
      </div>

      <div className="relative flex-1 overflow-auto bg-slate-50/70 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] p-6 [background-size:20px_20px]">
        {loading && tree.length === 0 ? (
          <div className="flex flex-col items-center gap-6 py-8">
            <Skeleton height={106} width={208} radius="lg" />
            <div className="flex gap-6">
              <Skeleton height={106} width={208} radius="lg" />
              <Skeleton height={106} width={208} radius="lg" />
            </div>
          </div>
        ) : error && tree.length === 0 ? (
          <div className="mx-auto max-w-md py-12">
            <Alert
              color="red"
              variant="light"
              icon={<AlertCircle size={18} />}
              title="Unable to load hierarchy"
            >
              <p className="mb-3 text-sm">{error}</p>
              <Button
                size="xs"
                variant="light"
                color="red"
                leftSection={<RefreshCw size={14} />}
                onClick={onRetry}
              >
                Retry
              </Button>
            </Alert>
          </div>
        ) : tree.length === 0 ? (
          <div className="flex h-full min-h-[340px] flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <GitFork size={22} />
            </div>
            <h3 className="text-base font-semibold text-slate-800">
              No positions created yet
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Start by creating your organization&apos;s root position (such as
              CEO), then build out teams beneath it.
            </p>
            <Button
              className="mt-4"
              leftSection={<Plus size={16} />}
              onClick={onCreateRoot}
            >
              Create Root Position
            </Button>
          </div>
        ) : (
          <div className="flex min-w-max justify-center pb-6 pt-2">
            {tree.map((rootNode) => (
              <OrgTreeNode
                key={rootNode.id}
                node={rootNode}
                depth={0}
                selectedId={selectedId}
                collapsedIds={collapsedIds}
                searchQuery={searchQuery}
                onSelect={onSelect}
                onToggleCollapse={onToggleCollapse}
                onAddChild={onAddChild}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
