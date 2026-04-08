import { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { resolveOrder, type OrderResolution } from '../lib/resolver';
import { Calculator, DollarSign, Clock, ArrowRight } from 'lucide-react';

export function OrderBuilder() {
  const items = useLiveQuery(() => db.items.filter(i => i.isCrafted).toArray()) || [];

  const [selectedItemId, setSelectedItemId] = useState<number | ''>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [hourlyRate, setHourlyRate] = useState<number>(15); // Default hourly rate
  const [profitMargin, setProfitMargin] = useState<number>(20); // Default 20% margin

  const [travelTime, setTravelTime] = useState<number>(0);
  const [gatheringTime, setGatheringTime] = useState<number>(0);
  const [buyInsteadOfCraft, setBuyInsteadOfCraft] = useState<Set<number>>(new Set());
  const [gatherInsteadOfBuy, setGatherInsteadOfBuy] = useState<Set<number>>(new Set());

  const [resolution, setResolution] = useState<OrderResolution | null>(null);
  const [isResolving, setIsResolving] = useState(false);

  useEffect(() => {
    async function calculate() {
      if (selectedItemId !== '' && quantity > 0) {
        setIsResolving(true);
        const res = await resolveOrder(Number(selectedItemId), quantity, buyInsteadOfCraft);
        setResolution(res);
        setIsResolving(false);
      } else {
        setResolution(null);
      }
    }
    calculate();
  }, [selectedItemId, quantity, buyInsteadOfCraft]);



  let materialCost = 0;
  if (resolution) {
    resolution.rawMaterials.forEach((req, itemId) => {
      if (!gatherInsteadOfBuy.has(itemId)) {
        materialCost += req.quantity * req.item.baseCost;
      }
    });
  }

  const craftingLaborHours = resolution ? resolution.totalLaborTime / 3600 : 0;
  const additionalLaborHours = (travelTime + gatheringTime) / 60;
  const totalLaborHours = craftingLaborHours + additionalLaborHours;

  const craftingLaborValue = craftingLaborHours * hourlyRate;
  const additionalLaborValue = additionalLaborHours * hourlyRate;
  const totalLaborValue = totalLaborHours * hourlyRate;

  const subtotal = materialCost + totalLaborValue;
  const profitAmount = subtotal * (profitMargin / 100);
  const grandTotal = subtotal + profitAmount;
  const unitPrice = quantity > 0 ? grandTotal / quantity : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Settings Panel */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Calculator size={20} className="text-indigo-600" />
            Order Settings
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Select Crafted Item</label>
              <select
                value={selectedItemId}
                onChange={(e) => {
                  setSelectedItemId(Number(e.target.value));
                  setBuyInsteadOfCraft(new Set());
                  setGatherInsteadOfBuy(new Set());
                }}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
              >
                <option value="" disabled>Choose an item...</option>
                {items.map(item => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Target Quantity</label>
              <input
                type="number" min="1"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
              />
            </div>

            <hr className="border-gray-200" />

            <div>
              <label className="block text-sm font-medium text-gray-700">Value of Time ($/hr)</label>
              <p className="text-xs text-gray-500 mb-1">Used to calculate the monetary value of labor (crafting, travel, and gathering).</p>
              <input
                type="number" min="0" step="0.5"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Profit Margin (%)</label>
              <div className="flex items-center gap-4">
                <input
                  type="range" min="0" max="500"
                  value={profitMargin}
                  onChange={(e) => setProfitMargin(Number(e.target.value))}
                  className="mt-1 block w-full"
                />
                <span className="text-sm font-medium w-12 text-right">{profitMargin}%</span>
              </div>
            </div>

            <hr className="border-gray-200" />

            <div>
              <label className="block text-sm font-medium text-gray-700">Travel Time (minutes)</label>
              <p className="text-xs text-gray-500 mb-1">Time spent traveling to and from gathering or shopping locations.</p>
              <input
                type="number" min="0"
                value={travelTime}
                onChange={(e) => setTravelTime(Number(e.target.value))}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Gathering Time (minutes)</label>
              <p className="text-xs text-gray-500 mb-1">Time spent actively collecting raw materials instead of buying them.</p>
              <input
                type="number" min="0"
                value={gatheringTime}
                onChange={(e) => setGatheringTime(Number(e.target.value))}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
              />
            </div>
          </div>
        </div>

        {/* Grand Total Card */}
        {resolution && (
          <div className="bg-indigo-600 text-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4 text-indigo-100">Financial Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-indigo-100">
                <span>Material Cost:</span>
                <span>${materialCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-indigo-100">
                <span>Crafting Labor:</span>
                <span>${craftingLaborValue.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-indigo-100">
                <span>Travel/Gather Labor:</span>
                <span>${additionalLaborValue.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-indigo-200 text-sm">
                <span>Subtotal:</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-green-300">
                <span>Profit ({profitMargin}%):</span>
                <span>+${profitAmount.toFixed(2)}</span>
              </div>
              <hr className="border-indigo-400 my-2" />
              <div className="flex justify-between font-bold text-xl">
                <span>Grand Total:</span>
                <span>${grandTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-indigo-200 text-sm mt-1">
                <span>Price per unit:</span>
                <span>${unitPrice.toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results Panel */}
      <div className="lg:col-span-2 space-y-6">
        {!resolution ? (
          <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
            <Calculator className="mx-auto h-12 w-12 text-gray-300 mb-4" />
            <p className="text-lg font-medium">Select an item and quantity to build an order.</p>
            <p className="text-sm mt-2">The system will recursively calculate all raw materials and crafting steps required.</p>
          </div>
        ) : isResolving ? (
          <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
            <p>Calculating...</p>
          </div>
        ) : (
          <>
            {/* Raw Materials */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
                <DollarSign size={18} className="text-green-600" />
                <h3 className="text-lg font-semibold text-gray-800">Raw Materials Required</h3>
              </div>
              <ul className="divide-y divide-gray-200">
                {Array.from(resolution.rawMaterials.values()).map(req => (
                  <li key={req.item.id} className="px-6 py-3 flex flex-col hover:bg-gray-50">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-gray-900 flex items-center gap-2">
                        {req.item.name}
                        {req.item.isCrafted && buyInsteadOfCraft.has(req.item.id!) && (
                          <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-0.5 rounded">Bought Instead of Crafted</span>
                        )}
                      </span>
                      <div className="text-right">
                        <span className="block text-sm font-bold text-gray-700">{req.quantity}x</span>
                        <span className="block text-xs text-gray-500">
                          {gatherInsteadOfBuy.has(req.item.id!) ? (
                            <span className="line-through">${(req.quantity * req.item.baseCost).toFixed(2)}</span>
                          ) : (
                            <span>${(req.quantity * req.item.baseCost).toFixed(2)}</span>
                          )}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-4">
                      <label className="flex items-center text-sm text-gray-600 cursor-pointer">
                        <input
                          type="checkbox"
                          className="mr-2 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                          checked={gatherInsteadOfBuy.has(req.item.id!)}
                          onChange={(e) => {
                            setGatherInsteadOfBuy(prev => {
                              const next = new Set(prev);
                              if (e.target.checked) next.add(req.item.id!);
                              else next.delete(req.item.id!);
                              return next;
                            });
                          }}
                        />
                        Gathered (No material cost)
                      </label>
                      {req.item.isCrafted && buyInsteadOfCraft.has(req.item.id!) && (
                        <button
                          className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                          onClick={() => {
                            setBuyInsteadOfCraft(prev => {
                              const next = new Set(prev);
                              next.delete(req.item.id!);
                              return next;
                            });
                          }}
                        >
                          Revert to Crafting
                        </button>
                      )}
                    </div>
                  </li>
                ))}
                {resolution.rawMaterials.size === 0 && (
                  <li className="px-6 py-4 text-gray-500 text-center text-sm">No raw materials needed.</li>
                )}
              </ul>
            </div>

            {/* Crafting Steps */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock size={18} className="text-blue-600" />
                  <h3 className="text-lg font-semibold text-gray-800">Work Order Steps</h3>
                </div>
                <span className="text-sm font-medium bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                  Total Time: {Math.floor(resolution.totalLaborTime / 60)}m {resolution.totalLaborTime % 60}s
                </span>
              </div>
              <ul className="divide-y divide-gray-200">
                {resolution.craftingSteps.map((step, idx) => (
                  <li key={step.item.id} className="px-6 py-4 hover:bg-gray-50 flex items-start gap-4">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-md font-bold text-gray-900 flex items-center gap-2">
                            Craft {step.item.name} <ArrowRight size={14} className="text-gray-400" /> Need {step.quantityToCraft}
                          </h4>
                          <p className="text-sm text-gray-600 mt-1">
                            Requires <span className="font-semibold">{step.craftsRequired}</span> crafting actions (Yields {step.item.yieldQty} each).
                          </p>
                        </div>
                        <div className="text-right text-sm text-gray-500 whitespace-nowrap">
                          {step.item.laborTime * step.craftsRequired}s labor
                        </div>
                      </div>
                      {step.item.id !== selectedItemId && (
                        <div className="mt-2">
                          <button
                            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded"
                            onClick={() => {
                              setBuyInsteadOfCraft(prev => {
                                const next = new Set(prev);
                                next.add(step.item.id!);
                                return next;
                              });
                            }}
                          >
                            Buy Instead of Crafting
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
                {resolution.craftingSteps.length === 0 && (
                  <li className="px-6 py-4 text-gray-500 text-center text-sm">No crafting steps needed.</li>
                )}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
