
import React, { useCallback, useEffect, useState } from "react";

import {
  deleteStudentFeedback,
  getStudentFeedback,
  submitStudentFeedback,
} from "../services/api";

import type {
  FeedbackCategory,
  StudentFeedback,
} from "../services/api";

const categories: FeedbackCategory[] = [
  "Course",
  "Instructor",
  "Facilities",
  "Administration",
  "Other",
];

export const FeedbackPage: React.FC = () => {
  const [feedback, setFeedback] = useState<StudentFeedback[]>([]);

  const [category, setCategory] =
    useState<FeedbackCategory>("Course");

  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    "";

  // ======================================
  // LOAD STUDENT FEEDBACK
  // ======================================

  const loadFeedback = useCallback(async () => {
    if (!token) {
      setError("Please log in to access Student Feedback.");
      setFeedback([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await getStudentFeedback(token);

      const feedbackList = Array.isArray(response.feedback)
        ? response.feedback
        : [];

      setFeedback(
        feedbackList.map((item: StudentFeedback) => ({
          ...item,
          id: Number(item.id),
          rating: Number(item.rating),
        }))
      );
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load your feedback."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  // ======================================
  // SUBMIT FEEDBACK
  // ======================================

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!token) {
      setError("Please log in first.");
      return;
    }

    if (!message.trim()) {
      setError("Please write your feedback.");
      return;
    }

    if (message.trim().length > 2000) {
      setError("Feedback cannot exceed 2000 characters.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await submitStudentFeedback(
        {
          category,
          rating,
          message: message.trim(),
        },
        token
      );

      setSuccess(
        response.message ||
          "Feedback submitted successfully!"
      );

      setMessage("");
      setCategory("Course");
      setRating(5);

      await loadFeedback();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Failed to submit feedback."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ======================================
  // DELETE FEEDBACK
  // ======================================

  const handleDelete = async (id: number) => {
    if (!token) {
      setError("Please log in first.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this feedback?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");
      setDeletingId(id);

      const response = await deleteStudentFeedback(id, token);

      setFeedback((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSuccess(
        response.message ||
          "Feedback deleted successfully."
      );
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Failed to delete feedback."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ======================================
  // AVERAGE RATING
  // ======================================

  const averageRating =
    feedback.length > 0
      ? (
          feedback.reduce(
            (total, item) => total + item.rating,
            0
          ) / feedback.length
        ).toFixed(1)
      : "0.0";

  // ======================================
  // UI
  // ======================================

  return (
    <div className="container-fluid py-4">

      {/* PAGE HEADER */}

      <div className="mb-4">
        <h2 className="fw-bold mb-1">
          <i className="bi bi-chat-square-text me-2 text-primary"></i>
          Student Feedback
        </h2>

        <p className="text-muted mb-0">
          Share your thoughts and help us improve Campus Companion.
        </p>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="alert alert-danger alert-dismissible">
          {error}

          <button
            type="button"
            className="btn-close"
            onClick={() => setError("")}
            aria-label="Close"
          />
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <div className="alert alert-success alert-dismissible">
          {success}

          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccess("")}
            aria-label="Close"
          />
        </div>
      )}

      {/* STATISTICS */}

      <div className="row g-4 mb-4">

        <div className="col-md-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-4">

              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <p className="text-muted mb-1">
                    Total Feedback
                  </p>

                  <h3 className="fw-bold mb-0">
                    {feedback.length}
                  </h3>
                </div>

                <div className="rounded-circle bg-primary-subtle p-3">
                  <i className="bi bi-chat-left-text fs-4 text-primary"></i>
                </div>
              </div>

            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-4">

              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <p className="text-muted mb-1">
                    Your Average Rating
                  </p>

                  <h3 className="fw-bold mb-0">
                    {averageRating}
                    <span className="text-warning ms-2">★</span>
                  </h3>
                </div>

                <div className="rounded-circle bg-warning-subtle p-3">
                  <i className="bi bi-star-fill fs-4 text-warning"></i>
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>

      {/* MAIN CONTENT */}

      <div className="row g-4">

        {/* SUBMIT FEEDBACK */}

        <div className="col-lg-5">
          <div className="card border-0 shadow-sm">

            <div className="card-body p-4">

              <h5 className="fw-bold mb-3">
                Submit New Feedback
              </h5>

              <form onSubmit={handleSubmit}>

                {/* CATEGORY */}

                <div className="mb-3">

                  <label className="form-label fw-semibold">
                    Feedback Category
                  </label>

                  <select
                    className="form-select"
                    value={category}
                    onChange={(e) =>
                      setCategory(
                        e.target.value as FeedbackCategory
                      )
                    }
                    disabled={submitting}
                  >
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>

                </div>

                {/* RATING */}

                <div className="mb-3">

                  <label className="form-label fw-semibold d-block">
                    Your Rating
                  </label>

                  <div className="d-flex align-items-center gap-2">

                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className="btn p-0 border-0"
                        onClick={() => setRating(star)}
                        disabled={submitting}
                        aria-label={`Rate ${star} out of 5`}
                      >
                        <i
                          className={`bi ${
                            star <= rating
                              ? "bi-star-fill text-warning"
                              : "bi-star text-secondary"
                          }`}
                          style={{ fontSize: "2rem" }}
                        ></i>
                      </button>
                    ))}

                    <span className="ms-2 text-muted">
                      {rating}/5
                    </span>

                  </div>

                </div>

                {/* MESSAGE */}

                <div className="mb-3">

                  <label className="form-label fw-semibold">
                    Your Message
                  </label>

                  <textarea
                    className="form-control"
                    rows={5}
                    maxLength={2000}
                    placeholder="Write your feedback here..."
                    value={message}
                    onChange={(e) =>
                      setMessage(e.target.value)
                    }
                    disabled={submitting}
                    required
                  />

                  <div className="text-end text-muted small mt-1">
                    {message.length}/2000
                  </div>

                </div>

                {/* SUBMIT BUTTON */}

                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={submitting || !token}
                >
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-send me-2"></i>
                      Submit Feedback
                    </>
                  )}
                </button>

              </form>

            </div>
          </div>
        </div>

        {/* FEEDBACK HISTORY */}

        <div className="col-lg-7">

          <div className="card border-0 shadow-sm">

            <div className="card-body p-4">

              <div className="d-flex justify-content-between align-items-center mb-3">

                <h5 className="fw-bold mb-0">
                  My Feedback History
                </h5>

                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={loadFeedback}
                  disabled={loading}
                >
                  <i className="bi bi-arrow-clockwise me-1"></i>
                  Refresh
                </button>

              </div>

              {/* LOADING */}

              {loading ? (

                <div className="text-center py-5">

                  <div className="spinner-border text-primary"></div>

                  <p className="text-muted mt-2 mb-0">
                    Loading feedback...
                  </p>

                </div>

              ) : feedback.length === 0 ? (

                /* EMPTY STATE */

                <div className="text-center py-5">

                  <i className="bi bi-chat-square-dots display-4 text-muted"></i>

                  <h6 className="mt-3 fw-semibold">
                    No feedback submitted yet
                  </h6>

                  <p className="text-muted mb-0">
                    Your submitted feedback will appear here.
                  </p>

                </div>

              ) : (

                /* FEEDBACK LIST */

                <div className="d-flex flex-column gap-3">

                  {feedback.map((item) => (

                    <div
                      key={item.id}
                      className="border rounded-3 p-3"
                    >

                      <div className="d-flex justify-content-between align-items-start gap-2">

                        <div>

                          <span className="badge bg-primary-subtle text-primary mb-2">
                            {item.category}
                          </span>

                          <div className="text-warning mb-2">

                            {[1, 2, 3, 4, 5].map((star) => (
                              <i
                                key={star}
                                className={`bi ${
                                  star <= item.rating
                                    ? "bi-star-fill"
                                    : "bi-star"
                                } me-1`}
                              ></i>
                            ))}

                          </div>

                        </div>

                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId !== null}
                          title="Delete feedback"
                        >
                          {deletingId === item.id ? (
                            <span className="spinner-border spinner-border-sm"></span>
                          ) : (
                            <i className="bi bi-trash"></i>
                          )}
                        </button>

                      </div>

                      <p className="mb-2 text-break">
                        {item.message}
                      </p>

                      <small className="text-muted">
                        <i className="bi bi-clock me-1"></i>
                        {item.createdAt}
                      </small>

                    </div>

                  ))}

                </div>

              )}

            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

export default FeedbackPage;
