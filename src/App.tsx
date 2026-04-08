import { useState } from 'react';
import { Layers, List, Download } from 'lucide-react';
import { ItemManager } from './components/ItemManager';
import { OrderBuilder } from './components/OrderBuilder';
import { DataManagement } from './components/DataManagement';

type Tab = 'items' | 'order' | 'data';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('items');

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Layers className="text-indigo-600" />
              RedM Crafting Ledger
            </h1>
            <nav className="flex space-x-4">
              <button
                onClick={() => setActiveTab('items')}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'items'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <List size={18} />
                Items & Recipes
              </button>
              <button
                onClick={() => setActiveTab('order')}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'order'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Layers size={18} />
                Order Builder
              </button>
              <button
                onClick={() => setActiveTab('data')}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'data'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Download size={18} />
                Data
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 py-8">
        {activeTab === 'items' && <ItemManager />}
        {activeTab === 'order' && <OrderBuilder />}
        {activeTab === 'data' && <DataManagement />}
      </main>
    </div>
  );
}

export default App;
