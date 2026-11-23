
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { UserProfile } from '../types';
import {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../services/api';

interface AnnouncementsPageProps {
  user: UserProfile;
}

interface AnnouncementItem {
  id: number;
  title: string;
  summary: string;
  category: string;
  author: string;
  userId: number;
  createdAt: string;
  isOwner: boolean | number;
}

const categories = [
  'Academic',
  'Event',
  'Campus Life',
  'Examination',
  'General',
];

const emptyForm = {
  title: '',
  summary: '',
  category: 'General',
};

export const AnnouncementsPage: React.FC<AnnouncementsPageProps> = ({
  user,
}) => {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Normalize role regardless of database capitalization.
  const role = String(user.role || 'Student').trim().toLowerCase();

  const isTeacher = role === 'teacher';
  const isAdmin = role === 'admin';
  const canManage = isTeacher || isAdmin;

  const getToken = () =>
    localStorage.getItem('token') ||
    sessionStorage.getItem('token') ||
    '';

  const loadAnnouncements = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setError('Please log in to view announcements.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await getAnnouncements(token);

      const records =
        response?.announcements ||
        response?.data?.announcements ||
        response?.data ||
        (Array.isArray(response) ? response : []);

      setAnnouncements(Array.isArray(records) ? records : []);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Unable to load announcements. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.summary.toLowerCase().includes(search.toLowerCase()) ||
        item.author.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === 'All' ||
        item.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [announcements, search, categoryFilter]);

  // Admin can manage all announcements.
  // Teacher can manage only announcements they own.
  const canEdit = (item: AnnouncementItem) =>
    isAdmin || (isTeacher && Boolean(item.isOwner));

  const openCreateForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  const openEditForm = (item: AnnouncementItem) => {
    setForm({
      title: item.title,
      summary: item.summary,
      category: item.category,
    });

    setEditingId(item.id);
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const token = getToken();

    if (!canManage) {
      setError('You do not have permission to manage announcements.');
      return;
    }

    if (!token) {
      setError('Your session has expired. Please log in again.');
      return;
    }

    if (!form.title.trim() || !form.summary.trim()) {
      setError('Please enter both a title and announcement details.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      if (editingId !== null) {
        await updateAnnouncement(editingId, form, token);
        setSuccess('Announcement updated successfully.');
      } else {
        await createAnnouncement(form, token);
        setSuccess('Announcement published successfully.');
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await loadAnnouncements();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Unable to save announcement. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this announcement?')) {
      return;
    }

    if (!getToken()) {
      setError('Your session has expired. Please log in again.');
      return;
    }

    try {
      setError('');
      setSuccess('');

      await deleteAnnouncement(id, getToken());

      setAnnouncements((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSuccess('Announcement deleted successfully.');
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Unable to delete announcement.'
      );
    }
  };

  return (
    <div className="container max-w-7xl py-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <span className="badge bg-primary-subtle text-primary rounded-pill mb-2 px-3 py-2">
            CAMPUS UPDATES
          </span>

          <h2 className="fw-bold text-body mb-1">
            Announcements
          </h2>

          <p className="text-secondary mb-0">
            Stay informed about the latest campus news and updates.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            className="btn btn-primary rounded-pill px-4 py-2 bg-gradient-accent border-0 fw-semibold"
            onClick={openCreateForm}
          >
            <i className="bi bi-plus-lg me-2"></i>
            Create Announcement
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-danger rounded-3">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success rounded-3">
          {success}
        </div>
      )}

      {showForm && (
        <div className="glass-card rounded-4 p-4 mb-4 shadow-sm">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold text-body mb-0">
              {editingId !== null ? 'Edit Announcement' : 'New Announcement'}
            </h5>

            <button
              type="button"
              className="btn-close"
              onClick={() => setShowForm(false)}
              aria-label="Close"
            />
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Title</label>
              <input
                className="form-control"
                maxLength={200}
                value={form.title}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="Enter announcement title"
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Category</label>
              <select
                className="form-select"
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value })
                }
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">
                Announcement Details
              </label>
              <textarea
                className="form-control"
                rows={5}
                maxLength={5000}
                value={form.summary}
                onChange={(e) =>
                  setForm({ ...form, summary: e.target.value })
                }
                placeholder="Write your announcement..."
                required
              />
              <small className="text-secondary">
                {form.summary.length}/5000 characters
              </small>
            </div>

            <div className="d-flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="btn btn-primary rounded-pill px-4 bg-gradient-accent border-0"
              >
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Save Changes'
                    : 'Publish'}
              </button>

              <button
                type="button"
                className="btn btn-outline-secondary rounded-pill px-4"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="glass-card rounded-4 p-3 p-md-4 mb-4">
        <div className="row g-3">
          <div className="col-md-7">
            <div className="input-group">
              <span className="input-group-text bg-transparent">
                <i className="bi bi-search"></i>
              </span>

              <input
                className="form-control"
                placeholder="Search announcements..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="col-md-5">
            <select
              className="form-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary"></div>
          <p className="text-secondary mt-3">Loading announcements...</p>
        </div>
      ) : filteredAnnouncements.length === 0 ? (
        <div className="glass-card rounded-4 text-center py-5 px-3">
          <i className="bi bi-megaphone fs-1 text-secondary"></i>
          <h5 className="fw-bold text-body mt-3">
            No announcements found
          </h5>
          <p className="text-secondary mb-0">
            Try another search or category.
          </p>
        </div>
      ) : (
        <div className="row g-4">
          {filteredAnnouncements.map((item) => (
            <div className="col-12" key={item.id}>
              <article className="glass-card rounded-4 p-4 shadow-sm h-100">
                <div className="d-flex flex-wrap justify-content-between gap-3">
                  <div className="flex-grow-1">
                    <span className="badge bg-primary-subtle text-primary rounded-pill mb-3">
                      {item.category}
                    </span>

                    <h5 className="fw-bold text-body mb-2">
                      {item.title}
                    </h5>

                    <p
                      className="text-secondary mb-3"
                      style={{ whiteSpace: 'pre-wrap' }}
                    >
                      {item.summary}
                    </p>

                    <div className="d-flex flex-wrap gap-3 text-secondary small">
                      <span>
                        <i className="bi bi-person-circle me-1"></i>
                        {item.author}
                      </span>

                      <span>
                        <i className="bi bi-calendar3 me-1"></i>
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : 'Date unavailable'}
                      </span>
                    </div>
                  </div>

                  {canEdit(item) && (
                    <div className="d-flex gap-2 align-self-start">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary rounded-pill"
                        onClick={() => openEditForm(item)}
                        title="Edit announcement"
                      >
                        <i className="bi bi-pencil"></i>
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger rounded-pill"
                        onClick={() => handleDelete(item.id)}
                        title="Delete announcement"
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AnnouncementsPage;
