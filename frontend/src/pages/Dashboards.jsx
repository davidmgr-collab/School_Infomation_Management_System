
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { getResponseData } from '../services/api';

// ======================================================
// REUSABLE DASHBOARD COMPONENTS
// ======================================================

function DashboardCard({ title, description, to }) {
  const isAnnouncement = to === '/announcements';

  return (
    <Link
      to={to}
      className={`group relative block overflow-hidden rounded-2xl border p-6 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl ${
        isAnnouncement
          ? 'border-yellow-200 bg-yellow-50 hover:border-yellow-400'
          : 'border-blue-100 bg-white hover:border-blue-300'
      }`}
    >
      <div
        className={`absolute right-0 top-0 h-24 w-24 -translate-y-8 translate-x-8 rounded-full transition-all duration-300 group-hover:scale-150 ${
          isAnnouncement
            ? 'bg-yellow-100 group-hover:bg-yellow-200'
            : 'bg-blue-50 group-hover:bg-blue-100'
        }`}
      />

      <div className="relative">
        <div
          className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl text-xl font-bold text-white shadow-md transition-transform duration-300 group-hover:scale-110 ${
            isAnnouncement
              ? 'bg-gradient-to-br from-yellow-500 to-orange-500'
              : 'bg-gradient-to-br from-[#173b70] to-blue-600'
          }`}
        >
          <span>↗</span>
        </div>

        <h3
          className={`text-lg font-extrabold transition-colors ${
            isAnnouncement
              ? 'text-yellow-800 group-hover:text-orange-600'
              : 'text-[#173b70] group-hover:text-blue-600'
          }`}
        >
          {title}
        </h3>

        <p className="mt-3 min-h-12 text-sm leading-6 text-slate-500">
          {description}
        </p>

        <div
          className={`mt-6 flex items-center justify-between border-t pt-4 ${
            isAnnouncement ? 'border-yellow-200' : 'border-blue-50'
          }`}
        >
          <span
            className={`text-sm font-bold ${
              isAnnouncement ? 'text-yellow-700' : 'text-orange-500'
            }`}
          >
            Open section
          </span>

          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-all duration-300 group-hover:translate-x-1 ${
              isAnnouncement
                ? 'bg-yellow-200 text-yellow-800 group-hover:bg-yellow-500 group-hover:text-white'
                : 'bg-blue-50 text-[#173b70] group-hover:bg-[#173b70] group-hover:text-white'
            }`}
          >
            →
          </span>
        </div>
      </div>
    </Link>
  );
}

function DashboardWelcome({ title, description, name }) {
  return (
    <div className="hero-grid relative mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-[#142B59] to-[#2563EB] p-6 text-white shadow-lg md:p-8">
      <div className="relative z-10">
        <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-100">
          SIMS WORKSPACE
        </span>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight md:text-3xl">
          {title}
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100 md:text-base">
          {description}
        </p>

        {name && (
          <p className="mt-4 text-sm font-semibold text-orange-300">
            Welcome, {name}
          </p>
        )}
      </div>

      <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border-[25px] border-white/5" />
      <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-blue-400/10 blur-2xl" />
    </div>
  );
}

function SectionHeading({ title, description }) {
  return (
    <div className="mb-5">
      <h2 className="text-lg font-extrabold text-slate-800">
        {title}
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

// ======================================================
// ADMIN DASHBOARD
// ======================================================

export function AdminDashboard() {
  const { user } = useAuth();

  return (
    <div className="animate-fade-in">
      <DashboardWelcome
        title="Admin Dashboard"
        description="Manage your school's information and administrative activities from one central workspace."
        name={user?.full_name}
      />

      <SectionHeading
        title="Administration"
        description="Choose a section to manage."
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard
          title="Manage Students"
          description="Search, add, edit and deactivate student records."
          to="/admin/students"
        />

        <DashboardCard
          title="Manage Users"
          description="Create accounts and assign system roles."
          to="/admin/users"
        />

        <DashboardCard
          title="Public Directory"
          description="Preview the public student directory."
          to="/"
        />

        <DashboardCard
          title="School Announcements"
          description="Write, publish, edit and manage official school announcements for parents and students."
          to="/announcements"
        />

        {/* NEXT-TERM MATERIALS COLLECTION */}
        <DashboardCard
          title="Next-Term Materials Collection"
          description="Upload or replace the PDF document containing materials collection information for parents and students."
          to="/next-term-materials"
        />
      </div>
    </div>
  );
}

// ======================================================
// ANIMATION DASHBOARD
// ======================================================

export function AnimationDashboard() {
  return (
    <div className="animate-fade-in">
      <DashboardWelcome
        title="Animation Dashboard"
        description="Manage students' arrival materials and attendance activities."
      />

      <SectionHeading
        title="Student Management"
        description="Access your daily student management activities."
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <DashboardCard
          title="Student Materials Checking"
          description="Check RAM, buckets, IKIYIKO, IFOKE, ISAHANE, IGIKOMBE and other term requirements. View completed and not yet completed students."
          to="/animation/materials-checking"
        />

        <DashboardCard
          title="Student Attendance"
          description="Record regular student attendance separately from materials checking."
          to="/animation/attendance"
        />
      </div>
    </div>
  );
}

// ======================================================
// SECRETARY DASHBOARD
// ======================================================

export function SecretaryDashboard() {
  return (
    <div className="animate-fade-in">
      <DashboardWelcome
        title="Secretary Dashboard"
        description="Manage student registration and maintain school records."
      />

      <SectionHeading
        title="Student Administration"
        description="Access student registration and record management."
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard
          title="Student Records"
          description="Search, view, add and update student information."
          to="/secretary/students"
        />

        <DashboardCard
          title="School Announcements"
          description="Write, publish, edit and manage official school announcements for parents and students."
          to="/announcements"
        />

        {/* NEXT-TERM MATERIALS COLLECTION */}
        <DashboardCard
          title="Next-Term Materials Collection"
          description="Upload or replace the PDF document containing materials collection information for parents and students."
          to="/next-term-materials"
        />
      </div>
    </div>
  );
}

// ======================================================
// FINANCE INFORMATION CARD
// ======================================================

function FinanceInfoCard({
  title,
  description,
  icon,
  status = 'Available',
  to,
}) {
  return (
    <Link
      to={to}
      className="group relative block overflow-hidden rounded-2xl border border-blue-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-blue-300 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
    >
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-blue-50 transition-transform duration-300 group-hover:scale-150 group-hover:bg-blue-100" />

      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#173b70] to-blue-600 text-2xl text-white shadow-md transition-transform duration-300 group-hover:scale-110">
            {icon}
          </div>

          <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#173b70]">
            {status}
          </span>
        </div>

        <h3 className="mt-5 text-lg font-extrabold text-[#173b70] transition-colors group-hover:text-blue-600">
          {title}
        </h3>

        <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
          {description}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-blue-50 pt-4">
          <span className="text-sm font-bold text-orange-500">
            Open dashboard
          </span>

          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-[#173b70] transition-all duration-300 group-hover:translate-x-1 group-hover:bg-[#173b70] group-hover:text-white">
            →
          </span>
        </div>
      </div>
    </Link>
  );
}

// ======================================================
// AGREEMENT STATUS
// ======================================================

function AgreementStatus({ status }) {
  const normalizedStatus = String(status || 'pending').toLowerCase();

  const styles = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
        styles[normalizedStatus] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {normalizedStatus.toUpperCase()}
    </span>
  );
}

// ======================================================
// FINANCE DASHBOARD
// ======================================================

export function FinanceDashboard() {
  const { user } = useAuth();

  const [agreements, setAgreements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState(null);
  const [openingLetterId, setOpeningLetterId] = useState(null);

  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const financeSections = [
    {
      title: 'Mines Payments',
      description:
        'Monitor the latest recorded Mines amounts, student contributions, outstanding balances and payment progress.',
      icon: '💰',
      status: 'Payment Records',
      to: '/finance/mines',
    },
    {
      title: 'Tickets Payments',
      description:
        'Review existing student transport ticket records, locations and recorded ticket amounts.',
      icon: '🎫',
      status: 'Payment Records',
      to: '/finance/tickets',
    },
    {
      title: 'Trips Payments',
      description:
        'Review existing trip participation records and payment information when available.',
      icon: '🚌',
      status: 'Trip Records',
      to: '/finance/trips',
    },
    {
      title: 'Payment Agreements',
      description:
        'Review parent payment promises, view uploaded letters and approve or reject agreements.',
      icon: '📄',
      status: 'Approval Workflow',
      to: '/finance/agreements',
    },
    {
      title: 'Financial Reports',
      description:
        'Review financial collections, payment summaries and outstanding balances.',
      icon: '📊',
      status: 'Reports',
      to: '/finance/reports',
    },
    {
      title: 'Financial Records',
      description:
        'Access and search existing financial records in one central workspace.',
      icon: '📁',
      status: 'Records',
      to: '/finance/records',
    },
  ];

  const loadAgreements = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get('/finance/parent-agreements');
      const data = getResponseData(response);

      const records = Array.isArray(data)
        ? data
        : data?.agreements || data?.records || [];

      setAgreements(records);
    } catch (err) {
      console.error('Loading agreements failed:', err);

      setError(
        err.response?.data?.message ||
          'Unable to load parent payment agreements. Check your connection and account permissions.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAgreements();
  }, [loadAgreements]);

  const counts = useMemo(() => {
    return {
      all: agreements.length,

      pending: agreements.filter(
        (item) => item.status?.toLowerCase() === 'pending'
      ).length,

      approved: agreements.filter(
        (item) => item.status?.toLowerCase() === 'approved'
      ).length,

      rejected: agreements.filter(
        (item) => item.status?.toLowerCase() === 'rejected'
      ).length,
    };
  }, [agreements]);

  const filteredAgreements = useMemo(() => {
    if (filter === 'all') {
      return agreements;
    }

    return agreements.filter(
      (item) => item.status?.toLowerCase() === filter
    );
  }, [agreements, filter]);

  const formatDate = (value) => {
    if (!value) return 'N/A';

    const datePart = String(value).slice(0, 10);
    const parts = datePart.split('-');

    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    return datePart;
  };

  const reviewAgreement = async (agreement, status) => {
    if (!agreement.id) {
      setError('Agreement ID is missing.');
      return;
    }

    let reviewNote = '';

    if (status === 'rejected') {
      const enteredNote = window.prompt(
        'Enter the reason for rejecting this agreement:'
      );

      if (enteredNote === null) return;

      if (!enteredNote.trim()) {
        setError('Please provide a reason for rejection.');
        return;
      }

      reviewNote = enteredNote.trim();
    } else {
      reviewNote =
        window.prompt('Optional approval note:')?.trim() || '';
    }

    if (reviewNote.length > 500) {
      setError('The review note cannot exceed 500 characters.');
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to ${status} this parent payment agreement?`
    );

    if (!confirmed) return;

    setReviewingId(agreement.id);
    setError('');
    setSuccess('');

    try {
      await api.patch(
        `/finance/parent-agreements/${agreement.id}/review`,
        {
          status,
          review_note: reviewNote,
        }
      );

      setSuccess(
        `Parent payment agreement ${status} successfully.`
      );

      await loadAgreements();
    } catch (err) {
      console.error('Agreement review failed:', err);

      setError(
        err.response?.data?.message ||
          `Unable to ${status} this agreement.`
      );
    } finally {
      setReviewingId(null);
    }
  };

  const openAgreementLetter = async (agreement, download = false) => {
    if (!agreement.id) {
      setError('Agreement ID is missing.');
      return;
    }

    const previewWindow = download ? null : window.open('', '_blank');

    if (!download && !previewWindow) {
      setError('Please allow pop-ups to view the agreement letter.');
      return;
    }

    setOpeningLetterId(agreement.id);
    setError('');

    try {
      const response = await api.get(
        `/finance/parent-agreements/${agreement.id}/letter`,
        {
          responseType: 'blob',
          params: download ? { download: 1 } : {},
        }
      );

      const blobUrl = URL.createObjectURL(response.data);

      if (download) {
        const link = document.createElement('a');

        link.href = blobUrl;
        link.download = `parent-agreement-${agreement.id}`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      } else {
        previewWindow.location.href = blobUrl;

        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      }
    } catch (err) {
      if (previewWindow) {
        previewWindow.close();
      }

      console.error('Opening agreement letter failed:', err);

      setError(
        'Unable to open the agreement letter. Check that the letter exists and that you have permission to access it.'
      );
    } finally {
      setOpeningLetterId(null);
    }
  };

  return (
    <div className="animate-fade-in space-y-8">
      <DashboardWelcome
        title="Finance Dashboard"
        description="Manage school financial activities, monitor student payments, review parent payment agreements and prepare financial reports."
        name={user?.full_name}
      />

      {/* SUMMARY CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Finance Sections
          </p>

          <h3 className="mt-2 text-3xl font-extrabold text-[#173b70]">
            06
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Available workspaces
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Mines Completion
          </p>

          <h3 className="mt-2 text-3xl font-extrabold text-[#173b70]">
            110,000
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Required amount (FRW)
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Total Agreements
          </p>

          <h3 className="mt-2 text-3xl font-extrabold text-[#173b70]">
            {loading ? '...' : counts.all}
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Parent payment agreements
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Current User
          </p>

          <h3 className="mt-2 truncate text-lg font-extrabold text-[#173b70]">
            {user?.full_name || 'Finance User'}
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Finance workspace
          </p>
        </div>
      </div>

      {/* FINANCE SECTIONS */}
      <section>
        <SectionHeading
          title="Financial Management"
          description="Select a financial workspace to view and manage its records."
        />

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {financeSections.map((section) => (
            <FinanceInfoCard
              key={section.title}
              title={section.title}
              description={section.description}
              icon={section.icon}
              status={section.status}
              to={section.to}
            />
          ))}
        </div>
      </section>

      {/* PARENT PAYMENT AGREEMENTS */}
      <section className="space-y-5">
        <SectionHeading
          title="Parent Payment Agreements"
          description="View parent payment commitments and manage submitted agreements."
        />

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* AGREEMENT COUNTS */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { key: 'all', label: 'All Agreements' },
            { key: 'pending', label: 'Pending' },
            { key: 'approved', label: 'Approved' },
            { key: 'rejected', label: 'Rejected' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`rounded-2xl border p-5 text-left shadow-sm transition ${
                filter === item.key
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-blue-100 bg-white hover:border-blue-300'
              }`}
            >
              <p className="text-sm font-medium text-slate-500">
                {item.label}
              </p>

              <h3 className="mt-2 text-3xl font-extrabold text-[#173b70]">
                {loading ? '...' : counts[item.key]}
              </h3>
            </button>
          ))}
        </div>

        {/* TABLE HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold text-[#173b70]">
            {filter === 'all'
              ? 'All Agreements'
              : `${filter.charAt(0).toUpperCase()}${filter.slice(1)} Agreements`}
          </h3>

          <button
            type="button"
            onClick={loadAgreements}
            disabled={loading}
            className="rounded-xl bg-[#173b70] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>

        {/* LOADING */}
        {loading ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-10 text-center">
            <p className="font-semibold text-[#173b70]">
              Loading parent agreements...
            </p>
          </div>
        ) : filteredAgreements.length === 0 ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-10 text-center">
            <p className="text-3xl">📄</p>

            <h3 className="mt-3 font-bold text-[#173b70]">
              No agreements found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              There are currently no agreements in this category.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm">
            <table className="min-w-[1100px] w-full text-left text-sm">
              <thead className="bg-[#173b70] text-white">
                <tr>
                  <th className="px-5 py-4">Parent</th>
                  <th className="px-5 py-4">Students</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Academic Period</th>
                  <th className="px-5 py-4">Promised Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Letter</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-blue-50">
                {filteredAgreements.map((agreement) => {
                  const isPending =
                    agreement.status?.toLowerCase() === 'pending';

                  return (
                    <tr
                      key={agreement.id}
                      className="transition hover:bg-blue-50/40"
                    >
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#173b70]">
                          {agreement.parent_phone}
                        </p>

                        <p className="text-xs text-slate-400">
                          Agreement #{agreement.id}
                        </p>
                      </td>

                      <td className="max-w-64 px-5 py-4">
                        <p className="font-medium text-slate-700">
                          {agreement.student_names || 'No student names'}
                        </p>

                        <p className="text-xs text-slate-400">
                          {agreement.student_count || 0} student(s)
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-blue-50 px-3 py-1.5 font-semibold capitalize text-[#173b70]">
                          {agreement.payment_category || 'N/A'}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-700">
                          {agreement.year_name || 'N/A'}
                        </p>

                        <p className="text-xs text-slate-500">
                          {agreement.term_name || 'N/A'}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-600">
                        {formatDate(agreement.promised_payment_date)}
                      </td>

                      <td className="px-5 py-4">
                        <AgreementStatus status={agreement.status} />
                      </td>

                      <td className="px-5 py-4">
                        {agreement.letter_path ? (
                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              disabled={openingLetterId === agreement.id}
                              onClick={() =>
                                openAgreementLetter(agreement)
                              }
                              className="font-bold text-blue-700 hover:underline disabled:opacity-50"
                            >
                              {openingLetterId === agreement.id
                                ? 'Opening...'
                                : 'View Letter'}
                            </button>

                            <button
                              type="button"
                              disabled={openingLetterId === agreement.id}
                              onClick={() =>
                                openAgreementLetter(agreement, true)
                              }
                              className="text-left text-xs font-semibold text-slate-500 hover:text-blue-700"
                            >
                              Download
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            No letter uploaded
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {isPending ? (
                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              disabled={reviewingId === agreement.id}
                              onClick={() =>
                                reviewAgreement(agreement, 'approved')
                              }
                              className="rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700 disabled:opacity-50"
                            >
                              {reviewingId === agreement.id
                                ? 'Processing...'
                                : 'Approve'}
                            </button>

                            <button
                              type="button"
                              disabled={reviewingId === agreement.id}
                              onClick={() =>
                                reviewAgreement(agreement, 'rejected')
                              }
                              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Already reviewed
                          </span>
                        )}

                        {agreement.review_note && (
                          <p className="mt-2 max-w-40 text-xs text-slate-500">
                            Note: {agreement.review_note}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* FINANCE INFORMATION */}
      <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
            ℹ️
          </div>

          <div>
            <h3 className="font-extrabold text-[#173b70]">
              Finance Workspace
            </h3>

            <p className="text-sm text-slate-500">
              Financial operations and payment management
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-blue-50/70 p-4">
          <p className="text-sm leading-6 text-slate-600">
            Existing Animation payment records will be reused.
            Parent payment agreements are handled separately from
            actual completed payments. Approving an agreement does
            not automatically count it as a completed payment.
            Trip status records are not treated as proof of trip
            payment.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold">
          <span className="rounded-lg bg-red-50 px-3 py-2 text-red-600">
            Below 55,000 FRW
          </span>

          <span className="rounded-lg bg-yellow-50 px-3 py-2 text-yellow-700">
            55,000–84,999 FRW
          </span>

          <span className="rounded-lg bg-green-50 px-3 py-2 text-green-700">
            85,000+ FRW
          </span>
        </div>
      </section>
    </div>
  );
}
