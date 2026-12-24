'use client';

import { ActionIcon, Badge, Button, TextInput, Tooltip } from '@mantine/core';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Network,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';

interface OrgHeaderProps {
  totalPositions: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onRefresh: () => void;
  onCreateNew: () => void;
  loading: boolean;
  hasBranches: boolean;
}

export function OrgHeader({
  totalPositions,
  searchQuery,
  onSearchChange,
  onExpandAll,
  onCollapseAll,
  onRefresh,
  onCreateNew,
  loading,
  hasBranches,
}: OrgHeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Network size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold text-slate-900 sm:text-lg">
                Organization Structure
              </h1>
              <Badge variant="light" color="indigo" size="sm">
                {totalPositions}{' '}
                {totalPositions === 1 ? 'Position' : 'Positions'}
              </Badge>
            </div>
            <p className="text-xs text-slate-500">
              Perago Information Systems — Hierarchy Management
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <TextInput
            value={searchQuery}
            onChange={(event) => onSearchChange(event.currentTarget.value)}
            placeholder="Filter positions..."
            size="sm"
            className="w-full sm:w-56"
            leftSection={<Search size={15} className="text-slate-400" />}
            rightSection={
              searchQuery ? (
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  size="sm"
                  aria-label="Clear search"
                  onClick={() => onSearchChange('')}
                >
                  <X size={14} />
                </ActionIcon>
              ) : null
            }
          />

          {hasBranches && (
            <div className="flex items-center gap-1">
              <Tooltip label="Expand all branches">
                <ActionIcon
                  variant="default"
                  size="lg"
                  aria-label="Expand all branches"
                  onClick={onExpandAll}
                >
                  <ChevronsUpDown size={16} />
                </ActionIcon>
              </Tooltip>
              <Tooltip label="Collapse all branches">
                <ActionIcon
                  variant="default"
                  size="lg"
                  aria-label="Collapse all branches"
                  onClick={onCollapseAll}
                >
                  <ChevronsDownUp size={16} />
                </ActionIcon>
              </Tooltip>
            </div>
          )}

          <Tooltip label="Refresh hierarchy">
            <ActionIcon
              variant="default"
              size="lg"
              aria-label="Refresh hierarchy"
              onClick={onRefresh}
              loading={loading}
            >
              <RefreshCw size={16} />
            </ActionIcon>
          </Tooltip>

          <Button
            leftSection={<Plus size={16} />}
            onClick={onCreateNew}
            size="sm"
          >
            New Position
          </Button>
        </div>
      </div>
    </header>
  );
}
