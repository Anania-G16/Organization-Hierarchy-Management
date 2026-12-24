'use client';

import { ActionIcon, Alert, Button, Skeleton, Tooltip } from '@mantine/core';
import {
  AlertCircle,
  GitFork,
  Maximize2,
  Plus,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { PositionTreeNode } from '@/types/position';

import { OrgTreeNode } from './OrgTreeNode';

const MIN_SCALE = 0.25;
const MAX_SCALE = 2;
const ZOOM_STEP = 0.15;
const WHEEL_ZOOM_SENSITIVITY = 0.0018;
const DRAG_THRESHOLD_PX = 5;
const FIT_PADDING_PX = 36;
const TOP_PADDING_PX = 12;

interface ViewTransform {
  scale: number;
  x: number;
  y: number;
}

interface DragState {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
  hasDragged: boolean;
}

function clampScale(value: number): number {
  const clamped = Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
  return Math.round(clamped * 1000) / 1000;
}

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
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const hasInitializedRef = useRef(false);
  const animateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [view, setView] = useState<ViewTransform>({ scale: 1, x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const hasTree = tree.length > 0;

  const triggerAnimation = useCallback(() => {
    if (animateTimerRef.current) {
      clearTimeout(animateTimerRef.current);
    }
    setIsAnimating(true);
    animateTimerRef.current = setTimeout(() => {
      setIsAnimating(false);
    }, 180);
  }, []);

  useEffect(() => {
    return () => {
      if (animateTimerRef.current) {
        clearTimeout(animateTimerRef.current);
      }
    };
  }, []);

  const centerView = useCallback((scale = 1, verticalCenter = false) => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    const x = Math.round((viewport.clientWidth - content.offsetWidth * scale) / 2);
    const y = Math.round(
      verticalCenter
        ? (viewport.clientHeight - content.offsetHeight * scale) / 2
        : TOP_PADDING_PX,
    );

    setView({ scale, x, y });
  }, []);

  // Center the chart once on initial load so cards start cleanly framed.
  useEffect(() => {
    if (!hasTree) {
      hasInitializedRef.current = false;
      return;
    }
    if (hasInitializedRef.current) return;

    const frame = requestAnimationFrame(() => {
      centerView(1, false);
      hasInitializedRef.current = true;
    });

    return () => cancelAnimationFrame(frame);
  }, [hasTree, centerView]);

  const zoomAtPoint = useCallback(
    (nextScaleRaw: number, clientX?: number, clientY?: number) => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      const rect = viewport.getBoundingClientRect();
      const pivotX = clientX !== undefined ? clientX - rect.left : rect.width / 2;
      const pivotY = clientY !== undefined ? clientY - rect.top : rect.height / 2;

      setView((prev) => {
        const nextScale = clampScale(nextScaleRaw);
        if (nextScale === prev.scale) return prev;

        const worldX = (pivotX - prev.x) / prev.scale;
        const worldY = (pivotY - prev.y) / prev.scale;

        return {
          scale: nextScale,
          x: pivotX - worldX * nextScale,
          y: pivotY - worldY * nextScale,
        };
      });
    },
    [],
  );

  // Wheel panning + Ctrl/Meta wheel (and trackpad pinch) zooming toward cursor.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !hasTree) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      setIsAnimating(false);

      if (event.ctrlKey || event.metaKey) {
        const zoomFactor = Math.exp(-event.deltaY * WHEEL_ZOOM_SENSITIVITY);
        const rect = viewport.getBoundingClientRect();
        const pivotX = event.clientX - rect.left;
        const pivotY = event.clientY - rect.top;

        setView((prev) => {
          const nextScale = clampScale(prev.scale * zoomFactor);
          if (nextScale === prev.scale) return prev;

          const worldX = (pivotX - prev.x) / prev.scale;
          const worldY = (pivotY - prev.y) / prev.scale;

          return {
            scale: nextScale,
            x: pivotX - worldX * nextScale,
            y: pivotY - worldY * nextScale,
          };
        });
        return;
      }

      const deltaX =
        event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX;
      const deltaY = event.shiftKey && event.deltaX === 0 ? 0 : event.deltaY;

      setView((prev) => ({
        ...prev,
        x: prev.x - deltaX,
        y: prev.y - deltaY,
      }));
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
  }, [hasTree]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!hasTree) return;
      if (event.button !== 0 && event.button !== 1) return;

      // Let inner action buttons (add child, expand/collapse) handle their own clicks.
      if (
        event.button === 0 &&
        (event.target as HTMLElement).closest('button')
      ) {
        return;
      }

      // Prevent default browser autoscroll cursor on middle-mouse drag.
      if (event.button === 1) {
        event.preventDefault();
      }

      dragRef.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startX: view.x,
        startY: view.y,
        hasDragged: false,
      };
    },
    [hasTree, view.x, view.y],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const dx = event.clientX - drag.startClientX;
      const dy = event.clientY - drag.startClientY;

      if (!drag.hasDragged) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        drag.hasDragged = true;
        setIsAnimating(false);
        setIsPanning(true);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable.
        }
      }

      setView((prev) => ({
        ...prev,
        x: drag.startX + dx,
        y: drag.startY + dy,
      }));
    },
    [],
  );

  const handlePointerEnd = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      if (drag.hasDragged) {
        suppressClickRef.current = true;
        setIsPanning(false);
        try {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        } catch {
          // Ignore if pointer capture was already released.
        }
        setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }

      dragRef.current = null;
    },
    [],
  );

  const handleClickCapture = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!suppressClickRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClickRef.current = false;
    },
    [],
  );

  const handleZoomIn = useCallback(() => {
    triggerAnimation();
    zoomAtPoint(view.scale + ZOOM_STEP);
  }, [triggerAnimation, zoomAtPoint, view.scale]);

  const handleZoomOut = useCallback(() => {
    triggerAnimation();
    zoomAtPoint(view.scale - ZOOM_STEP);
  }, [triggerAnimation, zoomAtPoint, view.scale]);

  const handleResetView = useCallback(() => {
    triggerAnimation();
    centerView(1, false);
  }, [triggerAnimation, centerView]);

  const handleFitView = useCallback(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    const availableWidth = Math.max(100, viewport.clientWidth - FIT_PADDING_PX * 2);
    const availableHeight = Math.max(100, viewport.clientHeight - FIT_PADDING_PX * 2);
    const contentWidth = content.offsetWidth;
    const contentHeight = content.offsetHeight;
    if (contentWidth === 0 || contentHeight === 0) return;

    const fitScale = clampScale(
      Math.min(availableWidth / contentWidth, availableHeight / contentHeight, 1),
    );

    triggerAnimation();
    centerView(fitScale, true);
  }, [triggerAnimation, centerView]);

  const zoomPercent = Math.round(view.scale * 100);
  const roundedX = Math.round(view.x);
  const roundedY = Math.round(view.y);
  const contentTransform =
    view.scale === 1
      ? `translate(${roundedX}px, ${roundedY}px)`
      : `translate(${roundedX}px, ${roundedY}px) scale(${view.scale})`;

  return (
    <section className="flex h-[560px] min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:h-full lg:min-h-0 lg:flex-1">
      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">
            Organizational Chart
          </h2>
          <p className="text-xs text-slate-500">
            Drag to pan, scroll to move, Ctrl+scroll to zoom · Click a position
            card for details
          </p>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onClickCapture={handleClickCapture}
          style={
            hasTree
              ? { backgroundPosition: `${roundedX}px ${roundedY}px` }
              : undefined
          }
          className={`relative min-h-0 flex-1 overscroll-contain bg-slate-50/70 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px] ${
            hasTree
              ? `touch-none select-none overflow-hidden ${
                  isPanning ? 'cursor-grabbing' : 'cursor-grab'
                }`
              : 'subtle-scrollbar overflow-auto p-6'
          }`}
        >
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
            <div
              ref={contentRef}
              style={{
                transform: contentTransform,
                transformOrigin: '0 0',
              }}
              className={`absolute left-0 top-0 flex w-max gap-6 p-6 ${
                isAnimating ? 'transition-transform duration-150 ease-out' : ''
              }`}
            >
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

        {hasTree && (
          <div
            className="absolute bottom-4 right-4 z-10 flex items-center gap-0.5 rounded-lg border border-slate-200/90 bg-white/95 p-1 shadow-sm backdrop-blur-sm"
            aria-label="Chart zoom and navigation controls"
          >
            <Tooltip label="Zoom out" position="top" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                aria-label="Zoom out"
                disabled={view.scale <= MIN_SCALE}
                onClick={handleZoomOut}
              >
                <ZoomOut size={15} />
              </ActionIcon>
            </Tooltip>

            <Tooltip label="Reset view (100%)" position="top" withArrow>
              <button
                type="button"
                onClick={handleResetView}
                className="min-w-[46px] rounded px-1.5 py-0.5 text-center text-xs font-medium tabular-nums text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                {zoomPercent}%
              </button>
            </Tooltip>

            <Tooltip label="Zoom in" position="top" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                aria-label="Zoom in"
                disabled={view.scale >= MAX_SCALE}
                onClick={handleZoomIn}
              >
                <ZoomIn size={15} />
              </ActionIcon>
            </Tooltip>

            <div className="mx-1 h-4 w-px bg-slate-200" aria-hidden="true" />

            <Tooltip label="Fit chart to view" position="top" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                aria-label="Fit chart to view"
                onClick={handleFitView}
              >
                <Maximize2 size={14} />
              </ActionIcon>
            </Tooltip>
          </div>
        )}
      </div>
    </section>
  );
}
