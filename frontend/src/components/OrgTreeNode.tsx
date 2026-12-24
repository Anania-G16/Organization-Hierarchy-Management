'use client';

import { Badge, Tooltip } from '@mantine/core';
import { ChevronDown, ChevronRight, Plus, Users } from 'lucide-react';

import { PositionTreeNode } from '@/types/position';

interface OrgTreeNodeProps {
  node: PositionTreeNode;
  depth: number;
  selectedId: string | null;
  collapsedIds: Set<string>;
  searchQuery: string;
  onSelect: (id: string) => void;
  onToggleCollapse: (id: string) => void;
  onAddChild: (parentId: string) => void;
}

export function OrgTreeNode({
  node,
  depth,
  selectedId,
  collapsedIds,
  searchQuery,
  onSelect,
  onToggleCollapse,
  onAddChild,
}: OrgTreeNodeProps) {
  const isSelected = node.id === selectedId;
  const isRoot = depth === 0;
  const hasChildren = node.children.length > 0;
  const isCollapsed = collapsedIds.has(node.id);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;
  const isMatch =
    isSearching &&
    (node.name.toLowerCase().includes(normalizedQuery) ||
      node.description.toLowerCase().includes(normalizedQuery));

  return (
    <div className="flex flex-col items-center">
      {/* Position Card */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(node.id)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onSelect(node.id);
          }
        }}
        className={`group relative w-52 cursor-pointer overflow-hidden rounded-xl border bg-white text-left transition-all ${
          isSelected
            ? 'border-indigo-500 bg-indigo-50/30 shadow-md ring-2 ring-indigo-500/20'
            : isMatch
              ? 'border-amber-400 shadow-sm ring-2 ring-amber-300/60'
              : 'border-slate-200 shadow-sm hover:border-indigo-300 hover:shadow'
        } ${isSearching && !isMatch && !isSelected ? 'opacity-60' : 'opacity-100'}`}
      >
        {/* Top accent bar */}
        <div
          className={`h-1.5 w-full ${
            isRoot
              ? 'bg-indigo-600'
              : isSelected
                ? 'bg-indigo-500'
                : 'bg-slate-200 group-hover:bg-indigo-300'
          }`}
        />

        <div className="p-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-sm font-semibold text-slate-900">
              {node.name}
            </h3>
            {isRoot && (
              <Badge
                size="xs"
                variant="light"
                color="indigo"
                className="shrink-0"
              >
                Root
              </Badge>
            )}
          </div>

          <p className="mt-1 line-clamp-2 min-h-[2rem] text-xs leading-4 text-slate-500">
            {node.description}
          </p>

          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Users size={12} className="text-slate-400" />
              {node.children.length}{' '}
              {node.children.length === 1 ? 'report' : 'reports'}
            </span>

            <div className="flex items-center gap-1">
              <Tooltip label={`Add child under ${node.name}`} withArrow>
                <button
                  type="button"
                  aria-label={`Add child under ${node.name}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    onAddChild(node.id);
                  }}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                >
                  <Plus size={14} />
                </button>
              </Tooltip>

              {hasChildren && (
                <Tooltip
                  label={isCollapsed ? 'Expand branch' : 'Collapse branch'}
                  withArrow
                >
                  <button
                    type="button"
                    aria-label={
                      isCollapsed
                        ? `Expand ${node.name}`
                        : `Collapse ${node.name}`
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleCollapse(node.id);
                    }}
                    className="inline-flex h-6 items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-medium text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {isCollapsed ? (
                      <ChevronRight size={13} />
                    ) : (
                      <ChevronDown size={13} />
                    )}
                    <span>{node.children.length}</span>
                  </button>
                </Tooltip>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Children Row with Connector Lines */}
      {hasChildren && !isCollapsed && (
        <>
          <div className="h-6 w-0.5 bg-slate-300" aria-hidden="true" />
          <div className="flex items-start justify-center">
            {node.children.map((child, index) => {
              const isFirst = index === 0;
              const isLast = index === node.children.length - 1;
              const hasMultiple = node.children.length > 1;

              return (
                <div
                  key={child.id}
                  className="relative flex flex-col items-center px-3 pt-6"
                >
                  {/* Horizontal connector segment across siblings */}
                  {hasMultiple && (
                    <div
                      aria-hidden="true"
                      className={`absolute top-0 h-0.5 bg-slate-300 ${
                        isFirst
                          ? 'left-1/2 right-0'
                          : isLast
                            ? 'left-0 right-1/2'
                            : 'left-0 right-0'
                      }`}
                    />
                  )}
                  {/* Vertical drop tick to child card */}
                  <div
                    aria-hidden="true"
                    className="absolute left-1/2 top-0 h-6 w-0.5 -translate-x-1/2 bg-slate-300"
                  />

                  <OrgTreeNode
                    node={child}
                    depth={depth + 1}
                    selectedId={selectedId}
                    collapsedIds={collapsedIds}
                    searchQuery={searchQuery}
                    onSelect={onSelect}
                    onToggleCollapse={onToggleCollapse}
                    onAddChild={onAddChild}
                  />
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
