
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import api, { getResponseData } from '../services/api';

const MINES_REQUIRED_AMOUNT = 110000;

const TICKET_LOCATIONS = [
  'Gicumbi',
  'Byumba',
  'Kigali',
  'Musanze',
  'Nyagatare',
];

const SECTION_CONFIG = {
  mines: {
    title: 'Mines Payments',
    description: 'Monitor student Mines contributions, recorded amounts and outstanding balances.',
    endpoint: '/finance/mines',
    icon: '💰',
  },
  tickets: {
    title: 'Tickets Payments',
    description: 'Monitor student transport ticket records and recorded amounts.',
    endpoint: '/finance/tickets',
    icon: '🎫',
  },
  trips: {
    title: 'Trips Payments',
    description: 'Review existing student trip records and completion statuses.',
    endpoint: null,
    icon: '🚌',
  },
  agreements: {
    title: 'Payment Agreements',
    description: 'Review parent payment promises and agreement decisions.',
    endpoint: null,
    icon: '📄',
  },
  reports: {
    title: 'Financial Reports',
    description: 'Review financial summaries and payment reports.',
    endpoint: null,
    icon: '📊',
  },
  records: {
    title: 'Financial Records',
    description: 'Access existing financial records.',
    endpoint: null,
    icon: '📁',
  },
};

function formatMoney(value) {
  return `${Number(value || 0).toLocaleString('en-US')} FRW`;
}

function extractArray(data, possibleKeys = []) {
  if (Array.isArray(data)) return data;

  if (!data || typeof data !== 'object') return [];

  for (const key of possibleKeys) {
    if (Array.isArray(data[key])) return data[key];
  }

  if (Array.isArray(data.data)) return data.data;

  if (data.data && typeof data.data === 'object') {
    for (const key of possibleKeys) {
      if (Array.isArray(data.data[key])) {
        return data.data[key];
      }
    }
  }

  return [];
}

function getYearId(item) {
  return item?.id ?? item?.academic_year_id ?? item?.year_id;
}

function getTermId(item) {
  return item?.id ?? item?.term_id;
}

function getYearLabel(item) {
  return (
    item?.year_name ??
    item?.academic_year ??
    item?.name ??
    item?.year ??
    `Academic Year ${getYearId(item)}`
  );
}

function getTermLabel(item) {
  return (
    item?.term_name ??
    item?.name ??
    (item?.term_number
      ? `Term ${item.term_number}`
      : `Term ${getTermId(item)}`)
  );
}

function formatDate(value, includeTime = false) {
  if (!value) return 'N/A';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return includeTime
    ? date.toLocaleString()
    : date.toLocaleDateString();
}

// ======================================================
// CSV DOWNLOAD - MINES
// ======================================================

function downloadCSV(filename, headers, rows) {
  if (!rows?.length) return;

  const escapeCSV = value => {
    const text = String(value ?? '');
    return `"${text.replace(/"/g, '""')}"`;
  };

  const csvContent = [
    headers.map(escapeCSV).join(','),
    ...rows.map(row => row.map(escapeCSV).join(',')),
  ].join('\r\n');

  const blob = new Blob(
    ['\uFEFF' + csvContent],
    { type: 'text/csv;charset=utf-8;' }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ======================================================
// PDF DOWNLOAD - TICKETS
// ======================================================

function downloadTicketsPDF(filename, records) {
  if (!records?.length) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const rows = records.map(item => {
    const studentName =
      item.full_name ||
      `${item.first_name || ''} ${item.last_name || ''}`.trim() ||
      'Unknown';

    const location =
      item.ticket_location ||
      item.location ||
      'N/A';

    const amount = Number(
      item.ticket_amount ?? item.amount ?? 0
    );

    return [
      studentName,
      location,
      amount.toLocaleString('en-US'),
    ];
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(23, 59, 112);

  doc.text('SIMS - TICKET PAYMENTS REPORT', 105, 18, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);

  doc.text(
    `Generated: ${new Date().toLocaleDateString()}`,
    105,
    25,
    { align: 'center' }
  );

  autoTable(doc, {
    startY: 32,
    head: [
      ['Student Name', 'Location', 'Money Paid (FRW)'],
    ],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [23, 59, 112],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left',
    },
    bodyStyles: {
      textColor: [24, 50, 71],
      fontSize: 9,
      cellPadding: 4,
    },
    alternateRowStyles: {
      fillColor: [239, 244, 249],
    },
    columnStyles: {
      0: { cellWidth: 85 },
      1: { cellWidth: 45 },
      2: { cellWidth: 50, halign: 'right' },
    },
    margin: {
      left: 15,
      right: 15,
    },
  });

  doc.save(filename);
}

// ======================================================
// SHARED COMPONENTS
// ======================================================

function SummaryCard({ title, value, description }) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <h3 className="mt-2 text-2xl font-extrabold text-[#173b70]">
        {value}
      </h3>
      {description && (
        <p className="mt-1 text-xs text-slate-400">{description}</p>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-10 text-center">
      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-[#173b70]" />
      <p className="mt-4 font-semibold text-[#173b70]">
        Loading financial records...
      </p>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-10 text-center">
      <div className="text-4xl">📂</div>
      <h3 className="mt-3 font-bold text-[#173b70]">No records found</h3>
      <p className="mt-1 text-sm text-slate-500">{message}</p>
    </div>
  );
}

function ErrorMessage({ message, onRetry }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-5">
      <p className="font-semibold text-red-700">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
        >
          Try again
        </button>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const value = String(status || '').toLowerCase();

  const styles = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-bold ${styles[value] || 'bg-slate-100 text-slate-700'}`}>
      {value.toUpperCase() || 'UNKNOWN'}
    </span>
  );
}

// ======================================================
// MINES ACADEMIC FILTERS
// ======================================================

function AcademicFilters({
  academicYears,
  terms,
  selectedYear,
  selectedTerm,
  onYearChange,
  onTermChange,
}) {
  const availableTerms = useMemo(() => {
    if (!selectedYear) return terms;

    const termsWithYear = terms.filter(
      term => term.academic_year_id != null || term.year_id != null
    );

    if (!termsWithYear.length) return terms;

    return terms.filter(term => {
      const termYearId = term.academic_year_id ?? term.year_id;
      return String(termYearId) === String(selectedYear);
    });
  }, [terms, selectedYear]);

  return (
    <div className="grid gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:grid-cols-2">
      <div>
        <label htmlFor="finance-academic-year" className="mb-2 block text-sm font-bold text-[#173b70]">
          Academic Year
        </label>
        <select
          id="finance-academic-year"
          value={selectedYear}
          onChange={event => onYearChange(event.target.value)}
          className="w-full rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">All Academic Years</option>
          {academicYears.map(year => {
            const id = getYearId(year);
            return (
              <option key={id} value={id}>
                {getYearLabel(year)}
              </option>
            );
          })}
        </select>
      </div>

      <div>
        <label htmlFor="finance-term" className="mb-2 block text-sm font-bold text-[#173b70]">
          Academic Term
        </label>
        <select
          id="finance-term"
          value={selectedTerm}
          onChange={event => onTermChange(event.target.value)}
          className="w-full rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">All Terms</option>
          {availableTerms.map(term => {
            const id = getTermId(term);
            return (
              <option key={id} value={id}>
                {getTermLabel(term)}
              </option>
            );
          })}
        </select>
      </div>

      <p className="text-xs text-slate-500 sm:col-span-2">
        Select an academic year and term to view matching Mines payment records.
      </p>
    </div>
  );
}

// ======================================================
// TICKET FILTERS
// ======================================================

function TicketFilters({
  academicYears,
  selectedYear,
  selectedLocation,
  onYearChange,
  onLocationChange,
}) {
  return (
    <div className="grid gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:grid-cols-2">
      <div>
        <label htmlFor="ticket-academic-year" className="mb-2 block text-sm font-bold text-[#173b70]">
          Academic Year
        </label>

        <select
          id="ticket-academic-year"
          value={selectedYear}
          onChange={event => onYearChange(event.target.value)}
          className="w-full rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">All Academic Years</option>

          {academicYears.map(year => {
            const id = getYearId(year);

            return (
              <option key={id} value={id}>
                {getYearLabel(year)}
              </option>
            );
          })}
        </select>
      </div>

      <div>
        <label htmlFor="ticket-location" className="mb-2 block text-sm font-bold text-[#173b70]">
          Ticket Location
        </label>

        <select
          id="ticket-location"
          value={selectedLocation}
          onChange={event => onLocationChange(event.target.value)}
          className="w-full rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        >
          <option value="all">All Locations</option>

          {TICKET_LOCATIONS.map(location => (
            <option key={location} value={location}>
              {location}
            </option>
          ))}
        </select>
      </div>

      <p className="text-xs text-slate-500 sm:col-span-2">
        Select an academic year or ticket location to view matching records. Academic Term is not used in Finance Tickets.
      </p>
    </div>
  );
}

// ======================================================
// MINES DASHBOARD
// ======================================================

function MinesDashboard({
  records,
  summary,
  loading,
  error,
  onRetry,
  exportLabel,
}) {
  const [search, setSearch] = useState('');

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return records;

    return records.filter(item =>
      [
        item.admission_number,
        item.full_name,
        item.first_name,
        item.last_name,
      ].filter(Boolean).join(' ').toLowerCase().includes(query)
    );
  }, [records, search]);

  const handleDownload = () => {
    const rows = filteredRecords.map(item => {
      const paid = Number(item.paid_amount || 0);
      const balance = Math.max(MINES_REQUIRED_AMOUNT - paid, 0);
      const percent = Math.min((paid / MINES_REQUIRED_AMOUNT) * 100, 100);

      return [
        item.full_name || `${item.first_name || ''} ${item.last_name || ''}`.trim() || 'Unknown',
        item.admission_number || 'N/A',
        item.term_name || item.term_id || 'N/A',
        paid,
        balance,
        `${percent.toFixed(1)}%`,
        paid >= MINES_REQUIRED_AMOUNT ? 'COMPLETED' : 'NOT COMPLETED',
      ];
    });

    downloadCSV(
      `SIMS_Mines_Payments_${exportLabel}_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Student Name',
        'Admission Number',
        'Academic Term',
        'Recorded Amount (FRW)',
        'Outstanding Balance (FRW)',
        'Progress',
        'Status',
      ],
      rows
    );
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorMessage message={error} onRetry={onRetry} />;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="Students Recorded" value={summary.student_count ?? records.length} description="Latest Mines records" />
        <SummaryCard title="Completed" value={summary.completed ?? 0} description="Recorded amount of 110,000 FRW or more" />
        <SummaryCard title="Total Recorded" value={formatMoney(summary.total_paid)} description="Based on latest recorded amounts" />
        <SummaryCard title="Outstanding Balance" value={formatMoney(summary.total_balance)} description="Remaining against the required amount" />
      </div>

      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-[#173b70]">Mines Payment Records</h3>
            <p className="mt-1 text-xs text-slate-500">Required amount: {formatMoney(MINES_REQUIRED_AMOUNT)}</p>
          </div>

          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <input
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search student..."
              className="w-full rounded-xl border border-blue-100 px-4 py-2.5 text-sm outline-none focus:border-blue-400 sm:w-64"
            />

            <button
              type="button"
              onClick={handleDownload}
              disabled={!filteredRecords.length}
              className="rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50"
            >
              ⬇ Download CSV
            </button>
          </div>
        </div>

        {!filteredRecords.length ? (
          <div className="mt-5">
            <EmptyState message="No Mines payment records match your filters or search." />
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#173b70] text-white">
                <tr>
                  <th className="rounded-l-lg px-4 py-3">Student</th>
                  <th className="px-4 py-3">Admission No.</th>
                  <th className="px-4 py-3">Academic Term</th>
                  <th className="px-4 py-3">Recorded Amount</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="rounded-r-lg px-4 py-3">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-blue-50">
                {filteredRecords.map((item, index) => {
                  const paid = Number(item.paid_amount || 0);
                  const balance = Math.max(MINES_REQUIRED_AMOUNT - paid, 0);
                  const percent = Math.min((paid / MINES_REQUIRED_AMOUNT) * 100, 100);

                  const progressColor = paid >= 85000
                    ? 'bg-green-500'
                    : paid >= 55000
                      ? 'bg-yellow-500'
                      : 'bg-red-500';

                  const completed = paid >= MINES_REQUIRED_AMOUNT;

                  return (
                    <tr key={item.id || `${item.enrollment_id}-${item.term_id}-${index}`} className="hover:bg-blue-50/40">
                      <td className="px-4 py-4 font-bold text-[#173b70]">
                        {item.full_name || `${item.first_name || ''} ${item.last_name || ''}`.trim() || 'Unknown'}
                      </td>

                      <td className="px-4 py-4">{item.admission_number || 'N/A'}</td>
                      <td className="px-4 py-4">{item.term_name || item.term_id || 'N/A'}</td>
                      <td className="px-4 py-4 font-bold text-[#173b70]">{formatMoney(paid)}</td>
                      <td className="px-4 py-4 font-semibold text-red-600">{formatMoney(balance)}</td>

                      <td className="min-w-40 px-4 py-4">
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div className={`h-full rounded-full ${progressColor}`} style={{ width: `${percent}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{percent.toFixed(1)}%</p>
                      </td>

                      <td className="px-4 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${completed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {completed ? 'COMPLETED' : 'NOT COMPLETED'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs leading-5 text-slate-500">
        Amounts show the latest recorded Mines amount per student and term, not a sum of historical checking entries. Progress colours are visual indicators; completion requires 110,000 FRW.
      </p>
    </div>
  );
}

// ======================================================
// TICKETS DASHBOARD
// ======================================================

function TicketsDashboard({
  records,
  summary,
  loading,
  error,
  onRetry,
  exportLabel,
}) {
  const [search, setSearch] = useState('');

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return records;

    return records.filter(item =>
      [
        item.full_name,
        item.first_name,
        item.last_name,
        item.admission_number,
        item.location,
        item.ticket_location,
      ].filter(Boolean).join(' ').toLowerCase().includes(query)
    );
  }, [records, search]);

  const handleDownload = () => {
    const filename =
      `SIMS_Ticket_Payments_${exportLabel}_${new Date().toISOString().slice(0, 10)}.pdf`;

    downloadTicketsPDF(filename, filteredRecords);
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorMessage message={error} onRetry={onRetry} />;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          title="Total Tickets"
          value={summary.total_tickets ?? records.length}
          description="Existing student ticket records"
        />

        <SummaryCard
          title="Recorded Amount"
          value={formatMoney(summary.total_amount)}
          description="Total amount in ticket records"
        />

        <SummaryCard
          title="Locations"
          value={summary.locations?.length ?? 0}
          description="Transport destinations represented"
        />
      </div>

      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-[#173b70]">Student Ticket Records</h3>
            <p className="mt-1 text-xs text-slate-500">
              Existing Animation ticket entries
            </p>
          </div>

          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <input
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search student or location..."
              className="w-full rounded-xl border border-blue-100 px-4 py-2.5 text-sm outline-none focus:border-blue-400 sm:w-72"
            />

            <button
              type="button"
              onClick={handleDownload}
              disabled={!filteredRecords.length}
              className="rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50"
            >
              ⬇ Download PDF
            </button>
          </div>
        </div>

        {!filteredRecords.length ? (
          <div className="mt-5">
            <EmptyState message="No ticket records match your filters or search." />
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-[#173b70] text-white">
                <tr>
                  <th className="rounded-l-lg px-4 py-3">Student</th>
                  <th className="px-4 py-3">Admission No.</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="rounded-r-lg px-4 py-3">Money Paid (FRW)</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-blue-50">
                {filteredRecords.map((item, index) => (
                  <tr
                    key={item.ticket_id || item.id || index}
                    className="hover:bg-blue-50/40"
                  >
                    <td className="px-4 py-4 font-bold text-[#173b70]">
                      {item.full_name ||
                        `${item.first_name || ''} ${item.last_name || ''}`.trim() ||
                        'Unknown'}
                    </td>

                    <td className="px-4 py-4">
                      {item.admission_number || 'N/A'}
                    </td>

                    <td className="px-4 py-4">
                      {item.ticket_location || item.location || 'N/A'}
                    </td>

                    <td className="px-4 py-4 font-bold text-[#173b70]">
                      {formatMoney(item.ticket_amount ?? item.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs leading-5 text-slate-500">
        The PDF export contains exactly three columns: student name, ticket location, and the actual amount recorded for that ticket. The PDF respects the selected academic year, location, and student search.
      </p>
    </div>
  );
}

// ======================================================
// AGREEMENTS DASHBOARD
// ======================================================

function AgreementsDashboard() {
  const [agreements, setAgreements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [reviewNotes, setReviewNotes] = useState({});
  const [reviewingId, setReviewingId] = useState(null);
  const [message, setMessage] = useState('');

  // Always request the real finance agreements endpoint.
  const loadAgreements = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = {};

      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }

      console.info('[SIMS] Loading parent agreements:', params);

      const response = await api.get(
        '/finance/parent-agreements',
        { params }
      );

      console.info('[SIMS] Parent agreement API response:', response.data);

      // Handle both Axios response.data and getResponseData formats.
      const payload = response.data;
      const data = getResponseData(response);

      const rows =
        extractArray(data, ['agreements', 'records']) ||
        extractArray(payload, ['agreements', 'records']);

      console.info('[SIMS] Extracted agreements:', rows);

      setAgreements(rows);
    } catch (err) {
      console.error('[SIMS] Parent agreement loading failed:', err);
      console.error('[SIMS] API error response:', err.response?.data);

      setAgreements([]);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to load parent payment agreements.'
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadAgreements();
  }, [loadAgreements]);

  const filteredAgreements = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return agreements;

    return agreements.filter(item =>
      [
        item.id,
        item.parent_phone,
        item.student_names,
        item.admission_numbers,
        item.year_name,
        item.term_name,
        item.payment_category,
        item.status,
      ].filter(Boolean).join(' ').toLowerCase().includes(query)
    );
  }, [agreements, search]);

  const reviewAgreement = async (agreement, status) => {
    const note = String(
      reviewNotes[agreement.id] || ''
    ).trim();

    if (status === 'rejected' && !note) {
      setError(
        'Please provide a review note before rejecting an agreement.'
      );
      return;
    }

    if (!window.confirm(
      `Are you sure you want to ${status} agreement #${agreement.id}?`
    )) {
      return;
    }

    setReviewingId(agreement.id);
    setError('');
    setMessage('');

    try {
      const response = await api.patch(
        `/finance/parent-agreements/${agreement.id}/review`,
        {
          status,
          review_note: note,
        }
      );

      const result = getResponseData(response);

      setMessage(
        result?.message ||
        `Agreement #${agreement.id} was ${status} successfully.`
      );

      setReviewNotes(previous => {
        const next = { ...previous };
        delete next[agreement.id];
        return next;
      });

      await loadAgreements();
    } catch (err) {
      console.error('[SIMS] Agreement review failed:', err);
      console.error('[SIMS] Review error response:', err.response?.data);

      setError(
        err.response?.data?.message ||
        `Unable to ${status} this agreement.`
      );
    } finally {
      setReviewingId(null);
    }
  };

  const openLetter = async agreement => {
    setError('');

    try {
      const response = await api.get(
        `/finance/parent-agreements/${agreement.id}/letter`,
        { responseType: 'blob' }
      );

      const blobUrl = URL.createObjectURL(response.data);
      const openedWindow = window.open(
        blobUrl,
        '_blank',
        'noopener,noreferrer'
      );

      if (!openedWindow) {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `agreement-${agreement.id}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      window.setTimeout(
        () => URL.revokeObjectURL(blobUrl),
        60000
      );
    } catch (err) {
      console.error('[SIMS] Agreement letter error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to open the uploaded agreement letter.'
      );
    }
  };

  const pendingCount = agreements.filter(
    item => item.status === 'pending'
  ).length;

  const approvedCount = agreements.filter(
    item => item.status === 'approved'
  ).length;

  const rejectedCount = agreements.filter(
    item => item.status === 'rejected'
  ).length;

  return (
    <div className="space-y-6">

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Pending Agreements"
          value={pendingCount}
          description="Awaiting finance review"
        />

        <SummaryCard
          title="Approved Agreements"
          value={approvedCount}
          description="Approved parent promises"
        />

        <SummaryCard
          title="Rejected Agreements"
          value={rejectedCount}
          description="Rejected submissions"
        />
      </div>

      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-[#173b70]">
              Parent Payment Agreements
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Review parent promises. Approval does not mean money has been received.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAgreements}
            disabled={loading}
            className="rounded-xl bg-[#173b70] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : '↻ Refresh Agreements'}
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">

          <select
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
            className="rounded-xl border border-blue-100 px-4 py-3 text-sm outline-none focus:border-blue-400"
          >
            <option value="all">All Agreements</option>
            <option value="pending">Pending Agreements</option>
            <option value="approved">Approved Agreements</option>
            <option value="rejected">Rejected Agreements</option>
          </select>

          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search parent, student or admission number..."
            className="rounded-xl border border-blue-100 px-4 py-3 text-sm outline-none focus:border-blue-400"
          />

        </div>

        {message && (
          <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm font-semibold text-green-800">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-4">
            <ErrorMessage
              message={error}
              onRetry={loadAgreements}
            />
          </div>
        )}

        {loading ? (
          <div className="mt-5">
            <LoadingState />
          </div>
        ) : !filteredAgreements.length ? (
          <div className="mt-5">
            <EmptyState
              message={
                agreements.length
                  ? 'No agreements match your search.'
                  : 'No payment agreements were returned by the server. Check the browser Console and Network tabs if an agreement exists in the database.'
              }
            />
          </div>
        ) : (
          <div className="mt-5 space-y-4">

            {filteredAgreements.map(agreement => (
              <article
                key={agreement.id}
                className="rounded-2xl border border-blue-100 bg-slate-50 p-5"
              >

                <div className="flex flex-wrap items-start justify-between gap-3">

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                      Agreement #{agreement.id}
                    </p>

                    <h4 className="mt-1 text-lg font-extrabold text-[#173b70]">
                      {agreement.student_names || 'Student information unavailable'}
                    </h4>

                    <p className="mt-1 text-sm text-slate-500">
                      Admission: {agreement.admission_numbers || 'N/A'}
                    </p>
                  </div>

                  <StatusBadge status={agreement.status} />

                </div>

                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">

                  <div className="rounded-xl bg-white p-3">
                    <p className="text-xs text-slate-400">Parent phone</p>
                    <p className="mt-1 font-bold text-[#173b70]">
                      {agreement.parent_phone || 'N/A'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3">
                    <p className="text-xs text-slate-400">Academic period</p>
                    <p className="mt-1 font-bold text-[#173b70]">
                      {agreement.year_name || 'N/A'} / {agreement.term_name || 'N/A'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3">
                    <p className="text-xs text-slate-400">Payment category</p>
                    <p className="mt-1 font-bold capitalize text-[#173b70]">
                      {agreement.payment_category || 'N/A'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3">
                    <p className="text-xs text-slate-400">Promised payment date</p>
                    <p className="mt-1 font-bold text-[#173b70]">
                      {formatDate(agreement.promised_payment_date)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3">
                    <p className="text-xs text-slate-400">Submitted</p>
                    <p className="mt-1 font-bold text-[#173b70]">
                      {formatDate(agreement.submitted_at, true)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3">
                    <p className="text-xs text-slate-400">Students</p>
                    <p className="mt-1 font-bold text-[#173b70]">
                      {agreement.student_count ?? 'N/A'}
                    </p>
                  </div>

                </div>

                {agreement.review_note && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 text-sm">
                    <p className="text-xs font-bold text-slate-400">
                      Review note
                    </p>
                    <p className="mt-1 text-slate-700">
                      {agreement.review_note}
                    </p>
                  </div>
                )}

                {agreement.status !== 'pending' && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                    Reviewed: {formatDate(agreement.reviewed_at, true)}
                    {agreement.reviewer_name
                      ? ` · By ${agreement.reviewer_name}`
                      : ''}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">

                  {agreement.letter_path && (
                    <button
                      type="button"
                      onClick={() => openLetter(agreement)}
                      className="rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-bold text-[#173b70] hover:bg-blue-50"
                    >
                      📄 View Agreement Letter
                    </button>
                  )}

                </div>

                {agreement.status === 'pending' && (
                  <div className="mt-4 border-t border-blue-100 pt-4">

                    <label
                      htmlFor={`agreement-note-${agreement.id}`}
                      className="mb-2 block text-sm font-bold text-[#173b70]"
                    >
                      Review note
                    </label>

                    <textarea
                      id={`agreement-note-${agreement.id}`}
                      rows={2}
                      maxLength={500}
                      value={reviewNotes[agreement.id] || ''}
                      onChange={event =>
                        setReviewNotes(previous => ({
                          ...previous,
                          [agreement.id]: event.target.value,
                        }))
                      }
                      placeholder="Enter an optional note. A note is required when rejecting."
                      className="w-full rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm outline-none focus:border-blue-400"
                    />

                    <div className="mt-3 flex flex-wrap gap-2">

                      <button
                        type="button"
                        disabled={reviewingId !== null}
                        onClick={() => reviewAgreement(agreement, 'approved')}
                        className="rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {reviewingId === agreement.id
                          ? 'Processing...'
                          : '✓ Approve Agreement'}
                      </button>

                      <button
                        type="button"
                        disabled={reviewingId !== null}
                        onClick={() => reviewAgreement(agreement, 'rejected')}
                        className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {reviewingId === agreement.id
                          ? 'Processing...'
                          : '✕ Reject Agreement'}
                      </button>

                    </div>
                  </div>
                )}

              </article>
            ))}

          </div>
        )}

      </div>
    </div>
  );
}

// ======================================================
// PAYMENT COMMITMENTS DASHBOARD
// ======================================================

function CommitmentsDashboard() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [payments, setPayments] = useState({});

  const loadCommitments = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = {};
      if (category) params.payment_category = category;

      const response = await api.get('/finance/parent-commitments', { params });
      const data = getResponseData(response);

      const rows = extractArray(data, ['commitments', 'records']);
      setRecords(rows);

      setPayments(previous => {
        const next = { ...previous };

        rows.forEach(item => {
          if (!next[item.id]) {
            next[item.id] = {
              amount: String(item.actual_received_amount ?? 0),
              date: item.actual_payment_date
                ? String(item.actual_payment_date).slice(0, 10)
                : '',
            };
          }
        });

        return next;
      });
    } catch (err) {
      console.error('Loading commitments failed:', err);

      setError(
        err.response?.data?.message ||
        'Unable to load payment commitments.'
      );
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    loadCommitments();
  }, [loadCommitments]);

  const importApproved = async () => {
    setError('');
    setMessage('');

    try {
      const response = await api.post(
        '/finance/parent-agreements/import-approved'
      );

      const data = getResponseData(response);

      setMessage(
        data?.message ||
        'Approved agreements have been imported into payment commitments.'
      );

      await loadCommitments();
    } catch (err) {
      console.error('Import approved agreements failed:', err);

      setError(
        err.response?.data?.message ||
        'Unable to import approved agreements.'
      );
    }
  };

  const savePayment = async item => {
    const values = payments[item.id] || {};
    const amount = Number(values.amount);

    if (!Number.isFinite(amount) || amount < 0) {
      setError('Enter a valid actual payment amount.');
      return;
    }

    if (amount > 0 && !values.date) {
      setError('Select the date the payment was received.');
      return;
    }

    setSavingId(item.id);
    setError('');
    setMessage('');

    try {
      await api.patch(
        `/finance/parent-commitments/${item.id}/payment`,
        {
          actual_received_amount: amount,
          actual_payment_date: values.date || null,
        }
      );

      setMessage(`Actual payment for commitment #${item.id} was saved.`);
      await loadCommitments();
    } catch (err) {
      console.error('Saving actual payment failed:', err);

      setError(
        err.response?.data?.message ||
        'Unable to save the actual payment.'
      );
    } finally {
      setSavingId(null);
    }
  };

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return records;

    return records.filter(item =>
      [
        item.parent_phone,
        item.student_names,
        item.admission_numbers,
        item.year_name,
        item.term_name,
        item.payment_category,
      ].filter(Boolean).join(' ').toLowerCase().includes(query)
    );
  }, [records, search]);

  const totalReceived = records.reduce(
    (total, item) => total + Number(item.actual_received_amount || 0),
    0
  );

  const unpaidCount = records.filter(
    item => Number(item.actual_received_amount || 0) <= 0
  ).length;

  return (
    <div className="space-y-6">

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard title="Approved Commitments" value={records.length} description="Imported approved agreements" />
        <SummaryCard title="Actual Amount Received" value={formatMoney(totalReceived)} description="Recorded receipts only" />
        <SummaryCard title="No Actual Payment Recorded" value={unpaidCount} description="Commitments with zero recorded amount" />
      </div>

      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-[#173b70]">Payment Commitments</h3>
            <p className="mt-1 text-xs text-slate-500">
              Approved promises are not revenue. Only actual amounts entered below count as received payments.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={importApproved}
              className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
            >
              Import Approved Agreements
            </button>

            <button
              type="button"
              onClick={loadCommitments}
              disabled={loading}
              className="rounded-xl bg-[#173b70] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              ↻ Refresh
            </button>
          </div>
        </div>

        {message && (
          <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm font-semibold text-green-800">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-4">
            <ErrorMessage message={error} onRetry={loadCommitments} />
          </div>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search parent, student or admission..."
            className="rounded-xl border border-blue-100 px-4 py-3 text-sm"
          />

          <select
            value={category}
            onChange={event => setCategory(event.target.value)}
            className="rounded-xl border border-blue-100 px-4 py-3 text-sm"
          >
            <option value="">All Payment Categories</option>
            <option value="mines">Mines</option>
            <option value="tickets">Tickets</option>
            <option value="trips">Trips</option>
            <option value="materials">Materials</option>
            <option value="other">Other</option>
          </select>
        </div>

        {loading ? (
          <div className="mt-5"><LoadingState /></div>
        ) : !filteredRecords.length ? (
          <div className="mt-5">
            <EmptyState message="No payment commitments found. Import approved agreements to begin." />
          </div>
        ) : (
          <div className="mt-5 space-y-4">

            {filteredRecords.map(item => {
              const values = payments[item.id] || {
                amount: String(item.actual_received_amount ?? 0),
                date: item.actual_payment_date
                  ? String(item.actual_payment_date).slice(0, 10)
                  : '',
              };

              return (
                <article key={item.id} className="rounded-2xl border border-blue-100 bg-slate-50 p-5">

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                        Commitment #{item.id} · Agreement #{item.agreement_id}
                      </p>

                      <h4 className="mt-1 text-lg font-extrabold text-[#173b70]">
                        {item.student_names || 'Student information unavailable'}
                      </h4>

                      <p className="mt-1 text-sm text-slate-500">
                        Admission: {item.admission_numbers || 'N/A'}
                      </p>
                    </div>

                    <StatusBadge status={item.status} />
                  </div>

                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">

                    <div className="rounded-xl bg-white p-3">
                      <p className="text-xs text-slate-400">Parent phone</p>
                      <p className="mt-1 font-bold text-[#173b70]">{item.parent_phone}</p>
                    </div>

                    <div className="rounded-xl bg-white p-3">
                      <p className="text-xs text-slate-400">Academic period</p>
                      <p className="mt-1 font-bold text-[#173b70]">
                        {item.year_name || 'N/A'} / {item.term_name || 'N/A'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-white p-3">
                      <p className="text-xs text-slate-400">Category</p>
                      <p className="mt-1 font-bold capitalize text-[#173b70]">{item.payment_category}</p>
                    </div>

                    <div className="rounded-xl bg-white p-3">
                      <p className="text-xs text-slate-400">Promised date</p>
                      <p className="mt-1 font-bold text-[#173b70]">
                        {formatDate(item.promised_payment_date)}
                      </p>
                    </div>

                  </div>

                  <div className="mt-4 rounded-xl border border-green-100 bg-white p-4">
                    <h5 className="font-bold text-[#173b70]">Record Actual Payment</h5>

                    <p className="mt-1 text-xs text-slate-500">
                      Enter the amount actually received. This is not the promised amount.
                    </p>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">

                      <label>
                        <span className="mb-1 block text-xs font-bold text-slate-600">
                          Actual amount received (FRW)
                        </span>

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={values.amount}
                          onChange={event =>
                            setPayments(previous => ({
                              ...previous,
                              [item.id]: {
                                ...values,
                                amount: event.target.value,
                              },
                            }))
                          }
                          className="w-full rounded-xl border border-blue-100 px-4 py-3 text-sm"
                        />
                      </label>

                      <label>
                        <span className="mb-1 block text-xs font-bold text-slate-600">
                          Actual payment date
                        </span>

                        <input
                          type="date"
                          value={values.date}
                          onChange={event =>
                            setPayments(previous => ({
                              ...previous,
                              [item.id]: {
                                ...values,
                                date: event.target.value,
                              },
                            }))
                          }
                          className="w-full rounded-xl border border-blue-100 px-4 py-3 text-sm"
                        />
                      </label>

                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">

                      <p className="text-sm font-bold text-green-700">
                        Currently recorded: {formatMoney(item.actual_received_amount)}
                      </p>

                      <button
                        type="button"
                        onClick={() => savePayment(item)}
                        disabled={savingId === item.id}
                        className="rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50"
                      >
                        {savingId === item.id ? 'Saving...' : 'Save Actual Payment'}
                      </button>

                    </div>
                  </div>

                </article>
              );
            })}

          </div>
        )}

      </div>
    </div>
  );
}

// ======================================================
// INFORMATION PAGE
// ======================================================

function InformationPage({ title, message, link, linkText }) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-8 shadow-sm">
      <div className="text-4xl">ℹ️</div>

      <h2 className="mt-4 text-xl font-extrabold text-[#173b70]">{title}</h2>

      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{message}</p>

      {link && (
        <Link
          to={link}
          className="mt-5 inline-flex rounded-xl bg-[#173b70] px-5 py-3 text-sm font-bold text-white hover:bg-blue-800"
        >
          {linkText || 'Open section'}
        </Link>
      )}
    </div>
  );
}

// ======================================================
// MAIN FINANCE SECTION DASHBOARD
// ======================================================

export default function FinanceSectionDashboard({ section }) {
  const config = SECTION_CONFIG[section];

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [academicYears, setAcademicYears] = useState([]);
  const [terms, setTerms] = useState([]);

  const [selectedYear, setSelectedYear] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('all');

  const showYearOptions = section === 'mines' || section === 'tickets';
  const showMinesFilters = section === 'mines';
  const showTicketFilters = section === 'tickets';

  // ==========================================
  // LOAD ACADEMIC FILTER OPTIONS
  // ==========================================

  useEffect(() => {
    if (!showYearOptions) return;

    let cancelled = false;

    const loadAcademicOptions = async () => {
      try {
        const requests = [
          api.get('/academic/years'),
        ];

        if (showMinesFilters) {
          requests.push(api.get('/academic/terms'));
        }

        const responses = await Promise.all(requests);

        if (cancelled) return;

        const yearsData = getResponseData(responses[0]);

        setAcademicYears(
          extractArray(yearsData, ['years', 'academic_years'])
        );

        if (showMinesFilters && responses[1]) {
          const termsData = getResponseData(responses[1]);

          setTerms(
            extractArray(termsData, ['terms', 'academic_terms'])
          );
        }
      } catch (err) {
        console.error('Loading academic filter options failed:', err);
      }
    };

    loadAcademicOptions();

    return () => {
      cancelled = true;
    };
  }, [showYearOptions, showMinesFilters]);

  // ==========================================
  // LOAD FINANCE RECORDS
  // ==========================================

  const loadRecords = useCallback(async () => {
    if (!config?.endpoint) return;

    setLoading(true);
    setError('');

    try {
      const params = {};

      if (selectedYear) {
        params.academic_year_id = selectedYear;
      }

      if (section === 'mines' && selectedTerm) {
        params.term_id = selectedTerm;
      }

      if (section === 'tickets' && selectedLocation !== 'all') {
        params.location = selectedLocation;
      }

      const response = await api.get(config.endpoint, { params });

      const payload = response.data;
      const data = getResponseData(response);

      const resultRecords = Array.isArray(data)
        ? data
        : data?.records ||
          data?.tickets ||
          data?.data ||
          (Array.isArray(payload?.data) ? payload.data : []);

      setRecords(
        Array.isArray(resultRecords) ? resultRecords : []
      );

      setSummary(
        payload?.summary ||
        payload?.stats ||
        data?.summary ||
        data?.stats ||
        {}
      );
    } catch (err) {
      console.error(`Loading ${section} records failed:`, err);

      setError(
        err.response?.data?.message ||
        `Unable to load ${config.title}. Check your login and finance permissions.`
      );
    } finally {
      setLoading(false);
    }
  }, [
    config,
    section,
    selectedYear,
    selectedTerm,
    selectedLocation,
  ]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleYearChange = newYear => {
    setSelectedYear(newYear);

    if (section === 'mines') {
      setSelectedTerm('');
    }
  };

  const handleLocationChange = newLocation => {
    setSelectedLocation(newLocation);
  };

  const exportLabel = section === 'tickets'
    ? [
        selectedYear ? `Year_${selectedYear}` : 'All_Years',
        selectedLocation !== 'all'
          ? `Location_${selectedLocation}`
          : 'All_Locations',
      ].join('_')
    : [
        selectedYear ? `Year_${selectedYear}` : 'All_Years',
        selectedTerm ? `Term_${selectedTerm}` : 'All_Terms',
      ].join('_');

  if (!config) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
        Finance section not found.
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-7">

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#142B59] to-[#2563EB] p-6 text-white shadow-lg md:p-8">

        <div className="relative z-10">

          <Link
            to="/finance/dashboard"
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-100 hover:text-white"
          >
            ← Back to Finance Dashboard
          </Link>

          <div className="mt-6 flex items-center gap-4">

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-3xl">
              {config.icon}
            </div>

            <div>
              <span className="text-xs font-semibold tracking-widest text-blue-200">
                SIMS FINANCE
              </span>

              <h1 className="mt-1 text-2xl font-extrabold md:text-3xl">
                {config.title}
              </h1>
            </div>

          </div>

          <p className="mt-4 max-w-2xl text-sm leading-6 text-blue-100">
            {config.description}
          </p>

        </div>

        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border-[25px] border-white/5" />

      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h2 className="font-extrabold text-[#173b70]">
            {config.title} Overview
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            View existing records from the SIMS database.
          </p>
        </div>

        {config.endpoint && (
          <button
            type="button"
            onClick={loadRecords}
            disabled={loading}
            className="rounded-xl bg-[#173b70] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : '↻ Refresh'}
          </button>
        )}

      </div>

      {showMinesFilters && (
        <AcademicFilters
          academicYears={academicYears}
          terms={terms}
          selectedYear={selectedYear}
          selectedTerm={selectedTerm}
          onYearChange={handleYearChange}
          onTermChange={setSelectedTerm}
        />
      )}

      {showTicketFilters && (
        <TicketFilters
          academicYears={academicYears}
          selectedYear={selectedYear}
          selectedLocation={selectedLocation}
          onYearChange={handleYearChange}
          onLocationChange={handleLocationChange}
        />
      )}

      {section === 'mines' && (
        <MinesDashboard
          records={records}
          summary={summary}
          loading={loading}
          error={error}
          onRetry={loadRecords}
          exportLabel={exportLabel}
        />
      )}

      {section === 'tickets' && (
        <TicketsDashboard
          records={records}
          summary={summary}
          loading={loading}
          error={error}
          onRetry={loadRecords}
          exportLabel={exportLabel}
        />
      )}

      {section === 'agreements' && <AgreementsDashboard />}

      {section === 'records' && <CommitmentsDashboard />}

      {section === 'trips' && (
        <InformationPage
          title="Trip Records"
          message="The current system stores trip completion status in Materials Checking. It does not store a separate trip payment transaction amount. These records must not be treated as collected revenue."
          link="/animation/materials-checking"
          linkText="Open Materials Checking"
        />
      )}

      {section === 'reports' && (
        <InformationPage
          title="Financial Reports"
          message="Financial reports should combine verified Mines and ticket records with actual payment commitments. Approved promises must remain separate from actual amounts received."
          link="/finance/mines"
          linkText="View Mines Records"
        />
      )}

    </div>
  );
}
