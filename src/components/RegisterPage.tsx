
import React, { useState } from "react";
import type { UserProfile } from "../types";
import { registerUser, loginUser } from "../services/api";

interface RegisterPageProps {
  onRegisterSuccess: (user: UserProfile) => void;
  onNavigate: (view: "login" | "landing") => void;
}

type RegistrationRole = "Student" | "Teacher";

const departments = [
  "Computer Science & Software Engineering",
  "Electrical & Electronic Engineering",
  "Business Administration",
  "English",
  "Economics",
  "Law",
];

const normalizeRole = (
  role: string | undefined
): UserProfile["role"] => {
  switch (role?.toLowerCase()) {
    case "teacher":
      return "Teacher";
    case "admin":
      return "Admin";
    default:
      return "Student";
  }
};

const RegisterPage: React.FC<RegisterPageProps> = ({
  onRegisterSuccess,
  onNavigate,
}) => {
  const [role, setRole] = useState<RegistrationRole>("Student");

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    department: "Computer Science & Software Engineering",
    studentId: "",
    invitationCode: "",
    password: "",
    confirmPassword: "",
    termsAccepted: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]:
        type === "checkbox"
          ? (e.target as HTMLInputElement).checked
          : value,
    }));
  };

  const handleRoleChange = (newRole: RegistrationRole) => {
    setRole(newRole);
    setError("");

    setFormData((previous) => ({
      ...previous,
      studentId: "",
      invitationCode: "",
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.fullName.trim() || !formData.email.trim()) {
      setError("Please enter your full name and email address.");
      return;
    }

    if (role === "Student" && !formData.studentId.trim()) {
      setError("Please enter your Student ID.");
      return;
    }

    if (!formData.department) {
      setError("Please select your department.");
      return;
    }

    if (role === "Teacher" && !formData.invitationCode.trim()) {
      setError("Teacher invitation code is required.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(formData.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!formData.termsAccepted) {
      setError("Please accept the Terms and Conditions.");
      return;
    }

    try {
      setIsLoading(true);

      await registerUser({
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role,
        student_id:
          role === "Student"
            ? formData.studentId.trim()
            : undefined,
        department: formData.department,
        invitation_code:
          role === "Teacher"
            ? formData.invitationCode.trim()
            : undefined,
      });

      const loginResponse = await loginUser(
        formData.email.trim(),
        formData.password
      );

      const { token, user } = loginResponse;

      if (!token || !user) {
        throw new Error(
          "Account created, but automatic login failed. Please log in manually."
        );
      }

      localStorage.removeItem("token");
      sessionStorage.removeItem("token");
      localStorage.setItem("token", token);

      // FIX: Include full_name required by UserProfile.
      const loggedInUser: UserProfile = {
        full_name: user.full_name || formData.fullName.trim(),
        name: user.full_name || formData.fullName.trim(),
        email: user.email || formData.email.trim(),
        studentId: String(user.student_id || ""),
        major: user.department || formData.department,
        role: normalizeRole(user.role),
        year: role === "Student" ? "New Student" : "",
        gpa: 0,
        avatarUrl: "",
        creditsEarned: 0,
      };

      setSuccess("Your account has been created successfully!");

      onRegisterSuccess(loggedInUser);
    } catch (err: any) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Registration failed. Please try again.";

      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container-fluid min-vh-100 d-flex align-items-center justify-content-center py-5">
      <div className="w-100" style={{ maxWidth: "520px" }}>
        <div className="glass-card p-4 p-sm-5 rounded-4 shadow-lg border">

          <div className="text-center mb-4">
            <div className="mb-3">
              <i
                className="bi bi-mortarboard-fill text-primary"
                style={{ fontSize: "2.5rem" }}
              />
            </div>

            <h1 className="fw-bold mb-2">
              Create Your Account
            </h1>

            <p className="text-secondary mb-0">
              Join Campus Companion and manage your academic life.
            </p>
          </div>

          {error && (
            <div className="alert alert-danger rounded-3" role="alert">
              <i className="bi bi-exclamation-circle-fill me-2" />
              {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success rounded-3" role="alert">
              <i className="bi bi-check-circle-fill me-2" />
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* REGISTRATION ROLE */}
            <div className="mb-4">
              <label className="form-label fw-semibold">
                Register As
              </label>

              <div className="row g-2">
                <div className="col-6">
                  <button
                    type="button"
                    onClick={() => handleRoleChange("Student")}
                    className={`btn w-100 rounded-pill py-2 ${
                      role === "Student"
                        ? "btn-primary"
                        : "btn-outline-secondary"
                    }`}
                  >
                    <i className="bi bi-mortarboard me-2" />
                    Student
                  </button>
                </div>

                <div className="col-6">
                  <button
                    type="button"
                    onClick={() => handleRoleChange("Teacher")}
                    className={`btn w-100 rounded-pill py-2 ${
                      role === "Teacher"
                        ? "btn-primary"
                        : "btn-outline-secondary"
                    }`}
                  >
                    <i className="bi bi-person-workspace me-2" />
                    Teacher
                  </button>
                </div>
              </div>
            </div>

            {/* FULL NAME */}
            <div className="form-floating mb-3">
              <input
                type="text"
                className="form-control"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Full Name"
                autoComplete="name"
                required
              />
              <label htmlFor="fullName">Full Name</label>
            </div>

            {/* EMAIL */}
            <div className="form-floating mb-3">
              <input
                type="email"
                className="form-control"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Email Address"
                autoComplete="email"
                required
              />
              <label htmlFor="email">Email Address</label>
            </div>

            {/* STUDENT ID */}
            {role === "Student" && (
              <div className="form-floating mb-3">
                <input
                  type="text"
                  className="form-control"
                  id="studentId"
                  name="studentId"
                  value={formData.studentId}
                  onChange={handleChange}
                  placeholder="Student ID"
                  required
                />
                <label htmlFor="studentId">Student ID</label>
              </div>
            )}

            {/* DEPARTMENT */}
            <div className="form-floating mb-3">
              <select
                className="form-select"
                id="department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                required
              >
                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>

              <label htmlFor="department">Department</label>
            </div>

            {/* TEACHER INVITATION CODE */}
            {role === "Teacher" && (
              <div className="form-floating mb-3">
                <input
                  type="password"
                  className="form-control"
                  id="invitationCode"
                  name="invitationCode"
                  value={formData.invitationCode}
                  onChange={handleChange}
                  placeholder="Teacher Invitation Code"
                  required
                />

                <label htmlFor="invitationCode">
                  Teacher Invitation Code
                </label>
              </div>
            )}

            {/* PASSWORD */}
            <div className="form-floating mb-3">
              <input
                type={showPassword ? "text" : "password"}
                className="form-control"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Password"
                autoComplete="new-password"
                minLength={8}
                required
              />

              <label htmlFor="password">
                Password (minimum 8 characters)
              </label>

              <button
                type="button"
                className="btn btn-link position-absolute top-50 end-0 translate-middle-y text-secondary text-decoration-none"
                style={{ zIndex: 5 }}
                onClick={() =>
                  setShowPassword((previous) => !previous)
                }
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                <i
                  className={`bi ${
                    showPassword ? "bi-eye-slash" : "bi-eye"
                  }`}
                />
              </button>
            </div>

            {/* CONFIRM PASSWORD */}
            <div className="form-floating mb-3">
              <input
                type={showConfirmPassword ? "text" : "password"}
                className="form-control"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm Password"
                autoComplete="new-password"
                required
              />

              <label htmlFor="confirmPassword">
                Confirm Password
              </label>

              <button
                type="button"
                className="btn btn-link position-absolute top-50 end-0 translate-middle-y text-secondary text-decoration-none"
                style={{ zIndex: 5 }}
                onClick={() =>
                  setShowConfirmPassword((previous) => !previous)
                }
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
              >
                <i
                  className={`bi ${
                    showConfirmPassword
                      ? "bi-eye-slash"
                      : "bi-eye"
                  }`}
                />
              </button>
            </div>

            {/* TERMS */}
            <div className="form-check mb-4">
              <input
                className="form-check-input"
                type="checkbox"
                id="termsAccepted"
                name="termsAccepted"
                checked={formData.termsAccepted}
                onChange={handleChange}
                required
              />

              <label
                className="form-check-label text-secondary"
                htmlFor="termsAccepted"
              >
                I agree to the Terms and Conditions and Privacy Policy.
              </label>
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary bg-gradient-accent w-100 rounded-pill py-3 fw-semibold"
            >
              {isLoading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />
                  Creating Account...
                </>
              ) : (
                <>
                  Create {role} Account
                  <i className="bi bi-arrow-right ms-2" />
                </>
              )}
            </button>
          </form>

          {/* LOGIN LINK */}
          <div className="text-center mt-4">
            <span className="text-secondary">
              Already have an account?{" "}
            </span>

            <button
              type="button"
              onClick={() => onNavigate("login")}
              className="btn btn-link text-primary fw-semibold text-decoration-none p-0"
            >
              Login
            </button>
          </div>
        </div>

        <p className="text-center text-secondary small mt-4">
          © {new Date().getFullYear()} Campus Companion
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
