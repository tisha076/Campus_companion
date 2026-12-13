
import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  createLostAndFoundItem,
  deleteLostAndFoundItem,
  getLostAndFoundItems,
  updateLostAndFoundStatus,
  type CreateLostAndFoundItem,
  type LostAndFoundItem,
  type LostAndFoundStatus,
  type LostAndFoundType,
} from "../services/api";

const emptyForm: CreateLostAndFoundItem = {
  itemType: "Lost",
  itemName: "",
  description: "",
  location: "",
  itemDate: new Date().toISOString().slice(0, 10),
  contactInfo: "",
};

export const LostAndFoundPage: React.FC = () => {
  const [items, setItems] = useState<LostAndFoundItem[]>([]);
  const [form, setForm] = useState<CreateLostAndFoundItem>(emptyForm);

  const [filterType, setFilterType] =
    useState<"All" | LostAndFoundType>("All");

  const [filterStatus, setFilterStatus] =
    useState<"All" | LostAndFoundStatus>("Active");

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [actionId, setActionId] =
    useState<number | string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    "";

  const loadItems = useCallback(async () => {
    if (!token) {
      setError("Please log in to view Lost and Found listings.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const filters = {
        ...(filterType !== "All" ? { type: filterType } : {}),
        ...(filterStatus !== "All" ? { status: filterStatus } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      };

      const response = await getLostAndFoundItems(token, filters);

      setItems(Array.isArray(response?.items) ? response.items : []);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Unable to load Lost and Found listings."
      );
    } finally {
      setLoading(false);
    }
  }, [token, filterType, filterStatus, search]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const updateField = (
    field: keyof CreateLostAndFoundItem,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      !form.itemName.trim() ||
      !form.description.trim() ||
      !form.location.trim() ||
      !form.contactInfo.trim() ||
      !form.itemDate
    ) {
      setError("Please complete all fields.");
      return;
    }

    if (!token) {
      setError("Please log in first.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await createLostAndFoundItem(
        {
          ...form,
          itemName: form.itemName.trim(),
          description: form.description.trim(),
          location: form.location.trim(),
          contactInfo: form.contactInfo.trim(),
        },
        token
      );

      setSuccess(response?.message || "Listing posted successfully!");
      setForm(emptyForm);
      setShowForm(false);

      await loadItems();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Failed to post your listing."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (
    item: LostAndFoundItem,
    status: LostAndFoundStatus
  ) => {
    if (!token) {
      setError("Please log in first.");
      return;
    }

    try {
      setActionId(item.id);
      setError("");
      setSuccess("");

      const response = await updateLostAndFoundStatus(
        item.id,
        status,
        token
      );

      setSuccess(response?.message || "Listing status updated!");
      await loadItems();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Unable to update listing status."
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (item: LostAndFoundItem) => {
    if (!token) {
      setError("Please log in first.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.itemName}"?`
    );

    if (!confirmed) return;

    try {
      setActionId(item.id);
      setError("");
      setSuccess("");

      const response = await deleteLostAndFoundItem(item.id, token);

      setSuccess(response?.message || "Listing deleted successfully!");
      await loadItems();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Unable to delete listing."
      );
    } finally {
      setActionId(null);
    }
  };

  const counts = useMemo(
    () => ({
      total: items.length,
      lost: items.filter((item) => item.itemType === "Lost").length,
      found: items.filter((item) => item.itemType === "Found").length,
    }),
    [items]
  );

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="text-primary fw-semibold small mb-2">
            CAMPUS COMMUNITY
          </div>

          <h2 className="fw-bold mb-2">Lost &amp; Found</h2>

          <p className="text-muted mb-0">
            Help your campus community find lost belongings and return found items.
          </p>
        </div>

        <button
          className="btn btn-primary rounded-pill px-4"
          onClick={() => {
            setShowForm((previous) => !previous);
            setError("");
            setSuccess("");
          }}
        >
          <i className="bi bi-plus-circle me-2" />
          {showForm ? "Close Form" : "Post an Item"}
        </button>
      </div>

      {error && (
        <div className="alert alert-danger alert-dismissible">
          {error}

          <button
            type="button"
            className="btn-close"
            onClick={() => setError("")}
          />
        </div>
      )}

      {success && (
        <div className="alert alert-success alert-dismissible">
          {success}

          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccess("")}
          />
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-4">
              <div className="text-muted small">Total Listings</div>
              <h3 className="fw-bold mb-0">{counts.total}</h3>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-4">
              <div className="text-muted small">Lost Items</div>
              <h3 className="fw-bold text-danger mb-0">{counts.lost}</h3>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-4">
              <div className="text-muted small">Found Items</div>
              <h3 className="fw-bold text-success mb-0">{counts.found}</h3>
            </div>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="card border-0 shadow-sm rounded-4 mb-4">
          <div className="card-body p-4">
            <h5 className="fw-bold mb-4">Create a Listing</h5>

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Listing Type
                </label>

                <div className="d-flex gap-3">
                  {(["Lost", "Found"] as LostAndFoundType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      className={`btn rounded-pill px-4 ${
                        form.itemType === type
                          ? type === "Lost"
                            ? "btn-danger"
                            : "btn-success"
                          : "btn-outline-secondary"
                      }`}
                      onClick={() => updateField("itemType", type)}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Item Name
                  </label>

                  <input
                    className="form-control"
                    maxLength={150}
                    value={form.itemName}
                    onChange={(e) => updateField("itemName", e.target.value)}
                    placeholder="e.g. Black wallet"
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Location
                  </label>

                  <input
                    className="form-control"
                    maxLength={255}
                    value={form.location}
                    onChange={(e) => updateField("location", e.target.value)}
                    placeholder="Where was it lost or found?"
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Lost / Found Date
                  </label>

                  <input
                    type="date"
                    className="form-control"
                    value={form.itemDate}
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => updateField("itemDate", e.target.value)}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Contact Information
                  </label>

                  <input
                    className="form-control"
                    maxLength={150}
                    value={form.contactInfo}
                    onChange={(e) => updateField("contactInfo", e.target.value)}
                    placeholder="Email or phone number"
                    required
                  />
                </div>

                <div className="col-12">
                  <label className="form-label fw-semibold">
                    Description
                  </label>

                  <textarea
                    className="form-control"
                    rows={4}
                    maxLength={5000}
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Describe the item, including identifying details..."
                    required
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 mt-4">
                <button
                  type="button"
                  className="btn btn-light rounded-pill px-4"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn btn-primary rounded-pill px-4"
                  disabled={submitting}
                >
                  {submitting ? "Posting..." : "Submit Listing"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body p-3">
          <div className="row g-3">
            <div className="col-lg-5">
              <div className="input-group">
                <span className="input-group-text bg-transparent">
                  <i className="bi bi-search" />
                </span>

                <input
                  className="form-control"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search item, description, or location..."
                />
              </div>
            </div>

            <div className="col-sm-6 col-lg-3">
              <select
                className="form-select"
                value={filterType}
                onChange={(e) =>
                  setFilterType(e.target.value as "All" | LostAndFoundType)
                }
              >
                <option value="All">All Types</option>
                <option value="Lost">Lost Items</option>
                <option value="Found">Found Items</option>
              </select>
            </div>

            <div className="col-sm-6 col-lg-3">
              <select
                className="form-select"
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(
                    e.target.value as "All" | LostAndFoundStatus
                  )
                }
              >
                <option value="Active">Active Listings</option>
                <option value="Resolved">Resolved Listings</option>
                <option value="All">All Statuses</option>
              </select>
            </div>

            <div className="col-lg-1">
              <button
                className="btn btn-outline-primary w-100"
                onClick={loadItems}
                title="Refresh listings"
              >
                <i className="bi bi-arrow-clockwise" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status" />
          <p className="text-muted mt-3">Loading listings...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="card border-0 shadow-sm rounded-4">
          <div className="card-body text-center py-5">
            <i className="bi bi-search display-4 text-muted" />
            <h5 className="fw-bold mt-3">No listings found</h5>
            <p className="text-muted mb-0">
              Try another filter or post a new lost or found item.
            </p>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {items.map((item) => (
            <div className="col-md-6 col-xl-4" key={item.id}>
              <div className="card border-0 shadow-sm rounded-4 h-100">
                <div className="card-body p-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span
                      className={`badge rounded-pill ${
                        item.itemType === "Lost"
                          ? "bg-danger-subtle text-danger"
                          : "bg-success-subtle text-success"
                      }`}
                    >
                      {item.itemType}
                    </span>

                    <span
                      className={`badge rounded-pill ${
                        item.status === "Active"
                          ? "bg-primary-subtle text-primary"
                          : "bg-secondary-subtle text-secondary"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <h5 className="fw-bold mb-2">{item.itemName}</h5>

                  <p className="text-muted small mb-3">
                    {item.description}
                  </p>

                  <div className="small mb-2">
                    <i className="bi bi-geo-alt text-primary me-2" />
                    {item.location}
                  </div>

                  <div className="small mb-2">
                    <i className="bi bi-calendar3 text-primary me-2" />
                    {item.itemDate}
                  </div>

                  <div className="small mb-3">
                    <i className="bi bi-telephone text-primary me-2" />
                    {item.contactInfo}
                  </div>

                  {Boolean(item.isOwner) && (
                    <div className="border-top pt-3 mt-auto d-flex flex-wrap gap-2">
                      {item.status === "Active" ? (
                        <button
                          className="btn btn-sm btn-outline-success rounded-pill"
                          disabled={actionId === item.id}
                          onClick={() =>
                            handleStatusChange(item, "Resolved")
                          }
                        >
                          Mark Resolved
                        </button>
                      ) : (
                        <button
                          className="btn btn-sm btn-outline-primary rounded-pill"
                          disabled={actionId === item.id}
                          onClick={() =>
                            handleStatusChange(item, "Active")
                          }
                        >
                          Reactivate
                        </button>
                      )}

                      <button
                        className="btn btn-sm btn-outline-danger rounded-pill"
                        disabled={actionId === item.id}
                        onClick={() => handleDelete(item)}
                      >
                        <i className="bi bi-trash me-1" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default LostAndFoundPage;
