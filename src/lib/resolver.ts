import { db, type Item, type RecipeRequirement } from '../db';

export interface RawMaterialRequirement {
  item: Item;
  quantity: number;
}

export interface CraftingStep {
  item: Item;
  quantityToCraft: number; // The target quantity we want
  craftsRequired: number;  // How many times we run the recipe
}

export interface OrderResolution {
  rawMaterials: Map<number, RawMaterialRequirement>;
  craftingSteps: CraftingStep[]; // Ordered from leaf to root (bottom-up)
  totalLaborTime: number; // Total seconds
}

export async function resolveOrder(targetItemId: number, desiredQuantity: number, boughtCraftedItems: Set<number> = new Set()): Promise<OrderResolution | null> {
  const targetItem = await db.items.get(targetItemId);
  if (!targetItem) return null;

  // 1. Traverse to build the subgraph (DAG)
  const itemMap = new Map<number, Item>();
  const reqMap = new Map<number, RecipeRequirement[]>();
  const inDegree = new Map<number, number>();

  const bfsQueue = [targetItemId];
  const visited = new Set<number>();

  while (bfsQueue.length > 0) {
    const currentId = bfsQueue.shift()!;
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    const item = await db.items.get(currentId);
    if (item) {
      itemMap.set(currentId, item);
      inDegree.set(currentId, 0); // Initialize in-degree

      if (item.isCrafted && !boughtCraftedItems.has(currentId)) {
        const reqs = await db.requirements.where('parentId').equals(currentId).toArray();
        reqMap.set(currentId, reqs);
        for (const req of reqs) {
          bfsQueue.push(req.ingredientId);
        }
      }
    }
  }

  // Calculate in-degrees based on the edges
  for (const reqs of reqMap.values()) {
    for (const req of reqs) {
      if (inDegree.has(req.ingredientId)) {
        inDegree.set(req.ingredientId, inDegree.get(req.ingredientId)! + 1);
      }
    }
  }

  // 2. Topological Sort (Kahn's algorithm)
  const topoQueue: number[] = [];
  for (const [id, degree] of inDegree.entries()) {
    if (degree === 0) {
      topoQueue.push(id);
    }
  }

  const totalNeeded = new Map<number, number>();
  for (const id of visited) {
    totalNeeded.set(id, 0);
  }
  totalNeeded.set(targetItemId, desiredQuantity);

  const rawMaterials = new Map<number, RawMaterialRequirement>();
  const craftingStepsMap = new Map<number, CraftingStep>();
  let totalLaborTime = 0;

  const processOrder: number[] = [];

  while (topoQueue.length > 0) {
    const currentId = topoQueue.shift()!;
    processOrder.push(currentId);
    const item = itemMap.get(currentId)!;
    const needed = totalNeeded.get(currentId)!;

    // We only process if we actually need some quantity
    if (needed > 0) {
      if (!item.isCrafted || boughtCraftedItems.has(currentId)) {
        rawMaterials.set(currentId, { item, quantity: needed });
      } else {
        const craftsRequired = Math.ceil(needed / item.yieldQty);

        craftingStepsMap.set(currentId, {
          item,
          quantityToCraft: needed,
          craftsRequired
        });

        totalLaborTime += (item.laborTime * craftsRequired);

        const reqs = reqMap.get(currentId) || [];
        for (const req of reqs) {
          const childId = req.ingredientId;
          const additionalNeeded = req.quantity * craftsRequired;
          totalNeeded.set(childId, totalNeeded.get(childId)! + additionalNeeded);
        }
      }
    }

    // Decrement in-degree for children and push to queue if 0
    // Notice this is done regardless of `needed > 0` to ensure the queue continues
    const reqs = reqMap.get(currentId) || [];
    for (const req of reqs) {
      const childId = req.ingredientId;
      inDegree.set(childId, inDegree.get(childId)! - 1);
      if (inDegree.get(childId) === 0) {
        topoQueue.push(childId);
      }
    }
  }

  // Return steps in reverse topological order (bottom-up: dependencies first, then target)
  const craftingSteps = Array.from(craftingStepsMap.values()).reverse();

  return {
    rawMaterials,
    craftingSteps,
    totalLaborTime
  };
}
