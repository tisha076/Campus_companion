
import React, { useEffect, useState } from 'react';
import { NoteItem } from '../types';

import {
  getStudyNotes,
  createStudyNote,
  deleteStudyNote,
  getStudyMaterials,
  uploadStudyMaterial,
  downloadStudyMaterial,
  deleteStudyMaterial,
} from '../services/api';

type NoteCategory =
  | 'Lecture Note'
  | 'Exam Prep'
  | 'Project'
  | 'General';

interface StudyMaterial {
  id: string | number;
  title: string;
  courseCode: string;
  fileName: string;
  createdAt: string;
}

export const NotesPage: React.FC = () => {
  // NOTES
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // PDF MATERIALS
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialCourse, setMaterialCourse] = useState('CS 302');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // ERROR
  const [error, setError] = useState('');

  // ADD NOTE MODAL
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCourseCode, setNewCourseCode] = useState('CS 302');
  const [newCategory, setNewCategory] =
    useState<NoteCategory>('Lecture Note');
  const [newContent, setNewContent] = useState('');

  const getToken = () =>
    localStorage.getItem('token') ||
    sessionStorage.getItem('token');

  // ======================================
  // LOAD NOTES
  // ======================================

  const fetchNotes = async () => {
    try {
      setLoading(true);

      const token = getToken();

      if (!token) {
        throw new Error('Please log in to view your study notes.');
      }

      const response = await getStudyNotes(token);

      if (!Array.isArray(response?.notes)) {
        throw new Error('Invalid notes response from server.');
      }

      setNotes(response.notes);
    } catch (err: any) {
      console.error('Fetch notes error:', err);
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to load study notes.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ======================================
  // LOAD PDF MATERIALS
  // ======================================

  const fetchMaterials = async () => {
    try {
      setMaterialsLoading(true);

      const token = getToken();

      if (!token) {
        throw new Error('Please log in to view study materials.');
      }

      const response = await getStudyMaterials(token);

      if (!Array.isArray(response?.materials)) {
        throw new Error('Invalid materials response from server.');
      }

      setMaterials(response.materials);
    } catch (err: any) {
      console.error('Fetch materials error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to load study materials.'
      );
    } finally {
      setMaterialsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
    fetchMaterials();
  }, []);

  // ======================================
  // CREATE NOTE
  // ======================================

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !newTitle.trim() ||
      !newCourseCode.trim() ||
      !newContent.trim()
    ) {
      return;
    }

    try {
      setSaving(true);
      setError('');

      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      await createStudyNote(
        {
          title: newTitle.trim(),
          courseCode: newCourseCode.trim(),
          category: newCategory,
          content: newContent.trim(),
        },
        token
      );

      setNewTitle('');
      setNewCourseCode('CS 302');
      setNewCategory('Lecture Note');
      setNewContent('');
      setShowAddModal(false);

      await fetchNotes();
    } catch (err: any) {
      console.error('Create note error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to save note.'
      );
    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // DELETE NOTE
  // ======================================

  const handleDeleteNote = async (id: string | number) => {
    if (!window.confirm('Are you sure you want to delete this note?')) {
      return;
    }

    try {
      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      await deleteStudyNote(id, token);

      setNotes((previousNotes) =>
        previousNotes.filter(
          (note) => String(note.id) !== String(id)
        )
      );
    } catch (err: any) {
      console.error('Delete note error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to delete note.'
      );
    }
  };

  // ======================================
  // SELECT PDF
  // ======================================

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (
      file.type !== 'application/pdf' ||
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Only PDF files are allowed.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('PDF file must be smaller than 10 MB.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    setError('');
    setSelectedFile(file);
  };

  // ======================================
  // UPLOAD PDF
  // ======================================

  const handleUploadMaterial = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (
      !materialTitle.trim() ||
      !materialCourse.trim() ||
      !selectedFile
    ) {
      setError('Please enter the details and select a PDF.');
      return;
    }

    try {
      setUploading(true);
      setError('');

      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      await uploadStudyMaterial(
        materialTitle.trim(),
        materialCourse.trim(),
        selectedFile,
        token
      );

      setMaterialTitle('');
      setMaterialCourse('CS 302');
      setSelectedFile(null);
      setShowUploadModal(false);

      await fetchMaterials();
    } catch (err: any) {
      console.error('PDF upload error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to upload PDF.'
      );
    } finally {
      setUploading(false);
    }
  };

  // ======================================
  // DOWNLOAD PDF
  // ======================================

  const handleDownload = async (material: StudyMaterial) => {
    try {
      setError('');

      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      await downloadStudyMaterial(
        material.id,
        material.fileName,
        token
      );
    } catch (err: any) {
      console.error('PDF download error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to download PDF.'
      );
    }
  };

  // ======================================
  // DELETE PDF
  // ======================================

  const handleDeleteMaterial = async (
    material: StudyMaterial
  ) => {
    if (!window.confirm(
      `Delete "${material.title}" permanently?`
    )) {
      return;
    }

    try {
      setError('');

      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      await deleteStudyMaterial(material.id, token);

      setMaterials((previous) =>
        previous.filter(
          (item) => String(item.id) !== String(material.id)
        )
      );
    } catch (err: any) {
      console.error('Delete PDF error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to delete PDF.'
      );
    }
  };

  // ======================================
  // SEARCH AND FILTER NOTES
  // ======================================

  const filteredNotes = notes.filter((note) => {
    const matchesCategory =
      categoryFilter === 'All' ||
      note.category === categoryFilter;

    const search = searchTerm.toLowerCase();

    const matchesSearch =
      note.title.toLowerCase().includes(search) ||
      note.content.toLowerCase().includes(search) ||
      note.courseCode.toLowerCase().includes(search);

    return matchesCategory && matchesSearch;
  });

  // ======================================
  // PAGE UI
  // ======================================

  return (
    <div className="container max-w-7xl py-4 py-lg-5">

      {/* HEADER */}
      <div className="glass-card p-4 rounded-4 border mb-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div>
          <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 fw-semibold mb-2 d-inline-block">
            Digital Study Hub
          </span>

          <h1 className="h3 fw-extrabold text-body mb-1">
            Student Study Notes
          </h1>

          <p className="text-secondary small mb-0">
            Organize class notes, lecture summaries, and exam preparation guides.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="btn btn-primary rounded-pill px-4 py-2 bg-gradient-accent border-0 fw-bold shadow-sm"
        >
          <i className="bi bi-pencil-square me-2"></i>
          Create Note
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="alert alert-danger rounded-4" role="alert">
          {error}
          <button
            type="button"
            className="btn-close float-end"
            onClick={() => setError('')}
            aria-label="Close"
          ></button>
        </div>
      )}

      {/* ======================================
          PDF STUDY MATERIALS
      ====================================== */}

      <div className="glass-card p-4 rounded-4 border mb-4">

        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
          <div>
            <h2 className="h5 fw-bold text-body mb-1">
              <i className="bi bi-file-earmark-pdf text-danger me-2"></i>
              PDF Study Materials
            </h2>

            <p className="text-secondary small mb-0">
              Upload, download, and manage your course PDFs.
            </p>
          </div>

          <button
            className="btn btn-primary rounded-pill px-4 fw-semibold"
            onClick={() => setShowUploadModal(true)}
          >
            <i className="bi bi-cloud-upload me-2"></i>
            Upload PDF
          </button>
        </div>

        {materialsLoading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary"></div>
            <p className="text-secondary mt-2 mb-0">
              Loading study materials...
            </p>
          </div>
        ) : materials.length > 0 ? (
          <div className="row g-3">
            {materials.map((material) => (
              <div
                key={material.id}
                className="col-12 col-md-6 col-lg-4"
              >
                <div className="border rounded-4 p-3 h-100">

                  <div className="d-flex align-items-center gap-3 mb-3">
                    <div
                      className="rounded-3 bg-danger-subtle text-danger p-3"
                    >
                      <i className="bi bi-file-earmark-pdf fs-3"></i>
                    </div>

                    <div className="overflow-hidden">
                      <h3 className="h6 fw-bold text-body text-break mb-1">
                        {material.title}
                      </h3>

                      <span className="badge bg-primary-subtle text-primary">
                        {material.courseCode}
                      </span>
                    </div>
                  </div>

                  <p className="small text-secondary text-break mb-3">
                    <i className="bi bi-file-pdf me-1"></i>
                    {material.fileName}
                  </p>

                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-sm btn-primary rounded-pill flex-grow-1"
                      onClick={() => handleDownload(material)}
                    >
                      <i className="bi bi-download me-1"></i>
                      Download
                    </button>

                    <button
                      className="btn btn-sm btn-outline-danger rounded-pill"
                      onClick={() => handleDeleteMaterial(material)}
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </div>

                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4 text-secondary">
            <i className="bi bi-file-earmark-pdf display-4 d-block mb-2"></i>
            <p className="fw-semibold mb-1">
              No PDF materials uploaded yet.
            </p>
            <p className="small mb-0">
              Upload your first course PDF to get started.
            </p>
          </div>
        )}

      </div>

      {/* ======================================
          STUDY NOTES
      ====================================== */}

      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">

        <div>
          <h2 className="h5 fw-bold text-body mb-1">
            My Study Notes
          </h2>
          <p className="text-secondary small mb-0">
            Your saved lecture notes and exam preparation.
          </p>
        </div>

        <input
          type="text"
          className="form-control rounded-pill px-3"
          placeholder="Search notes content..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ maxWidth: '280px' }}
        />
      </div>

      {/* CATEGORY FILTER */}
      <div className="d-flex flex-wrap gap-2 mb-4">
        {(
          ['All', 'Lecture Note', 'Exam Prep', 'Project', 'General'] as const
        ).map((category) => (
          <button
            key={category}
            onClick={() => setCategoryFilter(category)}
            className={`btn btn-sm rounded-pill px-3 fw-semibold ${
              categoryFilter === category
                ? 'btn-primary'
                : 'btn-outline-secondary'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* NOTES GRID */}
      <div className="row g-3">

        {loading ? (
          <div className="col-12 text-center py-5">
            <div className="spinner-border text-primary"></div>
            <p className="text-secondary mt-3">
              Loading your study notes...
            </p>
          </div>
        ) : filteredNotes.length > 0 ? (
          filteredNotes.map((note) => (
            <div key={note.id} className="col-12 col-md-6 col-lg-4">
              <div className="glass-card p-4 rounded-4 border h-100 d-flex flex-column justify-content-between">

                <div>
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span className="badge bg-primary text-white rounded-pill px-2 py-1">
                      {note.courseCode}
                    </span>

                    <span className="badge bg-body-tertiary text-body-secondary border rounded-pill px-2 py-1">
                      {note.category}
                    </span>
                  </div>

                  <h3 className="h6 fw-bold text-body mb-2">
                    {note.title}
                  </h3>

                  <p
                    className="text-secondary small mb-3 text-break"
                    style={{ whiteSpace: 'pre-line' }}
                  >
                    {note.content}
                  </p>
                </div>

                <div className="pt-2 border-top d-flex align-items-center justify-content-between text-body-secondary small">
                  <span>{note.date}</span>

                  <button
                    onClick={() => handleDeleteNote(note.id)}
                    className="btn btn-link text-danger p-0 text-decoration-none small"
                  >
                    Delete
                  </button>
                </div>

              </div>
            </div>
          ))
        ) : (
          <div className="col-12">
            <div className="glass-card p-5 rounded-4 text-center text-body-secondary">
              <i className="bi bi-file-earmark-text display-4 mb-2 d-block"></i>

              <p className="mb-0 fw-semibold">
                {searchTerm || categoryFilter !== 'All'
                  ? 'No notes found matching your search or category.'
                  : 'No study notes yet. Create your first note!'}
              </p>
            </div>
          </div>
        )}

      </div>

      {/* ======================================
          CREATE NOTE MODAL
      ====================================== */}

      {showAddModal && (
        <div
          className="modal show d-block"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content glass-modal border-0 p-4">

              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold text-body">
                  Create New Note
                </h5>

                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAddModal(false)}
                  aria-label="Close"
                ></button>
              </div>

              <form onSubmit={handleAddNote}>
                <div className="modal-body py-3">

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Note Title
                    </label>

                    <input
                      type="text"
                      className="form-control rounded-3"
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
                        value={newCourseCode}
                        onChange={(e) => setNewCourseCode(e.target.value)}
                        required
                      />
                    </div>

                    <div className="col-6">
                      <label className="form-label small fw-semibold">
                        Category
                      </label>

                      <select
                        className="form-select rounded-3"
                        value={newCategory}
                        onChange={(e) =>
                          setNewCategory(e.target.value as NoteCategory)
                        }
                      >
                        <option value="Lecture Note">Lecture Note</option>
                        <option value="Exam Prep">Exam Prep</option>
                        <option value="Project">Project</option>
                        <option value="General">General</option>
                      </select>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Note Content
                    </label>

                    <textarea
                      className="form-control rounded-3"
                      rows={4}
                      value={newContent}
                      onChange={(e) => setNewContent(e.target.value)}
                      required
                    ></textarea>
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
                    className="btn btn-primary rounded-pill px-4 fw-semibold"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Note'}
                  </button>
                </div>

              </form>
            </div>
          </div>
        </div>
      )}

      {/* ======================================
          UPLOAD PDF MODAL
      ====================================== */}

      {showUploadModal && (
        <div
          className="modal show d-block"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content glass-modal border-0 p-4">

              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold text-body">
                  <i className="bi bi-cloud-upload text-primary me-2"></i>
                  Upload Study PDF
                </h5>

                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowUploadModal(false)}
                  aria-label="Close"
                  disabled={uploading}
                ></button>
              </div>

              <form onSubmit={handleUploadMaterial}>
                <div className="modal-body py-3">

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Material Title
                    </label>

                    <input
                      type="text"
                      className="form-control rounded-3"
                      placeholder="e.g. Database Management System"
                      value={materialTitle}
                      onChange={(e) => setMaterialTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Course Code
                    </label>

                    <input
                      type="text"
                      className="form-control rounded-3"
                      placeholder="CS 302"
                      value={materialCourse}
                      onChange={(e) => setMaterialCourse(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Select PDF File
                    </label>

                    <input
                      type="file"
                      className="form-control rounded-3"
                      accept=".pdf,application/pdf"
                      onChange={handleFileChange}
                      required
                    />

                    <small className="text-secondary">
                      PDF only. Maximum file size: 10 MB.
                    </small>
                  </div>

                  {selectedFile && (
                    <div className="alert alert-success py-2 small">
                      <i className="bi bi-file-earmark-pdf me-2"></i>
                      {selectedFile.name}
                    </div>
                  )}

                </div>

                <div className="modal-footer border-0 pt-0">
                  <button
                    type="button"
                    className="btn btn-light rounded-pill px-4"
                    onClick={() => setShowUploadModal(false)}
                    disabled={uploading}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary rounded-pill px-4 fw-semibold"
                    disabled={uploading || !selectedFile}
                  >
                    {uploading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Uploading...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-cloud-upload me-2"></i>
                        Upload PDF
                      </>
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

export default NotesPage;
