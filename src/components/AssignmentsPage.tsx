
import React, { useEffect, useMemo, useState } from "react";
import {
  PersonalAssignment,
  getPersonalAssignments,
  createPersonalAssignment,
  updatePersonalAssignmentStatus,
  deletePersonalAssignment,
} from "../services/api";

type AssignmentStatus =
  | "Pending"
  | "In Progress"
  | "Completed";

type Priority = "High" | "Medium" | "Low";

type FilterStatus = "All" | AssignmentStatus;

export const AssignmentsPage: React.FC = () => {
  const [assignments, setAssignments] = useState<PersonalAssignment[]>([]);
  const [filter, setFilter] = useState<FilterStatus>("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newCourseCode, setNewCourseCode] = useState("CS 302");
  const [newDueDate, setNewDueDate] = useState("");
  const [newDueTime, setNewDueTime] = useState("11:59 PM");
  const [newPriority, setNewPriority] = useState<Priority>("Medium");

  // GET AUTHENTICATION TOKEN
  const getToken = () => {
    return (
      localStorage.getItem("token") ||
      sessionStorage.getItem("token")
    );
  };

  // FETCH ASSIGNMENTS FROM MYSQL
  const fetchAssignments = async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error("Please log in to view your assignments.");
      }

      const response = await getPersonalAssignments(token);

      setAssignments(response.assignments || []);
    } catch (err: any) {
      console.error("Fetch assignments error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load assignments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  // FILTER ASSIGNMENTS
  const filteredAssignments = useMemo(() => {
    if (filter === "All") {
      return assignments;
    }

    return assignments.filter(
      (assignment) => assignment.status === filter
    );
  }, [assignments, filter]);

  // QUICK STATISTICS
  const pendingCount = assignments.filter(
    (a) => a.status === "Pending"
  ).length;

  const progressCount = assignments.filter(
    (a) => a.status === "In Progress"
  ).length;

  const completedCount = assignments.filter(
    (a) => a.status === "Completed"
  ).length;

  // ADD ASSIGNMENT
  const handleAddAssignment = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!newTitle.trim() || !newCourseCode.trim() || !newDueDate) {
      setError("Please complete all required fields.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const token = getToken();

      if (!token) {
        throw new Error("Please log in first.");
      }

      await createPersonalAssignment(
        {
          title: newTitle.trim(),
          courseCode: newCourseCode.trim(),
          dueDate: newDueDate,
          dueTime: newDueTime.trim() || "11:59 PM",
          priority: newPriority,
        },
        token
      );

      setNewTitle("");
      setNewCourseCode("CS 302");
      setNewDueDate("");
      setNewDueTime("11:59 PM");
      setNewPriority("Medium");

      setShowAddModal(false);
      setSuccess("Assignment added successfully!");

      await fetchAssignments();
    } catch (err: any) {
      console.error("Create assignment error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to add assignment."
      );
    } finally {
      setSaving(false);
    }
  };

  // UPDATE ASSIGNMENT STATUS
  const handleStatusChange = async (
    id: string,
    status: AssignmentStatus
  ) => {
    try {
      setError("");
      setSuccess("");

      const token = getToken();

      if (!token) {
        throw new Error("Please log in first.");
      }

      await updatePersonalAssignmentStatus(id, status, token);

      setAssignments((previous) =>
        previous.map((assignment) =>
          assignment.id === id
            ? { ...assignment, status }
            : assignment
        )
      );

      setSuccess("Assignment status updated!");
    } catch (err: any) {
      console.error("Update status error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to update assignment status."
      );

      await fetchAssignments();
    }
  };

  // DELETE ASSIGNMENT
  const handleDeleteAssignment = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this assignment?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const token = getToken();

      if (!token) {
        throw new Error("Please log in first.");
      }

      await deletePersonalAssignment(id, token);

      setAssignments((previous) =>
        previous.filter((assignment) => assignment.id !== id)
      );

      setSuccess("Assignment deleted successfully!");
    } catch (err: any) {
      console.error("Delete assignment error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to delete assignment."
      );
    }
  };

  // PRIORITY STYLE
  const getPriorityClass = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-danger-subtle text-danger border border-danger-subtle";
      case "Medium":
        return "bg-warning-subtle text-warning border border-warning-subtle";
      default:
        return "bg-info-subtle text-info border border-info-subtle";
    }
  };

  // STATUS STYLE
  const getStatusClass = (status: AssignmentStatus) => {
    switch (status) {
      case "Completed":
        return "bg-success-subtle text-success border border-success-subtle";
      case "In Progress":
        return "bg-primary-subtle text-primary border border-primary-subtle";
      default:
        return "bg-warning-subtle text-warning border border-warning-subtle";
    }
  };

  return (
    <div className="container max-w-7xl py-4 py-lg-5">

      {/* HEADER */}
      <div className="glass-card p-4 rounded-4 border mb-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div>
          <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 fw-semibold mb-2 d-inline-block">
            Student Task Management
          </span>

          <h1 className="h3 fw-extrabold text-body mb-1">
            Assignment Tracker
          </h1>

          <p className="text-secondary small mb-0">
            Manage your personal assignments, deadlines, and submissions.
          </p>
        </div>

        <div className="d-flex gap-2 flex-wrap">
          <button
            onClick={fetchAssignments}
            disabled={loading}
            className="btn btn-outline-secondary rounded-pill px-3"
            title="Refresh assignments"
          >
            <i className="bi bi-arrow-clockwise me-1"></i>
            Refresh
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="btn btn-primary rounded-pill px-4 py-2 bg-gradient-accent border-0 fw-bold shadow-sm d-inline-flex align-items-center gap-2"
          >
            <i className="bi bi-plus-lg fs-5"></i>
            <span>Add New Assignment</span>
          </button>
        </div>
      </div>

      {/* MESSAGES */}
      {error && (
        <div className="alert alert-danger rounded-3 d-flex justify-content-between align-items-center">
          <span>{error}</span>
          <button
            className="btn-close"
            onClick={() => setError("")}
          ></button>
        </div>
      )}

      {success && (
        <div className="alert alert-success rounded-3 d-flex justify-content-between align-items-center">
          <span>{success}</span>
          <button
            className="btn-close"
            onClick={() => setSuccess("")}
          ></button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="glass-card border rounded-4 p-3 h-100">
            <div className="text-secondary small mb-1">Total Tasks</div>
            <h3 className="fw-bold mb-0">{assignments.length}</h3>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div className="glass-card border rounded-4 p-3 h-100">
            <div className="text-secondary small mb-1">Pending</div>
            <h3 className="fw-bold text-warning mb-0">
              {pendingCount}
            </h3>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div className="glass-card border rounded-4 p-3 h-100">
            <div className="text-secondary small mb-1">In Progress</div>
            <h3 className="fw-bold text-primary mb-0">
              {progressCount}
            </h3>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div className="glass-card border rounded-4 p-3 h-100">
            <div className="text-secondary small mb-1">Completed</div>
            <h3 className="fw-bold text-success mb-0">
              {completedCount}
            </h3>
          </div>
        </div>
      </div>

      {/* FILTERS */}
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4">
        <div className="btn-group btn-group-sm rounded-pill p-1 bg-body-tertiary border border-subtle flex-wrap">
          {(
            ["All", "Pending", "In Progress", "Completed"] as const
          ).map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`btn rounded-pill px-3 py-1 fw-semibold ${
                filter === status
                  ? "btn-primary bg-gradient-accent text-white shadow-sm"
                  : "btn-light text-secondary border-0"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="text-muted small">
          Showing{" "}
          <strong className="text-body">
            {filteredAssignments.length}
          </strong>{" "}
          tasks
        </div>
      </div>

      {/* ASSIGNMENT LIST */}
      <div className="d-flex flex-column gap-3">

        {loading ? (
          <div className="glass-card p-5 rounded-4 text-center">
            <div
              className="spinner-border text-primary mb-3"
              role="status"
            ></div>
            <p className="text-secondary mb-0">
              Loading your assignments...
            </p>
          </div>
        ) : filteredAssignments.length > 0 ? (
          filteredAssignments.map((assignment) => (
            <div
              key={assignment.id}
              className={`glass-card p-3 rounded-4 border d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 ${
                assignment.status === "Completed" ? "opacity-75" : ""
              }`}
            >
              <div className="d-flex align-items-start gap-3">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
                    <span className="badge bg-secondary-subtle text-body border rounded-pill px-2 py-1 font-monospace xsmall fw-bold">
                      {assignment.courseCode}
                    </span>

                    <span
                      className={`badge rounded-pill px-2 py-1 xsmall fw-semibold ${getPriorityClass(
                        assignment.priority
                      )}`}
                    >
                      {assignment.priority} Priority
                    </span>
                  </div>

                  <h3
                    className={`h6 fw-bold text-body mb-2 ${
                      assignment.status === "Completed"
                        ? "text-decoration-line-through text-muted"
                        : ""
                    }`}
                  >
                    {assignment.title}
                  </h3>

                  <div className="text-secondary small d-flex align-items-center gap-2">
                    <i className="bi bi-calendar-event text-primary"></i>
                    <span>
                      Due: {assignment.dueDate} at {assignment.dueTime}
                    </span>
                  </div>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2 justify-content-between justify-content-md-end border-top border-top-md-0 pt-3 pt-md-0 border-subtle flex-wrap">

                <select
                  className={`form-select form-select-sm rounded-pill fw-semibold ${getStatusClass(
                    assignment.status
                  )}`}
                  style={{ width: "150px" }}
                  value={assignment.status}
                  onChange={(e) =>
                    handleStatusChange(
                      assignment.id,
                      e.target.value as AssignmentStatus
                    )
                  }
                  aria-label={`Change status for ${assignment.title}`}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>

                <button
                  onClick={() =>
                    handleDeleteAssignment(assignment.id)
                  }
                  className="btn btn-outline-danger btn-sm rounded-circle p-2 border-0"
                  title="Delete Assignment"
                  aria-label="Delete assignment"
                >
                  <i className="bi bi-trash"></i>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="glass-card p-5 rounded-4 text-center text-muted">
            <i className="bi bi-journal-check display-4 text-secondary mb-3 d-block"></i>

            <h5 className="fw-bold text-body">
              No assignments found
            </h5>

            <p className="mb-3">
              {filter === "All"
                ? "You haven't added any personal assignments yet."
                : `You don't have any ${filter.toLowerCase()} assignments.`}
            </p>

            {filter === "All" && (
              <button
                onClick={() => setShowAddModal(true)}
                className="btn btn-primary rounded-pill px-4"
              >
                <i className="bi bi-plus-lg me-2"></i>
                Add Your First Assignment
              </button>
            )}
          </div>
        )}
      </div>

      {/* ADD ASSIGNMENT MODAL */}
      {showAddModal && (
        <div
          className="modal show d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content glass-modal border-0 p-4">

              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold text-body">
                  Add New Assignment
                </h5>

                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAddModal(false)}
                  disabled={saving}
                ></button>
              </div>

              <form onSubmit={handleAddAssignment}>
                <div className="modal-body py-3">

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Assignment Title
                    </label>

                    <input
                      type="text"
                      className="form-control rounded-3"
                      placeholder="e.g. Algorithm Lab Report"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">
                        Course Code
                      </label>

                      <input
                        type="text"
                        className="form-control rounded-3"
                        placeholder="e.g. CSE 302"
                        value={newCourseCode}
                        onChange={(e) =>
                          setNewCourseCode(e.target.value)
                        }
                        required
                      />
                    </div>

                    <div className="col-6">
                      <label className="form-label small fw-semibold">
                        Priority
                      </label>

                      <select
                        className="form-select rounded-3"
                        value={newPriority}
                        onChange={(e) =>
                          setNewPriority(e.target.value as Priority)
                        }
                      >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">
                        Due Date
                      </label>

                      <input
                        type="date"
                        className="form-control rounded-3"
                        value={newDueDate}
                        onChange={(e) =>
                          setNewDueDate(e.target.value)
                        }
                        min={new Date().toISOString().split("T")[0]}
                        required
                      />
                    </div>

                    <div className="col-6">
                      <label className="form-label small fw-semibold">
                        Due Time
                      </label>

                      <input
                        type="text"
                        className="form-control rounded-3"
                        placeholder="11:59 PM"
                        value={newDueTime}
                        onChange={(e) =>
                          setNewDueTime(e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-0 pt-0">
                  <button
                    type="button"
                    className="btn btn-light rounded-pill px-4"
                    onClick={() => setShowAddModal(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary rounded-pill bg-gradient-accent border-0 px-4 fw-semibold"
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Saving...
                      </>
                    ) : (
                      "Save Assignment"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
