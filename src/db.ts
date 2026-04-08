import Dexie, { type Table } from 'dexie';

export interface Item {
  id?: number;
  name: string;
  isCrafted: boolean;
  baseCost: number;     // Market price for raw materials
  laborTime: number;    // Seconds per craft action
  yieldQty: number;     // How many produced per craft (e.g., 1 charcoal)
}

export interface RecipeRequirement {
  id?: number;
  parentId: number;     // The ID of the crafted item
  ingredientId: number; // The ID of the ingredient
  quantity: number;     // Amount needed for the recipe
}

export class CraftingDatabase extends Dexie {
  items!: Table<Item>;
  requirements!: Table<RecipeRequirement>;

  constructor() {
    super('RedMCraftingDB');
    this.version(1).stores({
      items: '++id, name, isCrafted',
      requirements: '++id, parentId, ingredientId'
    });
  }
}

export const db = new CraftingDatabase();
