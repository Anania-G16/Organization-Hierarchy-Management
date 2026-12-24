export interface Position {
  id: string;
  name: string;
  description: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PositionDetail extends Position {
  parent: Position | null;
  children: Position[];
}

export interface PositionTreeNode extends Position {
  children: PositionTreeNode[];
}

export interface CreatePositionPayload {
  name: string;
  description: string;
  parentId?: string | null;
}

export interface UpdatePositionPayload {
  name?: string;
  description?: string;
  parentId?: string | null;
}

export interface FlatPositionOption {
  id: string;
  name: string;
  depth: number;
  parentId: string | null;
}

/**
 * Flattens a nested position tree in pre-order while preserving hierarchy depth.
 */
export function flattenPositionTree(
  nodes: PositionTreeNode[],
  depth = 0,
): FlatPositionOption[] {
  const result: FlatPositionOption[] = [];

  for (const node of nodes) {
    result.push({
      id: node.id,
      name: node.name,
      depth,
      parentId: node.parentId,
    });

    if (node.children.length > 0) {
      result.push(...flattenPositionTree(node.children, depth + 1));
    }
  }

  return result;
}

/**
 * Finds a node by ID anywhere inside the nested tree.
 */
export function findNodeInTree(
  nodes: PositionTreeNode[],
  targetId: string,
): PositionTreeNode | null {
  for (const node of nodes) {
    if (node.id === targetId) {
      return node;
    }
    const match = findNodeInTree(node.children, targetId);
    if (match) {
      return match;
    }
  }
  return null;
}

/**
 * Collects a node's own ID and all descendant IDs to prevent circular parent selection.
 */
export function collectSubtreeIds(
  node: PositionTreeNode,
  ids: Set<string> = new Set(),
): Set<string> {
  ids.add(node.id);

  for (const child of node.children) {
    collectSubtreeIds(child, ids);
  }

  return ids;
}

/**
 * Counts total positions across all branches of the tree.
 */
export function countTreeNodes(nodes: PositionTreeNode[]): number {
  let total = 0;
  for (const node of nodes) {
    total += 1 + countTreeNodes(node.children);
  }
  return total;
}

/**
 * Collects all IDs of nodes that have children (useful for Collapse All).
 */
export function collectBranchIds(nodes: PositionTreeNode[]): string[] {
  const ids: string[] = [];
  for (const node of nodes) {
    if (node.children.length > 0) {
      ids.push(node.id, ...collectBranchIds(node.children));
    }
  }
  return ids;
}
