
import { useEffect, useState } from 'react';

import {
  FileText,
  Upload,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Trash2
} from 'lucide-react';

import api, { getResponseData } from '../services/api';

export default function NextTermMaterials() {
  const [document, setDocument] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [removing, setRemoving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // ==========================================
  // LOAD DOCUMENT
  // ==========================================

  const loadDocument = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await api.get(
        '/public/next-term-materials'
      );

      const data = getResponseData(response);

      setDocument(
        data?.available ? data.document : null
      );
    } catch (err) {
      console.error('Load document error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to load the materials document.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocument();
  }, []);

  // ==========================================
  // UPLOAD OR REPLACE DOCUMENT
  // ==========================================

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!selectedFile) {
      setError('Please select a PDF document.');
      return;
    }

    if (
      selectedFile.type !== 'application/pdf' &&
      !selectedFile.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Only PDF documents are allowed.');
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('The PDF document must not exceed 10 MB.');
      return;
    }

    try {
      setUploading(true);
      setError('');
      setSuccess('');

      const formData = new FormData();

      formData.append('document', selectedFile);

      const response = await api.post(
        '/next-term-materials/upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      const data = getResponseData(response);

      setSuccess(
        data?.message ||
        'Materials document uploaded successfully.'
      );

      setSelectedFile(null);

      const fileInput = document.getElementById(
        'materials-document'
      );

      if (fileInput) {
        fileInput.value = '';
      }

      await loadDocument();
    } catch (err) {
      console.error('Upload document error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to upload the materials document.'
      );
    } finally {
      setUploading(false);
    }
  };

  // ==========================================
  // DOWNLOAD DOCUMENT
  // ==========================================

  const downloadDocument = async () => {
    try {
      setDownloading(true);
      setError('');
      setSuccess('');

      const response = await api.get(
        '/public/next-term-materials/download',
        {
          responseType: 'blob'
        }
      );

      const blob = new Blob(
        [response.data],
        { type: 'application/pdf' }
      );

      const fileUrl = window.URL.createObjectURL(blob);

      const link = document.createElement('a');

      link.href = fileUrl;
      link.download =
        document?.original_name || 'next-term-materials.pdf';

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileUrl);

      setSuccess('Document downloaded successfully.');
    } catch (err) {
      console.error('Download document error:', err);

      let message = 'Unable to download the materials document.';

      if (err.response?.data instanceof Blob) {
        try {
          const responseText = await err.response.data.text();
          const responseData = JSON.parse(responseText);

          message = responseData.message || message;
        } catch {
          // Keep the default error message.
        }
      } else {
        message =
          err.response?.data?.message || message;
      }

      setError(message);
    } finally {
      setDownloading(false);
    }
  };

  // ==========================================
  // REMOVE DOCUMENT
  // ==========================================

  const removeDocument = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to remove the current materials document? This will delete its database record and the PDF file if it exists.'
    );

    if (!confirmed) return;

    try {
      setRemoving(true);
      setError('');
      setSuccess('');

      const response = await api.delete(
        '/next-term-materials'
      );

      const data = getResponseData(response);

      setDocument(null);
      setSelectedFile(null);

      const fileInput = document.getElementById(
        'materials-document'
      );

      if (fileInput) {
        fileInput.value = '';
      }

      setSuccess(
        data?.message ||
        'Materials document removed successfully.'
      );
    } catch (err) {
      console.error('Remove document error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to remove the materials document.'
      );
    } finally {
      setRemoving(false);
    }
  };

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="min-h-screen bg-[#eff4f9] p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">

        {/* PAGE HEADER */}
        <div>
          <h1 className="text-2xl font-bold text-[#173b70] md:text-3xl">
            Next Term Materials
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            Manage the PDF document containing materials
            for the next academic term.
          </p>
        </div>

        {/* ALERT MESSAGES */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />

            <p className="text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0" />

            <p className="text-sm">{success}</p>
          </div>
        )}

        {/* CURRENT DOCUMENT */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#173b70]">
                Current Document
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View, download, or remove the currently uploaded PDF.
              </p>
            </div>

            <button
              type="button"
              onClick={loadDocument}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? 'animate-spin' : ''}
              />

              Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-12 text-slate-500">
              <RefreshCw size={20} className="animate-spin" />

              <span className="text-sm">
                Loading document...
              </span>
            </div>
          ) : document ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 md:p-5">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-xl bg-blue-100 p-3 text-[#173b70]">
                    <FileText size={27} />
                  </div>

                  <div className="min-w-0">
                    <p className="break-all font-semibold text-slate-800">
                      {document.original_name}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {document.file_size
                        ? `${(document.file_size / 1024).toFixed(1)} KB`
                        : 'PDF document'}
                    </p>

                    {document.uploaded_at && (
                      <p className="mt-1 text-xs text-slate-500">
                        Uploaded:{' '}
                        {new Date(
                          document.uploaded_at
                        ).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">

                  <button
                    type="button"
                    onClick={downloadDocument}
                    disabled={downloading || removing}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#173b70] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Download size={16} />

                    {downloading ? 'Downloading...' : 'Download'}
                  </button>

                  <button
                    type="button"
                    onClick={removeDocument}
                    disabled={removing || downloading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 size={16} />

                    {removing ? 'Removing...' : 'Remove Document'}
                  </button>

                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-12 text-center">
              <FileText
                size={38}
                className="mx-auto mb-3 text-slate-400"
              />

              <p className="font-semibold text-slate-700">
                No document available
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Upload a PDF document using the section below.
              </p>
            </div>
          )}
        </div>

        {/* UPLOAD OR REPLACE DOCUMENT */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">

          <div className="mb-5">
            <h2 className="text-lg font-bold text-[#173b70]">
              {document ? 'Replace Document' : 'Upload Document'}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Select a PDF document. Maximum file size is 10 MB.
            </p>
          </div>

          <form onSubmit={handleUpload} className="space-y-5">

            <div>
              <label
                htmlFor="materials-document"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Select PDF Document
              </label>

              <input
                id="materials-document"
                type="file"
                accept=".pdf,application/pdf"
                onChange={(event) => {
                  setSelectedFile(
                    event.target.files?.[0] || null
                  );

                  setError('');
                  setSuccess('');
                }}
                className="block w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-[#173b70] hover:file:bg-blue-100"
              />
            </div>

            {selectedFile && (
              <div className="flex items-center gap-2 rounded-lg bg-blue-50 p-3 text-sm text-[#173b70]">
                <FileText size={18} />

                <span className="break-all">
                  {selectedFile.name}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#f28c28] px-5 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <Upload size={18} />

              {uploading
                ? 'Uploading...'
                : document
                  ? 'Replace Document'
                  : 'Upload Document'}
            </button>

          </form>
        </div>

      </div>
    </div>
  );
}
