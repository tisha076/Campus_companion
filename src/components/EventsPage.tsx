
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { UserProfile } from '../types';
import {
  getCampusEvents,
  createCampusEvent,
  updateCampusEvent,
  deleteCampusEvent,
} from '../services/api';
import type { CampusEvent, CreateCampusEvent } from '../services/api';

interface EventsPageProps {
  user: UserProfile;
}

type EventId = string | number;

const emptyForm: CreateCampusEvent = {
  title: '',
  description: '',
  event_date: '',
  location: '',
  organizer: '',
};

const getToken = () =>
  localStorage.getItem('token') ||
  sessionStorage.getItem('token') ||
  '';

const formatDate = (date: string) => {
  if (!date) return 'Date unavailable';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const toDateTimeLocal = (date: string) => {
  if (!date) return '';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return '';

  const localDate = new Date(
    parsedDate.getTime() -
      parsedDate.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 16);
};

export const EventsPage: React.FC<EventsPageProps> = ({ user }) => {
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<CreateCampusEvent>(emptyForm);

  const [editingId, setEditingId] = useState<EventId | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const role = String(user.role || 'student').trim().toLowerCase();
  const canManage = role === 'teacher' || role === 'admin';

  // LOAD EVENTS
  const loadEvents = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setError('Please log in to view campus events.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await getCampusEvents(token);

      const records =
        response?.events ||
        response?.data?.events ||
        response?.data ||
        (Array.isArray(response) ? response : []);

      setEvents(Array.isArray(records) ? records : []);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Unable to load campus events. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  // SEARCH AND SORT EVENTS
  const filteredEvents = useMemo(() => {
    const query = search.toLowerCase().trim();

    return [...events]
      .filter((event) => {
        return (
          String(event.title || '').toLowerCase().includes(query) ||
          String(event.description || '').toLowerCase().includes(query) ||
          String(event.location || '').toLowerCase().includes(query) ||
          String(event.organizer || '').toLowerCase().includes(query)
        );
      })
      .sort(
        (a, b) =>
          new Date(a.event_date).getTime() -
          new Date(b.event_date).getTime()
      );
  }, [events, search]);

  // OPEN CREATE FORM
  const openCreateForm = () => {
    setForm({
      ...emptyForm,
      organizer: user.full_name || '',
    });

    setEditingId(null);
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  // OPEN EDIT FORM
  const openEditForm = (event: CampusEvent) => {
    if (event.event_id === undefined || event.event_id === null) {
      setError('Cannot edit this event because its ID is missing.');
      return;
    }

    setForm({
      title: event.title || '',
      description: event.description || '',
      event_date: toDateTimeLocal(event.event_date),
      location: event.location || '',
      organizer: event.organizer || user.full_name || '',
    });

    setEditingId(event.event_id);
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  // CREATE OR UPDATE EVENT
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const token = getToken();

    if (!canManage) {
      setError('You do not have permission to manage campus events.');
      return;
    }

    if (!token) {
      setError('Your session has expired. Please log in again.');
      return;
    }

    if (
      !form.title.trim() ||
      !form.event_date ||
      !form.location.trim()
    ) {
      setError('Please complete the title, date, and location.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const eventData: CreateCampusEvent = {
        title: form.title.trim(),
        description: form.description.trim(),
        event_date: form.event_date,
        location: form.location.trim(),
        organizer: form.organizer.trim() || user.full_name,
      };

      if (editingId !== null) {
        await updateCampusEvent(editingId, eventData, token);
        setSuccess('Campus event updated successfully.');
      } else {
        await createCampusEvent(eventData, token);
        setSuccess('Campus event created successfully.');
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await loadEvents();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Unable to save the event. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE EVENT
  const handleDelete = async (eventId: EventId | undefined) => {
    if (eventId === undefined || eventId === null) {
      setError('Cannot delete this event because its ID is missing.');
      return;
    }

    const confirmed = window.confirm(
      'Are you sure you want to delete this campus event?'
    );

    if (!confirmed) return;

    const token = getToken();

    if (!token) {
      setError('Your session has expired. Please log in again.');
      return;
    }

    try {
      setError('');
      setSuccess('');

      await deleteCampusEvent(eventId, token);

      setEvents((previous) =>
        previous.filter((event) => event.event_id !== eventId)
      );

      setSuccess('Campus event deleted successfully.');
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Unable to delete the event. Please try again.'
      );
    }
  };

  return (
    <div className="container max-w-7xl py-5">

      {/* PAGE HEADER */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <span className="badge bg-primary-subtle text-primary rounded-pill mb-2 px-3 py-2">
            CAMPUS ACTIVITIES
          </span>

          <h2 className="fw-bold text-body mb-1">
            Campus Events
          </h2>

          <p className="text-secondary mb-0">
            Discover upcoming events, activities, and opportunities on campus.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            className="btn btn-primary rounded-pill px-4 py-2 bg-gradient-accent border-0 fw-semibold"
            onClick={openCreateForm}
          >
            <i className="bi bi-plus-lg me-2"></i>
            Create Event
          </button>
        )}
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="alert alert-danger rounded-3">
          {error}
        </div>
      )}

      {/* SUCCESS MESSAGE */}
      {success && (
        <div className="alert alert-success rounded-3">
          {success}
        </div>
      )}

      {/* CREATE / EDIT FORM */}
      {showForm && (
        <div className="glass-card rounded-4 p-4 mb-4 shadow-sm">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold text-body mb-0">
              {editingId !== null
                ? 'Edit Campus Event'
                : 'Create New Event'}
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
              <label className="form-label fw-semibold">
                Event Title
              </label>

              <input
                type="text"
                className="form-control"
                maxLength={200}
                value={form.title}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="Enter event title"
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">
                Event Description
              </label>

              <textarea
                className="form-control"
                rows={5}
                maxLength={5000}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe the event..."
              />

              <small className="text-secondary">
                {form.description.length}/5000 characters
              </small>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold">
                  Event Date and Time
                </label>

                <input
                  type="datetime-local"
                  className="form-control"
                  value={form.event_date}
                  onChange={(e) =>
                    setForm({ ...form, event_date: e.target.value })
                  }
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">
                  Event Location
                </label>

                <input
                  type="text"
                  className="form-control"
                  maxLength={255}
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="Enter event location"
                  required
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">
                Organizer
              </label>

              <input
                type="text"
                className="form-control"
                maxLength={200}
                value={form.organizer}
                onChange={(e) =>
                  setForm({ ...form, organizer: e.target.value })
                }
                placeholder="Enter organizer name"
              />
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="btn btn-primary rounded-pill px-4 bg-gradient-accent border-0"
              >
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Save Changes'
                    : 'Publish Event'}
              </button>

              <button
                type="button"
                className="btn btn-outline-secondary rounded-pill px-4"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SEARCH */}
      <div className="glass-card rounded-4 p-3 p-md-4 mb-4">
        <div className="input-group">
          <span className="input-group-text bg-transparent">
            <i className="bi bi-search"></i>
          </span>

          <input
            type="text"
            className="form-control"
            placeholder="Search events by title, description, location, or organizer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* EVENT LIST */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary"></div>

          <p className="text-secondary mt-3">
            Loading campus events...
          </p>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="glass-card rounded-4 text-center py-5 px-3">
          <i className="bi bi-calendar-event fs-1 text-secondary"></i>

          <h5 className="fw-bold text-body mt-3">
            No events found
          </h5>

          <p className="text-secondary mb-0">
            {search
              ? 'Try another search keyword.'
              : 'There are no campus events available yet.'}
          </p>
        </div>
      ) : (
        <div className="row g-4">
          {filteredEvents.map((event) => (
            <div
              className="col-12 col-md-6 col-xl-4"
              key={event.event_id ?? `${event.title}-${event.event_date}`}
            >
              <article className="glass-card rounded-4 p-4 shadow-sm h-100 d-flex flex-column">

                <div className="d-flex align-items-center justify-content-between mb-3">
                  <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2">
                    <i className="bi bi-calendar-event me-1"></i>
                    Campus Event
                  </span>

                  {canManage && (
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary rounded-pill"
                        onClick={() => openEditForm(event)}
                        title="Edit event"
                        aria-label="Edit event"
                      >
                        <i className="bi bi-pencil"></i>
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger rounded-pill"
                        onClick={() => handleDelete(event.event_id)}
                        title="Delete event"
                        aria-label="Delete event"
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  )}
                </div>

                <h5 className="fw-bold text-body mb-3">
                  {event.title}
                </h5>

                <p
                  className="text-secondary mb-4 flex-grow-1"
                  style={{ whiteSpace: 'pre-wrap' }}
                >
                  {event.description || 'No description provided.'}
                </p>

                <div className="border-top border-subtle pt-3">
                  <div className="d-flex align-items-start gap-2 text-secondary small mb-2">
                    <i className="bi bi-clock text-primary"></i>
                    <span>{formatDate(event.event_date)}</span>
                  </div>

                  <div className="d-flex align-items-start gap-2 text-secondary small mb-2">
                    <i className="bi bi-geo-alt text-primary"></i>
                    <span>{event.location}</span>
                  </div>

                  <div className="d-flex align-items-start gap-2 text-secondary small">
                    <i className="bi bi-person-circle text-primary"></i>
                    <span>
                      Organized by {event.organizer || 'Campus Organizer'}
                    </span>
                  </div>
                </div>

              </article>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EventsPage;
