import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Item } from '../db';
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react';

export function ItemManager() {
  const items = useLiveQuery(() => db.items.toArray()) || [];

  const [isEditing, setIsEditing] = useState<number | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [isCrafted, setIsCrafted] = useState(false);
  const [baseCost, setBaseCost] = useState(0);
  const [laborTime, setLaborTime] = useState(0);
  const [yieldQty, setYieldQty] = useState(1);
  const [draftRequirements, setDraftRequirements] = useState<{ingredientId: number, quantity: number}[]>([]);

  const resetForm = () => {
    setName('');
    setIsCrafted(false);
    setBaseCost(0);
    setLaborTime(0);
    setYieldQty(1);
    setDraftRequirements([]);
    setIsEditing(null);
  };

  const handleEdit = async (item: Item) => {
    setName(item.name);
    setIsCrafted(item.isCrafted);
    setBaseCost(item.baseCost);
    setLaborTime(item.laborTime);
    setYieldQty(item.yieldQty);

    if (item.isCrafted && item.id) {
      const reqs = await db.requirements.where('parentId').equals(item.id).toArray();
      setDraftRequirements(reqs.map(r => ({ ingredientId: r.ingredientId, quantity: r.quantity })));
    } else {
      setDraftRequirements([]);
    }

    setIsEditing(item.id!);
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this item?')) {
      await db.items.delete(id);
      // Clean up requirements where this is parent
      const reqsToDelete = await db.requirements.where('parentId').equals(id).toArray();
      for (const req of reqsToDelete) {
        if (req.id) await db.requirements.delete(req.id);
      }
      // Also it might be an ingredient, but for now we let it be (or should clean up)
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      if (isEditing) {
        await db.items.update(isEditing, {
          name, isCrafted, baseCost, laborTime, yieldQty
        });

        if (isCrafted) {
          // Clear old requirements
          const oldReqs = await db.requirements.where('parentId').equals(isEditing).toArray();
          for (const req of oldReqs) {
            if(req.id) await db.requirements.delete(req.id);
          }
          // Add new ones
          for (const req of draftRequirements) {
             await db.requirements.add({
               parentId: isEditing,
               ingredientId: req.ingredientId,
               quantity: req.quantity
             });
          }
        }
      } else {
        const id = await db.items.add({
          name, isCrafted, baseCost, laborTime, yieldQty
        });

        if (isCrafted) {
          for (const req of draftRequirements) {
             await db.requirements.add({
               parentId: id,
               ingredientId: req.ingredientId,
               quantity: req.quantity
             });
          }
        }
      }
      resetForm();
    } catch (error) {
      console.error(error);
      alert('Error saving item');
    }
  };

  const addDraftRequirement = () => {
    setDraftRequirements([...draftRequirements, { ingredientId: items[0]?.id || 0, quantity: 1 }]);
  };

  const updateDraftRequirement = (index: number, field: 'ingredientId' | 'quantity', value: number) => {
    const newReqs = [...draftRequirements];
    newReqs[index][field] = value;
    setDraftRequirements(newReqs);
  };

  const removeDraftRequirement = (index: number) => {
    const newReqs = [...draftRequirements];
    newReqs.splice(index, 1);
    setDraftRequirements(newReqs);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="md:col-span-1">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">{isEditing ? 'Edit Item' : 'Add New Item'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Name</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" />
            </div>

            <div className="flex items-center">
              <input type="checkbox" id="isCrafted" checked={isCrafted} onChange={e => setIsCrafted(e.target.checked)}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded" />
              <label htmlFor="isCrafted" className="ml-2 block text-sm text-gray-900">Is Crafted Item</label>
            </div>

            {!isCrafted && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Base Cost (Market Price)</label>
                <input type="number" step="0.01" min="0" value={baseCost} onChange={e => setBaseCost(Number(e.target.value))}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" />
              </div>
            )}

            {isCrafted && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Labor Time (s)</label>
                    <input type="number" min="0" value={laborTime} onChange={e => setLaborTime(Number(e.target.value))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Yield Qty</label>
                    <input type="number" min="1" value={yieldQty} onChange={e => setYieldQty(Number(e.target.value))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" />
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-4 mt-4">
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-gray-700">Recipe Requirements</label>
                    <button type="button" onClick={addDraftRequirement} className="text-sm text-indigo-600 hover:text-indigo-900 flex items-center">
                      <Plus size={16} /> Add Ingredient
                    </button>
                  </div>

                  {draftRequirements.map((req, idx) => (
                    <div key={idx} className="flex gap-2 mb-2 items-center">
                      <select value={req.ingredientId} onChange={e => updateDraftRequirement(idx, 'ingredientId', Number(e.target.value))}
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border">
                        <option value={0} disabled>Select item...</option>
                        {items.filter(i => i.id !== isEditing).map(i => (
                          <option key={i.id} value={i.id}>{i.name}</option>
                        ))}
                      </select>
                      <input type="number" min="1" value={req.quantity} onChange={e => updateDraftRequirement(idx, 'quantity', Number(e.target.value))}
                        className="block w-24 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" />
                      <button type="button" aria-label="Remove ingredient" onClick={() => removeDraftRequirement(idx)} className="text-red-500 hover:text-red-700 p-1">
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                  {draftRequirements.length === 0 && <p className="text-xs text-gray-500 italic">No ingredients added.</p>}
                </div>
              </>
            )}

            <div className="flex gap-2 pt-4">
              <button type="submit" className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 text-sm font-medium flex justify-center items-center gap-2">
                <Check size={16} /> {isEditing ? 'Save Changes' : 'Add Item'}
              </button>
              {isEditing && (
                <button type="button" onClick={resetForm} className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300 text-sm font-medium">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="md:col-span-2">
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {items.length === 0 ? (
                  <tr><td colSpan={4} className="px-6 py-4 text-center text-gray-500">No items found. Add one to get started.</td></tr>
                ) : items.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{item.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${item.isCrafted ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800'}`}>
                        {item.isCrafted ? 'Crafted' : 'Raw'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {!item.isCrafted ? (
                        <span>Cost: ${item.baseCost.toFixed(2)}</span>
                      ) : (
                        <span>Yield: {item.yieldQty} | Time: {item.laborTime}s</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button aria-label={`Edit ${item.name}`} onClick={() => handleEdit(item)} className="text-indigo-600 hover:text-indigo-900 mx-2 p-1">
                        <Edit2 size={16} />
                      </button>
                      <button aria-label={`Delete ${item.name}`} onClick={() => handleDelete(item.id!)} className="text-red-600 hover:text-red-900 mx-2 p-1">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
