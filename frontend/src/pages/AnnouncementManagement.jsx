
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Globe,
  Megaphone,
  Newspaper,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
  Users,
  X
} from 'lucide-react';

import { Link } from 'react-router-dom';
import api, { getResponseData } from '../services/api';

// ======================================================
// CONSTANTS
// ======================================================

const EMPTY_FORM = {
  title: '',
  content: '',
  audience: 'parents',
  expires_at: '',
  status: 'draft'
};

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' }
];

const AUDIENCE_OPTIONS = [
  { value: 'parents', label: 'Parents' },
  { value: 'students', label: 'Students' },
  { value: 'both', label: 'Parents and Students' }
];

// ======================================================
// HELPERS
// ======================================================

function getRecords(response) {
  const data = getResponseData(response);

  if (Array.isArray(data)) return data;

  return data?.announcements || data?.records || [];
}

function formatDate(value) {
  if (!value) return 'No expiry date';

  const date = String(value).slice(0, 10);
  const parts = date.split('-');

  if (parts.length !== 3) return date;

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getStatusStyle(status) {
  switch (String(status || '').toLowerCase()) {
    case 'published':
      return 'bg-green-100 text-green-700';

    case 'archived':
      return 'bg-slate-200 text-slate-700';

    default:
      return 'bg-yellow-100 text-yellow-800';
  }
}

function getAudienceLabel(audience) {
  return (
    AUDIENCE_OPTIONS.find((item) => item.value === audience)?.label ||
    audience ||
    'Not specified'
  );
}

// ======================================================
// STATUS BADGE
// ======================================================

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${getStatusStyle(
        status
      )}`}
    >
      {status || 'draft'}
    </span>
  );
}

// ======================================================
// SUMMARY CARD
// ======================================================

function SummaryCard({ title, value, icon, description }) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-2 text-3xl font-extrabold text-[#173b70]">
            {value}
          </h3>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#173b70]">
          {icon}
        </div>
      </div>
    </div>
  );
}

// ======================================================
// MAIN ANNOUNCEMENT MANAGEMENT
// ======================================================

export default function AnnouncementManagement() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingStatusId, setChangingStatusId] = useState(null);

  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // ====================================================
  // LOAD ANNOUNCEMENTS
  // ====================================================

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get('/announcements');

      setAnnouncements(getRecords(response));
    } catch (err) {
      console.error('Loading announcements failed:', err);

      setError(
        err.response?.data?.message ||
          'Unable to load announcements. Please check your connection and permissions.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  // ====================================================
  // SUMMARY COUNTS
  // ====================================================

  const counts = useMemo(() => ({
    all: announcements.length,

    draft: announcements.filter(
      (item) => item.status === 'draft'
    ).length,

    published: announcements.filter(
      (item) => item.status === 'published'
    ).length,

    archived: announcements.filter(
      (item) => item.status === 'archived'
    ).length
  }), [announcements]);

  // ====================================================
  // FILTER AND SEARCH
  // ====================================================

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((item) => {
      const matchesFilter =
        filter === 'all' || item.status === filter;

      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        String(item.title || '').toLowerCase().includes(searchText) ||
        String(item.content || '').toLowerCase().includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [announcements, filter, search]);

  // ====================================================
  // FORM HANDLERS
  // ====================================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const resetEditor = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowEditor(false);
    setError('');
  };

  const openCreateEditor = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setError('');
    setSuccess('');
    setShowEditor(true);
  };

  const openEditEditor = (announcement) => {
    setEditingId(announcement.id);

    setForm({
      title: announcement.title || '',
      content: announcement.content || '',
      audience: announcement.audience || 'parents',
      expires_at: announcement.expires_at
        ? String(announcement.expires_at).slice(0, 10)
        : '',
      status: announcement.status || 'draft'
    });

    setError('');
    setSuccess('');
    setShowEditor(true);

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  // ====================================================
  // SAVE ANNOUNCEMENT
  // ====================================================

  const saveAnnouncement = async (event, selectedStatus) => {
    event.preventDefault();

    const title = form.title.trim();
    const content = form.content.trim();

    if (!title || !content) {
      setError('Please enter both the announcement title and content.');
      return;
    }

    if (title.length > 200) {
      setError('The announcement title cannot exceed 200 characters.');
      return;
    }

    if (!['parents', 'students', 'both'].includes(form.audience)) {
      setError('Please select a valid audience.');
      return;
    }

    if (!['draft', 'published'].includes(selectedStatus)) {
      setError('Invalid announcement status.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      title,
      content,
      audience: form.audience,
      status: selectedStatus,
      expires_at: form.expires_at || null
    };

    try {
      if (editingId) {
        await api.put(`/announcements/${editingId}`, payload);

        setSuccess(
          selectedStatus === 'published'
            ? 'Announcement updated and published successfully.'
            : 'Announcement updated successfully.'
        );
      } else {
        await api.post('/announcements', payload);

        setSuccess(
          selectedStatus === 'published'
            ? 'Announcement published successfully.'
            : 'Announcement saved as a draft successfully.'
        );
      }

      resetEditor();
      await loadAnnouncements();
    } catch (err) {
      console.error('Saving announcement failed:', err);

      setError(
        err.response?.data?.message ||
          'Unable to save the announcement. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  // ====================================================
  // CHANGE ANNOUNCEMENT STATUS
  // ====================================================

  const changeStatus = async (announcement, status) => {
    const actionLabels = {
      published: 'publish',
      archived: 'archive',
      draft: 'return to draft'
    };

    const action = actionLabels[status];

    if (!window.confirm(`Are you sure you want to ${action} this announcement?`)) {
      return;
    }

    setChangingStatusId(announcement.id);
    setError('');
    setSuccess('');

    try {
      await api.patch(
        `/announcements/${announcement.id}/status`,
        { status }
      );

      setSuccess(`Announcement ${status} successfully.`);

      await loadAnnouncements();
    } catch (err) {
      console.error('Announcement status update failed:', err);

      setError(
        err.response?.data?.message ||
          `Unable to ${action} this announcement.`
      );
    } finally {
      setChangingStatusId(null);
    }
  };

  // ====================================================
  // DELETE IS NOT ENABLED
  // Announcements are archived instead to preserve records.
  // ====================================================

  return (
    <div className="animate-fade-in space-y-8">

      {/* HEADER */}

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#142B59] to-[#2563EB] p-6 text-white shadow-lg md:p-8">
        <div className="relative z-10">
          <Link
            to="/"
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-100 transition hover:text-white"
          >
            <ArrowLeft size={17} />
            Back to Public Home
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-100">
                SIMS COMMUNICATION CENTER
              </span>

              <h1 className="mt-4 text-2xl font-extrabold md:text-3xl">
                Announcements Management
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100 md:text-base">
                Write official school announcements, communicate important
                information to parents and students, and publish notices
                to the Public Home page.
              </p>
            </div>

            <button
              type="button"
              onClick={openCreateEditor}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-orange-600"
            >
              <Plus size={19} />
              Write Announcement
            </button>
          </div>
        </div>

        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border-[25px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-blue-400/10 blur-2xl" />
      </div>

      {/* ALERTS */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <X size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      {/* SUMMARY */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="All Announcements"
          value={counts.all}
          description="Total saved records"
          icon={<Newspaper size={23} />}
        />

        <SummaryCard
          title="Published"
          value={counts.published}
          description="Available to the selected audience"
          icon={<Globe size={23} />}
        />

        <SummaryCard
          title="Drafts"
          value={counts.draft}
          description="Not yet published"
          icon={<FileText size={23} />}
        />

        <SummaryCard
          title="Archived"
          value={counts.archived}
          description="Previous announcements"
          icon={<Bell size={23} />}
        />
      </div>

      {/* ANNOUNCEMENT EDITOR */}

      {showEditor && (
        <section
          id="announcement-editor"
          className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 bg-blue-50/60 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#173b70] text-white">
                <Edit3 size={21} />
              </div>

              <div>
                <h2 className="font-extrabold text-[#173b70]">
                  {editingId ? 'Edit Announcement' : 'Write New Announcement'}
                </h2>

                <p className="text-xs text-slate-500">
                  Prepare an official school communication.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetEditor}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-red-600"
              aria-label="Close editor"
            >
              <X size={21} />
            </button>
          </div>

          <form className="space-y-6 p-5 md:p-7">
            {/* TITLE */}

            <div>
              <label
                htmlFor="announcement-title"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                Announcement Title *
              </label>

              <input
                id="announcement-title"
                name="title"
                type="text"
                value={form.title}
                onChange={handleChange}
                maxLength={200}
                required
                placeholder="Example: Important Notice to Parents"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-1 text-right text-xs text-slate-400">
                {form.title.length}/200 characters
              </p>
            </div>

            {/* CONTENT */}

            <div>
              <label
                htmlFor="announcement-content"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                Announcement Document / Message *
              </label>

              <textarea
                id="announcement-content"
                name="content"
                value={form.content}
                onChange={handleChange}
                required
                rows={14}
                placeholder={`Write your official school announcement here.

Dear Parents and Guardians,

The school administration would like to inform you that...

Thank you for your cooperation.

School Administration`}
                className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-4 text-sm leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-2 text-xs text-slate-500">
                Write the complete message as you want parents or students
                to read it on the Public Home page.
              </p>
            </div>

            {/* AUDIENCE AND EXPIRY */}

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="announcement-audience"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  <span className="inline-flex items-center gap-2">
                    <Users size={16} />
                    Announcement Audience *
                  </span>
                </label>

                <select
                  id="announcement-audience"
                  name="audience"
                  value={form.audience}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {AUDIENCE_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="announcement-expiry"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays size={16} />
                    Expiry Date (Optional)
                  </span>
                </label>

                <input
                  id="announcement-expiry"
                  name="expires_at"
                  type="date"
                  value={form.expires_at}
                  onChange={handleChange}
                  min={new Date().toISOString().slice(0, 10)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1 text-xs text-slate-400">
                  The announcement will stop appearing publicly after this date.
                </p>
              </div>
            </div>

            {/* AUDIENCE INFORMATION */}

            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
              <div className="flex items-start gap-3">
                <Megaphone size={21} className="mt-0.5 shrink-0 text-[#173b70]" />

                <div>
                  <p className="text-sm font-bold text-[#173b70]">
                    Publication information
                  </p>

                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {form.audience === 'parents'
                      ? 'This announcement will be displayed to parents on Public Home after publishing.'
                      : form.audience === 'students'
                        ? 'This announcement is intended for students. Your current public announcements endpoint does not display student-only announcements to parents.'
                        : 'This announcement will be displayed to both parents and students when published. It will appear on Public Home.'}
                  </p>
                </div>
              </div>
            </div>

            {/* ACTIONS */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={resetEditor}
                disabled={saving}
                className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <div className="flex flex-wrap gap-3">
                {/* SAVE DRAFT */}

                <button
                  type="button"
                  disabled={saving}
                  onClick={(event) => saveAnnouncement(event, 'draft')}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-bold text-[#173b70] transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={17} />
                  {saving ? 'Saving...' : 'Save Draft'}
                </button>

                {/* PUBLISH ANNOUNCEMENT - VISIBILITY FIX */}

                <button
                  type="button"
                  disabled={saving}
                  onClick={(event) => saveAnnouncement(event, 'published')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    minWidth: '210px',
                    minHeight: '48px',
                    padding: '12px 20px',
                    backgroundColor: saving ? '#cbd5e1' : '#f97316',
                    color: '#ffffff',
                    opacity: 1,
                    visibility: 'visible',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: 700,
                    fontSize: '14px',
                    cursor: saving ? 'not-allowed' : 'pointer'
                  }}
                  className="shadow-md transition hover:!bg-orange-600 disabled:cursor-not-allowed"
                >
                  <Send
                    size={17}
                    color="#ffffff"
                    className="shrink-0"
                  />

                  <span
                    style={{
                      color: '#ffffff',
                      display: 'inline-block',
                      visibility: 'visible'
                    }}
                  >
                    {saving ? 'Processing...' : 'Publish Announcement'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* ANNOUNCEMENT RECORDS */}

      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-[#173b70]">
              School Announcements
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage your saved, published and archived communications.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAnnouncements}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#173b70] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* FILTERS */}

        <div className="flex flex-col gap-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              { value: 'all', label: 'All', count: counts.all },
              { value: 'published', label: 'Published', count: counts.published },
              { value: 'draft', label: 'Drafts', count: counts.draft },
              { value: 'archived', label: 'Archived', count: counts.archived }
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                  filter === item.value
                    ? 'bg-[#173b70] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-[#173b70]'
                }`}
              >
                {item.label} ({item.count})
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search announcements..."
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 md:max-w-xs"
          />
        </div>

        {/* LOADING */}

        {loading ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-12 text-center">
            <RefreshCw className="mx-auto animate-spin text-[#173b70]" size={30} />
            <p className="mt-3 font-semibold text-[#173b70]">
              Loading announcements...
            </p>
          </div>
        ) : filteredAnnouncements.length === 0 ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-[#173b70]">
              <Newspaper size={30} />
            </div>

            <h3 className="mt-4 font-extrabold text-[#173b70]">
              No announcements found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {search
                ? 'Try another search term.'
                : 'Start by writing your first school announcement.'}
            </p>

            {!search && (
              <button
                type="button"
                onClick={openCreateEditor}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600"
              >
                <Plus size={17} />
                Write Announcement
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">
            {filteredAnnouncements.map((announcement) => (
              <article
                key={announcement.id}
                className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="border-b border-blue-50 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <StatusBadge status={announcement.status} />

                    <span className="text-xs text-slate-400">
                      #{announcement.id}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-extrabold text-[#173b70]">
                    {announcement.title}
                  </h3>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Users size={14} />
                      {getAudienceLabel(announcement.audience)}
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={14} />
                      Expires: {formatDate(announcement.expires_at)}
                    </span>
                  </div>
                </div>

                <div className="p-5">
                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
                    {String(announcement.content || '').length > 350
                      ? `${String(announcement.content).slice(0, 350)}...`
                      : announcement.content}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => openEditEditor(announcement)}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-[#173b70] transition hover:bg-blue-100"
                    >
                      <Edit3 size={15} />
                      Edit
                    </button>

                    <div className="flex flex-wrap gap-2">
                      {announcement.status !== 'published' && (
                        <button
                          type="button"
                          disabled={changingStatusId === announcement.id}
                          onClick={() => changeStatus(announcement, 'published')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-green-700 disabled:opacity-50"
                        >
                          <Globe size={14} />
                          Publish
                        </button>
                      )}

                      {announcement.status === 'published' && (
                        <button
                          type="button"
                          disabled={changingStatusId === announcement.id}
                          onClick={() => changeStatus(announcement, 'draft')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-yellow-100 px-3 py-2 text-xs font-bold text-yellow-800 transition hover:bg-yellow-200 disabled:opacity-50"
                        >
                          <FileText size={14} />
                          Unpublish
                        </button>
                      )}

                      {announcement.status !== 'archived' && (
                        <button
                          type="button"
                          disabled={changingStatusId === announcement.id}
                          onClick={() => changeStatus(announcement, 'archived')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200 disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                          Archive
                        </button>
                      )}

                      {announcement.status === 'archived' && (
                        <button
                          type="button"
                          disabled={changingStatusId === announcement.id}
                          onClick={() => changeStatus(announcement, 'draft')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-[#173b70] transition hover:bg-blue-100 disabled:opacity-50"
                        >
                          <FileText size={14} />
                          Restore
                        </button>
                      )}
                    </div>
                  </div>

                  {changingStatusId === announcement.id && (
                    <p className="mt-3 text-xs font-semibold text-blue-600">
                      Updating announcement...
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* INFORMATION */}

      <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#173b70]">
            <Eye size={22} />
          </div>

          <div>
            <h3 className="font-extrabold text-[#173b70]">
              Public Home Visibility
            </h3>

            <p className="text-sm text-slate-500">
              How announcements reach parents.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-blue-50/70 p-4 text-sm leading-6 text-slate-600">
          Only published announcements intended for parents or both
          parents and students appear through your current Public Home
          announcements endpoint. Drafts and archived announcements
          remain private to the management dashboard.
        </div>
      </section>
    </div>
  );
}
