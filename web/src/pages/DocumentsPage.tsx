import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '../api/client';

export const DocumentsPage: React.FC = () => {
  const [documents, setDocuments] = useState<any[]>([]);

  useEffect(() => {
    api.get('/documents').then((res) => setDocuments(res.data)).catch(console.error);
  }, []);

  const handleDownload = async (id: string) => {
    const { data } = await api.get(`/documents/${id}/download-url`);
    window.open(data.downloadUrl, '_blank');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Document Vault (AWS S3)</h2>
        <p className="text-sm text-slate-500">Role-based access controlled documents &amp; version history</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Uploaded By</th>
              <th className="px-4 py-3 font-semibold">Version</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {documents.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">No documents uploaded yet.</td>
              </tr>
            ) : (
              documents.map((doc) => (
                <tr key={doc.id}>
                  <td className="px-4 py-3 font-medium">{doc.title}</td>
                  <td className="px-4 py-3 text-xs">{doc.category}</td>
                  <td className="px-4 py-3 text-xs">{doc.uploadedBy?.fullName || '-'}</td>
                  <td className="px-4 py-3 text-xs">v{doc.currentVersion}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleDownload(doc.id)}
                      className="inline-flex items-center gap-1 text-xs text-rpc-blue hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
