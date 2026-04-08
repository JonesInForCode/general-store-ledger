import React, { useRef } from 'react';
import { db } from '../db';
import { Download, Upload, AlertTriangle } from 'lucide-react';

export function DataManagement() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    try {
      const items = await db.items.toArray();
      const requirements = await db.requirements.toArray();

      const data = {
        version: 1,
        items,
        requirements
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `redm_crafting_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed', error);
      alert('Failed to export data.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('Warning: Importing will OVERWRITE all existing data. Are you sure you want to proceed?')) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const data = JSON.parse(text);

        if (!data.items || !data.requirements) {
          throw new Error("Invalid backup file format");
        }

        await db.transaction('rw', db.items, db.requirements, async () => {
          await db.items.clear();
          await db.requirements.clear();

          await db.items.bulkAdd(data.items);
          await db.requirements.bulkAdd(data.requirements);
        });

        alert('Data imported successfully!');
      } catch (error) {
        console.error('Import failed', error);
        alert('Failed to import data. Please ensure the file is a valid backup.');
      }

      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleClear = async () => {
    if (confirm('DANGER: This will delete ALL items and recipes. This action cannot be undone. Are you absolutely sure?')) {
      if (confirm('Please confirm one more time. Clear all data?')) {
        await db.transaction('rw', db.items, db.requirements, async () => {
          await db.items.clear();
          await db.requirements.clear();
        });
        alert('All data cleared.');
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-2">Data Management</h2>
        <p className="text-gray-600 mb-6">
          Your data is stored locally in your browser. Use these tools to backup your data or move it to another device.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-gray-200 rounded-lg p-6 flex flex-col items-center text-center">
            <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-4">
              <Download size={24} />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Export Data</h3>
            <p className="text-sm text-gray-500 mb-4 flex-1">
              Download a complete JSON backup of all your items and recipes.
            </p>
            <button
              onClick={handleExport}
              className="w-full bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 text-sm font-medium transition-colors"
            >
              Download Backup
            </button>
          </div>

          <div className="border border-gray-200 rounded-lg p-6 flex flex-col items-center text-center">
            <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
              <Upload size={24} />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Import Data</h3>
            <p className="text-sm text-gray-500 mb-4 flex-1">
              Restore from a previous backup file. This will overwrite current data.
            </p>
            <input
              type="file"
              accept=".json"
              ref={fileInputRef}
              onChange={handleImport}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-50 text-sm font-medium transition-colors"
            >
              Upload Backup File
            </button>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-red-100">
          <div className="flex items-start gap-4 p-4 bg-red-50 rounded-lg border border-red-200">
            <AlertTriangle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-sm font-medium text-red-800">Danger Zone</h4>
              <p className="text-sm text-red-600 mt-1 mb-3">
                Wipe all local database tables completely. Make sure you have exported a backup first!
              </p>
              <button
                onClick={handleClear}
                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 text-sm font-medium transition-colors"
              >
                Clear All Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
