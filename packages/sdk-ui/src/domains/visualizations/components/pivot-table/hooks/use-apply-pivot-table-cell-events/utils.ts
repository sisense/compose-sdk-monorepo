import type { AbstractDataTreeNode } from './types';

/**
 * Walks up a pivot tree from a node to its ancestor at the given level.
 *
 * @param node - The node to start from.
 * @param level - The tree level to find.
 * @returns The ancestor (or the node itself) at that level, or the root when no node on the path
 *   has that level.
 */
export function getTreeNodeByLevel(node: AbstractDataTreeNode, level: number) {
  let currentNode = node;
  while (currentNode.level !== level && currentNode.parent !== undefined) {
    currentNode = currentNode.parent;
  }
  return currentNode;
}

/**
 * Checks whether a pivot tree node is a subtotal of the given header tree.
 *
 * @param node - The tree node.
 * @param type - The header tree to check: `rows` or `columns`.
 * @returns `true` for a subtotal node of that tree.
 */
export function isSubTotalTreeNode(node: AbstractDataTreeNode, type: 'rows' | 'columns') {
  return node?.metadataType === type && node?.userType === 'subTotal';
}

/**
 * Checks whether a pivot tree node is a grand total of the given header tree.
 *
 * @param node - The tree node.
 * @param type - The header tree to check: `rows` or `columns`.
 * @returns `true` for a grand-total node of that tree.
 */
export function isGrandTotalTreeNode(node: AbstractDataTreeNode, type: 'rows' | 'columns') {
  return node?.metadataType === type && node?.userType === 'grandTotal';
}

/**
 * Safely performs modulo operation, returning 0 if divisor is null/undefined or 0.
 * @param dividend - The dividend number (defaults to 0 if not provided).
 * @param divisor - The divisor number (optional).
 * @returns The result of dividend % divisor, or 0 if divisor is invalid.
 */
export function safeModulo(dividend = 0, divisor?: number): number {
  if (!divisor || divisor === 0) {
    return 0;
  }
  return dividend % divisor;
}
