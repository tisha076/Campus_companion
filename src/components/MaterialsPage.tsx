
import React, { useEffect, useState } from 'react';
import {
  getStudyMaterials,
  uploadStudyMaterial,
  downloadStudyMaterial,
  deleteStudyMaterial,
} from '../services/api';

interface StudyMaterial {
  id: string | number;
  title: string;
  courseCode: string;
  fileName: string;
  createdAt: string;
  uploadedBy?: string | number;
}

export const MaterialsPage: React.FC = () => {
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialCourse, setMaterialCourse] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const getToken = (): string | null => {
    return (
      localStorage.getItem('token') ||
      sessionStorage.getItem('token')
    );
  };

  // ======================================
  // FETCH STUDY MATERIALS
  // ======================================

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      setError('');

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
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to load study materials.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, []);

  // ======================================
  // SELECT PDF FILE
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
  // UPLOAD STUDY MATERIAL
  // ======================================

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !materialTitle.trim() ||
      !materialCourse.trim() ||
      !selectedFile
    ) {
      setError('Please complete all fields and select a PDF.');
      return;
    }

    try {
      setUploading(true);
      setError('');

      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      const formData = new FormData();

      formData.append('title', materialTitle.trim());
      formData.append('courseCode', materialCourse.trim());
      formData.append('pdf', selectedFile);

      await uploadStudyMaterial(formData, token);

      setMaterialTitle('');
      setMaterialCourse('');
      setSelectedFile(null);
      setShowUploadModal(false);

      await fetchMaterials();
    } catch (err: any) {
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
  // DOWNLOAD STUDY MATERIAL
  // ======================================

  const handleDownload = async (material: StudyMaterial) => {
    try {
      setError('');

      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      const blob = await downloadStudyMaterial(
        material.id,
        token
      );

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download =
        material.fileName || `${material.title}.pdf`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to download PDF.'
      );
    }
  };

  // ======================================
  // DELETE STUDY MATERIAL
  // ======================================

  const handleDelete = async (material: StudyMaterial) => {
    const confirmed = window.confirm(
      `Delete "${material.title}" permanently?`
    );

    if (!confirmed) return;

    try {
      setError('');

      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      await deleteStudyMaterial(material.id, token);

      setMaterials(previous =>
        previous.filter(
          item => String(item.id) !== String(material.id)
        )
      );
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to delete material.'
      );
    }
  };

  // ======================================
  // SEARCH MATERIALS
  // ======================================

  const filteredMaterials = materials.filter(material => {
    const query = search.toLowerCase();

    return (
      material.title?.toLowerCase().includes(query) ||
      material.courseCode?.toLowerCase().includes(query) ||
      material.fileName?.toLowerCase().includes(query)
    );
  });

  // ======================================
  // RESET UPLOAD FORM
  // ======================================

  const closeUploadModal = () => {
    if (uploading) return;

    setShowUploadModal(false);
    setMaterialTitle('');
    setMaterialCourse('');
    setSelectedFile(null);
  };

  // ======================================
  // PAGE UI
  // ======================================

  return (
    <div className="container max-w-7xl py-4 py-lg-5">

      {/* HEADER */}

      <div className="glass-card p-4 rounded-4 border mb-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">

        <div>
          <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">
            Digital Library
          </span>

          <h1 className="h3 fw-bold text-body mb-1">
            Study Materials
          </h1>

          <p className="text-secondary small mb-0">
            Browse, share, and download course PDF materials.
          </p>
        </div>

        <button
          className="btn btn-primary rounded-pill px-4 py-2 fw-semibold"
          onClick={() => {
            setError('');
            setShowUploadModal(true);
          }}
        >
          <i className="bi bi-cloud-upload me-2"></i>
          Upload PDF
        </button>

      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="alert alert-danger rounded-4">
          {error}

          <button
            type="button"
            className="btn-close float-end"
            onClick={() => setError('')}
            aria-label="Close"
          />
        </div>
      )}

      {/* MATERIALS SECTION */}

      <div className="glass-card border rounded-4 p-4">

        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">

          <div>
            <h2 className="h5 fw-bold text-body mb-1">
              <i className="bi bi-file-earmark-pdf text-danger me-2"></i>
              Available PDFs
            </h2>

            <p className="text-secondary small mb-0">
              {materials.length} material(s) available
            </p>
          </div>

          <input
            type="search"
            className="form-control rounded-pill"
            placeholder="Search materials..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ maxWidth: '300px' }}
          />

        </div>

        {/* LOADING */}

        {loading ? (
          <div className="text-center py-5">

            <div className="spinner-border text-primary"></div>

            <p className="text-secondary mt-3">
              Loading study materials...
            </p>

          </div>

        ) : filteredMaterials.length > 0 ? (

          /* MATERIAL CARDS */

          <div className="row g-3">

            {filteredMaterials.map(material => (

              <div
                key={material.id}
                className="col-12 col-md-6 col-lg-4"
              >

                <div className="border rounded-4 p-3 h-100">

                  <div className="d-flex align-items-center gap-3 mb-3">

                    <div className="rounded-3 bg-danger-subtle text-danger p-3">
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

                  <p className="small text-secondary text-break">
                    <i className="bi bi-file-pdf me-1"></i>
                    {material.fileName}
                  </p>

                  <div className="d-flex gap-2 mt-3">

                    <button
                      type="button"
                      className="btn btn-sm btn-primary rounded-pill flex-grow-1"
                      onClick={() => handleDownload(material)}
                    >
                      <i className="bi bi-download me-1"></i>
                      Download
                    </button>

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger rounded-pill"
                      onClick={() => handleDelete(material)}
                      title="Delete material (uploader or Admin)"
                    >
                      <i className="bi bi-trash"></i>
                    </button>

                  </div>

                </div>

              </div>

            ))}

          </div>

        ) : (

          /* EMPTY STATE */

          <div className="text-center py-5 text-secondary">

            <i className="bi bi-file-earmark-pdf display-4 d-block mb-3"></i>

            <h3 className="h6 fw-bold">
              {search
                ? 'No matching materials found.'
                : 'No materials uploaded yet.'}
            </h3>

            <p className="small mb-0">
              Upload a course PDF to get started.
            </p>

          </div>

        )}

      </div>

      {/* UPLOAD MODAL */}

      {showUploadModal && (

        <div
          className="modal show d-block"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
        >

          <div className="modal-dialog modal-dialog-centered">

            <div className="modal-content glass-modal border-0 p-4">

              <div className="modal-header border-0">

                <h5 className="modal-title fw-bold text-body">
                  Upload Study PDF
                </h5>

                <button
                  type="button"
                  className="btn-close"
                  onClick={closeUploadModal}
                  disabled={uploading}
                />

              </div>

              <form onSubmit={handleUpload}>

                <div className="modal-body">

                  {/* TITLE */}

                  <div className="mb-3">

                    <label className="form-label fw-semibold">
                      Material Title
                    </label>

                    <input
                      type="text"
                      className="form-control rounded-3"
                      value={materialTitle}
                      onChange={e => setMaterialTitle(e.target.value)}
                      placeholder="e.g. Database Management System"
                      maxLength={200}
                      required
                    />

                  </div>

                  {/* COURSE CODE */}

                  <div className="mb-3">

                    <label className="form-label fw-semibold">
                      Course Code
                    </label>

                    <input
                      type="text"
                      className="form-control rounded-3"
                      value={materialCourse}
                      onChange={e => setMaterialCourse(e.target.value)}
                      placeholder="e.g. CS 302"
                      required
                    />

                  </div>

                  {/* PDF FILE */}

                  <div className="mb-3">

                    <label className="form-label fw-semibold">
                      PDF File
                    </label>

                    <input
                      type="file"
                      className="form-control rounded-3"
                      accept=".pdf,application/pdf"
                      onChange={handleFileChange}
                      required
                    />

                    <small className="text-secondary">
                      PDF only, maximum 10 MB.
                    </small>

                  </div>

                  {/* SELECTED FILE */}

                  {selectedFile && (

                    <div className="alert alert-success py-2 small">

                      <i className="bi bi-file-earmark-pdf me-2"></i>
                      {selectedFile.name}

                    </div>

                  )}

                </div>

                {/* MODAL FOOTER */}

                <div className="modal-footer border-0">

                  <button
                    type="button"
                    className="btn btn-light rounded-pill"
                    onClick={closeUploadModal}
                    disabled={uploading}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary rounded-pill px-4"
                    disabled={uploading || !selectedFile}
                  >
                    {uploading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Uploading...
                      </>
                    ) : (
                      'Upload PDF'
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

export default MaterialsPage;
