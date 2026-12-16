
import { useEffect, useState } from 'react';
import {
  FileText,
  Upload,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

import api, { getResponseData } from '../services/api';

export default function NextTermMaterials() {
  const [document, setDocument] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadDocument = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(
        '/public/next-term-materials'
      );

      const data = getResponseData(response);

      setDocument(
        data.available ? data.document : null
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load the current document.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocument();
  }, []);

  const handleUpload = async (event) => {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (!selectedFile) {
      setError('Please select a PDF document.');
      return;
    }

    if (
      selectedFile.type !== 'application/pdf' ||
      !selectedFile.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Only PDF documents are allowed.');
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('The PDF must not exceed 10 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('document', selectedFile);

    setUploading(true);

    try {
      const response = await api.post(
        '/next-term-materials/upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      setSuccess(
        getResponseData(response)?.message ||
          'Document uploaded successfully.'
      );

      setSelectedFile(null);

      event.target.reset();

      await loadDocument();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Document upload failed.'
      );
    } finally {
      setUploading(false);
    }
  };

  const downloadDocument = async () => {
    setError('');

    try {
      const response = await api.get(
        '/public/next-term-materials/download',
        { responseType: 'blob' }
      );

      const blobUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');

      link.href = blobUrl;
      link.download = document?.original_name || 'next-term-materials.pdf';

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (err) {
      setError('Unable to download the current document.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl animate-fade-in space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#142B59] to-blue-600 p-7 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <FileText size={34} />

          <div>
            <h1 className="text-2xl font-extrabold">
              Next-Term Materials Collection
            </h1>

            <p className="mt-1 text-sm text-blue-100">
              Upload or replace the materials collection document for parents and students.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={19} />
          {success}
        </div>
      )}

      <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#173b70]">
              Current Document
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              This is the document currently available on Public Home.
            </p>
          </div>

          <button
            type="button"
            onClick={loadDocument}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-blue-200 px-4 py-2 text-sm font-bold text-[#173b70] hover:bg-blue-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">
            Loading document...
          </p>
        ) : document ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-blue-50 p-4">
            <div className="flex items-center gap-3">
              <FileText className="text-red-600" size={32} />

              <div>
                <p className="font-bold text-[#173b70]">
                  {document.original_name}
                </p>

                <p className="text-xs text-slate-500">
                  {(document.file_size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={downloadDocument}
              className="flex items-center gap-2 rounded-xl bg-[#173b70] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
            >
              <Download size={17} />
              Download
            </button>
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-blue-200 p-8 text-center">
            <FileText className="mx-auto text-slate-300" size={40} />

            <p className="mt-3 font-bold text-slate-700">
              No document uploaded yet
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Upload the first Next-Term Materials Collection PDF below.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-[#173b70]">
          Upload or Replace Document
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Select a PDF file. The new document will replace the current one.
        </p>

        <form onSubmit={handleUpload} className="mt-6 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-slate-700">
              Select PDF document
            </span>

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(event) =>
                setSelectedFile(event.target.files?.[0] || null)
              }
              className="block w-full rounded-xl border border-blue-100 p-3 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-bold file:text-[#173b70]"
            />
          </label>

          {selectedFile && (
            <p className="text-sm text-slate-600">
              Selected: <strong>{selectedFile.name}</strong>
            </p>
          )}

          <p className="text-xs text-slate-400">
            PDF only. Maximum file size: 10 MB.
          </p>

          <button
            type="submit"
            disabled={uploading || !selectedFile}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#173b70] to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload size={18} />
            {uploading ? 'Uploading...' : 'Upload Document'}
          </button>
        </form>
      </section>
    </div>
  );
}
