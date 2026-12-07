
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Search,
  Upload,
  FileText,
  FileSpreadsheet,
  FileImage,
  File,
  Download,
  Trash2,
  Eye,
  X,
  BookOpen,
  FolderOpen,
  Users,
  Lock,
  Globe,
  ChevronDown,
  CalendarDays,
} from "lucide-react";

import {
  getStaffCourses,
  getStaffResources,
  uploadStaffResource,
  getStaffResourceDownloadUrl,
  deleteStaffResource,
  updateStaffResource,
  type StaffResourceType,
  type StaffResourceVisibility,
} from "../../lib/api";

/* =========================================
   TYPES
========================================= */

type ResourceType =
  | "Lecture Notes"
  | "Slides"
  | "Course Outline"
  | "Past Questions"
  | "Reference Material"
  | "Other";

type Visibility = "Students" | "Private";

type Resource = {
  id: string;
  title: string;
  description: string;
  fileName: string;
  fileSize: string;
  type: ResourceType;
  course: string;
  session: string;
  semester: string;
  visibility: Visibility;
  uploadedAt: string;
};

type CourseOption = {
  id: string;
  label: string;
  session: string;
  semester: string;
};

type ApiRecord = Record<string, any>;

/* =========================================
   CONSTANTS
========================================= */

const resourceTypes: ResourceType[] = [
  "Lecture Notes",
  "Slides",
  "Course Outline",
  "Past Questions",
  "Reference Material",
  "Other",
];

const resourceTypeToApi: Record<ResourceType, StaffResourceType> = {
  "Lecture Notes": "LECTURE_NOTES",
  Slides: "SLIDES",
  "Course Outline": "COURSE_OUTLINE",
  "Past Questions": "PAST_QUESTIONS",
  "Reference Material": "REFERENCE_MATERIAL",
  Other: "OTHER",
};

const resourceTypeFromApi: Record<string, ResourceType> = {
  LECTURE_NOTES: "Lecture Notes",
  SLIDES: "Slides",
  COURSE_OUTLINE: "Course Outline",
  PAST_QUESTIONS: "Past Questions",
  REFERENCE_MATERIAL: "Reference Material",
  OTHER: "Other",
};

const formatSize = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (date: string) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getFileIcon = (fileName: string) => {
  const extension = fileName.split(".").pop()?.toLowerCase();

  if (["pdf", "doc", "docx", "txt"].includes(extension || "")) {
    return FileText;
  }

  if (["xls", "xlsx", "csv"].includes(extension || "")) {
    return FileSpreadsheet;
  }

  if (["png", "jpg", "jpeg"].includes(extension || "")) {
    return FileImage;
  }

  if (["ppt", "pptx"].includes(extension || "")) {
    return FileText;
  }

  return File;
};

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
};

const getVisibility = (value: unknown): Visibility => {
  return String(value).toUpperCase() === "SHARED" ||
    String(value).toUpperCase() === "STUDENTS"
    ? "Students"
    : "Private";
};

const getApiVisibility = (value: Visibility): StaffResourceVisibility => {
  return value === "Students" ? "SHARED" : "PRIVATE";
};

/* =========================================
   RESPONSE NORMALIZERS

   These helpers allow the page to handle
   common API response wrappers while the
   exact populated response is unavailable.
========================================= */

const getResourceArray = (response: any): ApiRecord[] => {
  const data = response?.data;

  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.resources)) return data.resources;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.results)) return data.results;

  if (Array.isArray(response?.resources)) return response.resources;
  if (Array.isArray(response?.items)) return response.items;

  return [];
};

const normalizeResource = (item: ApiRecord): Resource => {
  const courseOffering =
    item.course_offering ||
    item.courseOffering ||
    item.offering ||
    {};

  const course =
    courseOffering.course ||
    item.course ||
    {};

  const courseCode =
    course.code ||
    course.course_code ||
    course.courseCode ||
    courseOffering.course_code ||
    item.course_code ||
    item.course_name ||
    (typeof item.course === "string" ? item.course : "");

  const session =
    courseOffering.session ||
    item.session ||
    {};

  const semester =
    courseOffering.semester ||
    item.semester ||
    {};

  const rawType = String(
    item.resource_type || item.type || "OTHER"
  ).toUpperCase();

  const rawFileSize = Number(
    item.file_size ?? item.fileSize ?? 0
  );

  return {
    id: String(item.id ?? item.resource_id ?? ""),
    title: String(item.title ?? "Untitled resource"),
    description: String(item.description ?? ""),
    fileName: String(
      item.file_name ??
      item.fileName ??
      item.filename ??
      "File"
    ),
    fileSize: formatSize(rawFileSize),
    type: resourceTypeFromApi[rawType] || "Other",
    course: String(
      courseCode ||
      course.title ||
      course.name ||
      "Course not specified"
    ),
    session: String(
      session.name ||
      session.session_name ||
      item.session_name ||
      "—"
    ),
    semester: String(
      semester.name ||
      semester.semester_name ||
      item.semester_name ||
      "—"
    ),
    visibility: getVisibility(item.visibility),
    uploadedAt: String(
      item.created_at ||
      item.uploaded_at ||
      item.createdAt ||
      ""
    ),
  };
};

const getCourseArray = (response: any): ApiRecord[] => {
  const courses = response?.data?.courses;

  return Array.isArray(courses) ? courses : [];
};

const normalizeCourse = (item: ApiRecord): CourseOption | null => {
  const courseOffering = item.course_offering || item;
  const course = courseOffering.course || item.course || {};

  const id =
    courseOffering.course_offering_id ||
    courseOffering.offering_id ||
    courseOffering.id ||
    item.course_offering_id ||
    item.offering_id;

  if (!id) return null;

  const code =
    course.code ||
    course.course_code ||
    course.courseCode ||
    courseOffering.course_code ||
    item.course_code;

  const name =
    course.name ||
    course.title ||
    course.course_name ||
    courseOffering.course_name ||
    item.course_name;

  const label = [code, name]
    .filter(Boolean)
    .join(" - ");

  const session =
    courseOffering.session?.name ||
    courseOffering.session_name ||
    item.session_name ||
    "";

  const semester =
    courseOffering.semester?.name ||
    courseOffering.semester_name ||
    item.semester_name ||
    "";

  return {
    id: String(id),
    label: label || String(courseOffering.title || "Assigned course"),
    session: String(session),
    semester: String(semester),
  };
};

const extractDownloadUrl = (response: any): string | null => {
  const data = response?.data ?? response;

  const possibleUrls = [
    data?.download_url,
    data?.url,
    data?.file_url,
    data?.downloadUrl,
    data?.fileUrl,
    data?.data?.download_url,
    data?.data?.url,
  ];

  return (
    possibleUrls.find(
      (value) =>
        typeof value === "string" &&
        /^https?:\/\//i.test(value)
    ) || null
  );
};

/* =========================================
   COMPONENT
========================================= */

export default function StaffResources() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [resources, setResources] = useState<Resource[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("All Types");
  const [selectedCourse, setSelectedCourse] = useState("All Courses");
  const [selectedVisibility, setSelectedVisibility] = useState("All");
  const [activeTab, setActiveTab] = useState("All Resources");

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedResource, setSelectedResource] =
    useState<Resource | null>(null);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [uploadForm, setUploadForm] = useState({
    title: "",
    description: "",
    type: "Lecture Notes" as ResourceType,
    courseOfferingId: "",
    visibility: "Students" as Visibility,
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  /* =========================================
     LOAD RESOURCES
  ========================================= */

  const loadResources = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getStaffResources({
        page: 1,
        per_page: 100,
      });

      const resourceItems = getResourceArray(response);

      setResources(resourceItems.map(normalizeResource));
    } catch (err) {
      console.error("STAFF RESOURCES ERROR:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  /* =========================================
     LOAD STAFF COURSES
  ========================================= */

  const loadCourses = useCallback(async () => {
    setCoursesLoading(true);

    try {
      const response = await getStaffCourses();

      console.log("STAFF COURSES RESPONSE:", response);

      const courseItems = getCourseArray(response);

      setCourses(
        courseItems
          .map(normalizeCourse)
          .filter((course): course is CourseOption => course !== null)
      );
    } catch (err) {
      console.error("STAFF COURSES ERROR:", err);
      setCourses([]);
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResources();
    loadCourses();
  }, [loadResources, loadCourses]);

  /* =========================================
     STATISTICS
  ========================================= */

  const studentResources = resources.filter(
    (resource) => resource.visibility === "Students"
  ).length;

  const privateResources = resources.filter(
    (resource) => resource.visibility === "Private"
  ).length;

  const courseCount = new Set(
    resources.map((resource) => resource.course)
  ).size;

  /* =========================================
     FILTER RESOURCES
  ========================================= */

  const filteredResources = useMemo(() => {
    const query = searchTerm.toLowerCase().trim();

    return resources.filter((resource) => {
      const matchesSearch =
        !query ||
        resource.title.toLowerCase().includes(query) ||
        resource.fileName.toLowerCase().includes(query) ||
        resource.course.toLowerCase().includes(query);

      const matchesType =
        selectedType === "All Types" ||
        resource.type === selectedType;

      const matchesCourse =
        selectedCourse === "All Courses" ||
        resource.course === selectedCourse;

      const matchesVisibility =
        selectedVisibility === "All" ||
        resource.visibility === selectedVisibility;

      const matchesTab =
        activeTab === "All Resources" ||
        (activeTab === "Shared with Students" &&
          resource.visibility === "Students") ||
        (activeTab === "Private Resources" &&
          resource.visibility === "Private");

      return (
        matchesSearch &&
        matchesType &&
        matchesCourse &&
        matchesVisibility &&
        matchesTab
      );
    });
  }, [
    resources,
    searchTerm,
    selectedType,
    selectedCourse,
    selectedVisibility,
    activeTab,
  ]);

  /* =========================================
     FORM HELPERS
  ========================================= */

  const resetUploadForm = () => {
    setUploadForm({
      title: "",
      description: "",
      type: "Lecture Notes",
      courseOfferingId: "",
      visibility: "Students",
    });

    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const closeUploadModal = () => {
    if (uploading) return;

    setShowUploadModal(false);
    resetUploadForm();
  };

  /* =========================================
     UPLOAD RESOURCE
  ========================================= */

  const handleUpload = async () => {
    if (!uploadForm.title.trim()) {
      setNotice("Please provide a resource title.");
      return;
    }

    if (!uploadForm.courseOfferingId) {
      setNotice("Please select a valid course offering.");
      return;
    }

    if (!selectedFile) {
      setNotice("Please select a file to upload.");
      return;
    }

    setUploading(true);
    setNotice("");

    try {
      const response = await uploadStaffResource({
        title: uploadForm.title.trim(),
        description: uploadForm.description.trim(),
        course_offering_id: uploadForm.courseOfferingId,
        resource_type: resourceTypeToApi[uploadForm.type],
        visibility: getApiVisibility(uploadForm.visibility),
        file: selectedFile,
      });

      console.log("RESOURCE UPLOAD RESPONSE:", response);

      setShowUploadModal(false);
      resetUploadForm();

      setNotice(
        response?.message || "Resource uploaded successfully."
      );

      await loadResources();
    } catch (err) {
      console.error("RESOURCE UPLOAD ERROR:", err);
      setNotice(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  /* =========================================
     DOWNLOAD RESOURCE
  ========================================= */

  const downloadResource = async (resource: Resource) => {
    if (!resource.id) {
      setNotice("This resource does not have a valid ID.");
      return;
    }

    setActionLoading(resource.id);

    try {
      const response = await getStaffResourceDownloadUrl(resource.id);

      console.log("RESOURCE DOWNLOAD RESPONSE:", response);

      const downloadUrl = extractDownloadUrl(response);

      if (!downloadUrl) {
        console.error(
          "Could not identify download URL in response:",
          response
        );

        setNotice(
          "The download request succeeded, but the response did not contain a recognised download URL."
        );

        return;
      }

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = resource.fileName;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("RESOURCE DOWNLOAD ERROR:", err);
      setNotice(getErrorMessage(err));
    } finally {
      setActionLoading(null);
    }
  };

  /* =========================================
     DELETE RESOURCE
  ========================================= */

  const deleteResource = async (resource: Resource) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove "${resource.title}"?`
    );

    if (!confirmed) return;

    setActionLoading(resource.id);

    try {
      const response = await deleteStaffResource(resource.id);

      console.log("RESOURCE DELETE RESPONSE:", response);

      setResources((previous) =>
        previous.filter((item) => item.id !== resource.id)
      );

      setSelectedResource(null);

      setNotice(
        response?.message || "Resource deleted successfully."
      );
    } catch (err) {
      console.error("RESOURCE DELETE ERROR:", err);
      setNotice(getErrorMessage(err));
    } finally {
      setActionLoading(null);
    }
  };

  /* =========================================
     CHANGE VISIBILITY
  ========================================= */

  const toggleVisibility = async (resource: Resource) => {
    const newVisibility: Visibility =
      resource.visibility === "Students" ? "Private" : "Students";

    setActionLoading(resource.id);

    try {
      const response = await updateStaffResource(resource.id, {
        visibility: getApiVisibility(newVisibility),
      });

      console.log("RESOURCE VISIBILITY UPDATE RESPONSE:", response);

      setResources((previous) =>
        previous.map((item) =>
          item.id === resource.id
            ? { ...item, visibility: newVisibility }
            : item
        )
      );

      setSelectedResource((previous) =>
        previous?.id === resource.id
          ? { ...previous, visibility: newVisibility }
          : previous
      );

      setNotice(
        newVisibility === "Private"
          ? "Resource changed to private."
          : "Resource is now shared with students."
      );
    } catch (err) {
      console.error("RESOURCE VISIBILITY UPDATE ERROR:", err);
      setNotice(getErrorMessage(err));
    } finally {
      setActionLoading(null);
    }
  };

  /* =========================================
     RENDER
  ========================================= */

  return (
    <div>
      <main className="px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Academic Resources
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage and share your academic materials.
              </p>
            </div>

            <button
              onClick={() => {
                resetUploadForm();
                setShowUploadModal(true);
              }}
              className="flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              <Upload size={17} />
              Upload Resource
            </button>
          </div>

          {notice && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              <span>{notice}</span>
              <button
                onClick={() => setNotice("")}
                aria-label="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <span>{error}</span>
              <button
                onClick={loadResources}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* Statistics */}

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Total Resources</p>
                  <h3 className="mt-2 text-2xl font-bold text-slate-900">
                    {resources.length}
                  </h3>
                </div>
                <div className="rounded-lg bg-blue-50 p-3 text-blue-800">
                  <FolderOpen size={21} />
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-400">
                Materials in your library
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    Shared with Students
                  </p>
                  <h3 className="mt-2 text-2xl font-bold text-green-700">
                    {studentResources}
                  </h3>
                </div>
                <div className="rounded-lg bg-green-50 p-3 text-green-700">
                  <Users size={21} />
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-400">
                Student-accessible materials
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    Private Resources
                  </p>
                  <h3 className="mt-2 text-2xl font-bold text-amber-600">
                    {privateResources}
                  </h3>
                </div>
                <div className="rounded-lg bg-amber-50 p-3 text-amber-700">
                  <Lock size={21} />
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-400">
                Only available to you in this library
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Courses Covered</p>
                  <h3 className="mt-2 text-2xl font-bold text-slate-900">
                    {courseCount}
                  </h3>
                </div>
                <div className="rounded-lg bg-indigo-50 p-3 text-indigo-700">
                  <BookOpen size={21} />
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-400">
                Courses with uploaded materials
              </p>
            </div>
          </section>

          {/* Resource Library */}

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 pt-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-bold text-slate-900">
                    Your Resources
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Browse and manage your uploaded academic materials.
                  </p>
                </div>

                <span className="w-fit rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
                  {filteredResources.length} Resources
                </span>
              </div>

              <div className="mt-5 flex gap-6 overflow-x-auto">
                {[
                  "All Resources",
                  "Shared with Students",
                  "Private Resources",
                ].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`shrink-0 border-b-2 pb-3 text-sm font-semibold transition ${
                      activeTab === tab
                        ? "border-blue-800 text-blue-800"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Filters */}

            <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/70 p-5 md:grid-cols-2 xl:grid-cols-4">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search resources..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-700"
                />
              </div>

              <div className="relative">
                <select
                  value={selectedCourse}
                  onChange={(event) =>
                    setSelectedCourse(event.target.value)
                  }
                  className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 pr-9 text-sm outline-none focus:border-blue-700"
                >
                  <option value="All Courses">All Courses</option>
                  {Array.from(
                    new Set(resources.map((resource) => resource.course))
                  ).map((course) => (
                    <option key={course} value={course}>
                      {course}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>

              <div className="relative">
                <select
                  value={selectedType}
                  onChange={(event) => setSelectedType(event.target.value)}
                  className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 pr-9 text-sm outline-none focus:border-blue-700"
                >
                  <option value="All Types">All Types</option>
                  {resourceTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>

              <div className="relative">
                <select
                  value={selectedVisibility}
                  onChange={(event) =>
                    setSelectedVisibility(event.target.value)
                  }
                  className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 pr-9 text-sm outline-none focus:border-blue-700"
                >
                  <option value="All">All Visibility</option>
                  <option value="Students">Shared with Students</option>
                  <option value="Private">Private</option>
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>

            {/* Resource List */}

            <div className="divide-y divide-slate-100">
              {loading ? (
                <div className="px-5 py-16 text-center text-sm text-slate-500">
                  Loading resources...
                </div>
              ) : filteredResources.length > 0 ? (
                filteredResources.map((resource) => {
                  const Icon = getFileIcon(resource.fileName);
                  const busy = actionLoading === resource.id;

                  return (
                    <div
                      key={resource.id}
                      className="flex flex-col justify-between gap-4 p-5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
                          <Icon size={23} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-semibold text-slate-800">
                            {resource.title}
                          </h3>

                          <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                            {resource.description ||
                              "No description provided."}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                            <span className="font-semibold text-blue-800">
                              {resource.course}
                            </span>
                            <span>{resource.fileName}</span>
                            <span>{resource.fileSize}</span>
                            <span className="flex items-center gap-1">
                              <CalendarDays size={12} />
                              {formatDate(resource.uploadedAt)}
                            </span>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
                              {resource.type}
                            </span>

                            <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-500">
                              {resource.session}
                            </span>

                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                                resource.visibility === "Students"
                                  ? "bg-green-50 text-green-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {resource.visibility === "Students" ? (
                                <Globe size={12} />
                              ) : (
                                <Lock size={12} />
                              )}
                              {resource.visibility === "Students"
                                ? "Shared"
                                : "Private"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          onClick={() => setSelectedResource(resource)}
                          title="View resource details"
                          className="rounded-lg border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-100"
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          onClick={() => downloadResource(resource)}
                          disabled={busy}
                          title="Download resource"
                          className="rounded-lg border border-slate-200 p-2.5 text-blue-800 transition hover:bg-blue-50 disabled:opacity-50"
                        >
                          <Download size={17} />
                        </button>

                        <button
                          onClick={() => deleteResource(resource)}
                          disabled={busy}
                          title="Delete resource"
                          className="rounded-lg border border-slate-200 p-2.5 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="px-5 py-16 text-center">
                  <FolderOpen
                    size={35}
                    className="mx-auto mb-3 text-slate-300"
                  />
                  <h3 className="font-semibold text-slate-700">
                    {resources.length === 0
                      ? "No resources uploaded yet"
                      : "No resources found"}
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    {resources.length === 0
                      ? "Your uploaded academic materials will appear here."
                      : "Try changing your filters or search term."}
                  </p>

                  <button
                    onClick={() => {
                      setSearchTerm("");
                      setSelectedType("All Types");
                      setSelectedCourse("All Courses");
                      setSelectedVisibility("All");
                      setActiveTab("All Resources");
                    }}
                    className="mt-4 text-sm font-semibold text-blue-800 hover:underline"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-400">
              Showing {filteredResources.length} of {resources.length} resources
            </div>
          </section>

          <footer className="pb-4 pt-2 text-center text-xs text-slate-400">
            EduNova Staff Portal © {new Date().getFullYear()}. All rights
            reserved.
          </footer>
        </div>
      </main>

      {/* =====================================
          UPLOAD MODAL
      ===================================== */}

      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={closeUploadModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-resource-title"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2
                  id="upload-resource-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Upload Resource
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Add academic material to your resource library.
                </p>
              </div>

              <button
                onClick={closeUploadModal}
                disabled={uploading}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Close upload form"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Resource Title *
                </label>
                <input
                  value={uploadForm.title}
                  onChange={(event) =>
                    setUploadForm({
                      ...uploadForm,
                      title: event.target.value,
                    })
                  }
                  placeholder="Enter resource title"
                  className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={uploadForm.description}
                  onChange={(event) =>
                    setUploadForm({
                      ...uploadForm,
                      description: event.target.value,
                    })
                  }
                  placeholder="Briefly describe this material..."
                  className="w-full resize-none rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Resource Type *
                  </label>
                  <select
                    value={uploadForm.type}
                    onChange={(event) =>
                      setUploadForm({
                        ...uploadForm,
                        type: event.target.value as ResourceType,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-700"
                  >
                    {resourceTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Course *
                  </label>
                  <select
                    value={uploadForm.courseOfferingId}
                    onChange={(event) =>
                      setUploadForm({
                        ...uploadForm,
                        courseOfferingId: event.target.value,
                      })
                    }
                    disabled={coursesLoading || courses.length === 0}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-700 disabled:bg-slate-100"
                  >
                    <option value="">
                      {coursesLoading
                        ? "Loading courses..."
                        : courses.length === 0
                          ? "No assigned courses available"
                          : "Select a course"}
                    </option>

                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {courses.length === 0 && !coursesLoading && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  You currently have no course offerings available for
                  resource uploads. Once a course is assigned to you, it
                  will appear in this list.
                </div>
              )}

              {courses.length > 0 &&
                uploadForm.courseOfferingId && (
                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
                    {(() => {
                      const selectedCourse = courses.find(
                        (course) =>
                          course.id === uploadForm.courseOfferingId
                      );

                      if (!selectedCourse) return null;

                      return (
                        <>
                          Academic Session:{" "}
                          {selectedCourse.session || "Not specified"}
                          {" · "}
                          Semester:{" "}
                          {selectedCourse.semester || "Not specified"}
                        </>
                      );
                    })()}
                  </div>
                )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Upload File *
                </label>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center transition hover:border-blue-300 hover:bg-blue-50/50">
                  <div className="mb-3 rounded-full bg-blue-100 p-3 text-blue-800">
                    <Upload size={22} />
                  </div>

                  <span className="text-sm font-semibold text-slate-700">
                    {selectedFile
                      ? selectedFile.name
                      : "Click to select a file"}
                  </span>

                  <span className="mt-1 text-xs text-slate-400">
                    PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, PNG or JPG
                  </span>

                  {selectedFile && (
                    <span className="mt-2 text-xs text-blue-800">
                      {formatSize(selectedFile.size)}
                    </span>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.txt"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      setSelectedFile(file);
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Resource Visibility
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      setUploadForm({
                        ...uploadForm,
                        visibility: "Students",
                      })
                    }
                    className={`flex items-start gap-3 rounded-lg border p-4 text-left transition ${
                      uploadForm.visibility === "Students"
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <Globe size={19} className="mt-0.5 text-blue-800" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Share with Students
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Make this material available to students.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setUploadForm({
                        ...uploadForm,
                        visibility: "Private",
                      })
                    }
                    className={`flex items-start gap-3 rounded-lg border p-4 text-left transition ${
                      uploadForm.visibility === "Private"
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <Lock size={19} className="mt-0.5 text-slate-600" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Keep Private
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Keep this material private to your account.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-5">
              <button
                onClick={closeUploadModal}
                disabled={uploading}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={handleUpload}
                disabled={
                  uploading ||
                  coursesLoading ||
                  courses.length === 0
                }
                className="flex items-center gap-2 rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Upload size={16} />
                {uploading ? "Uploading..." : "Upload Resource"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================
          RESOURCE DETAILS MODAL
      ===================================== */}

      {selectedResource && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelectedResource(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <h2 className="font-bold text-slate-900">
                Resource Details
              </h2>
              <button
                onClick={() => setSelectedResource(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-blue-50 p-4 text-blue-800">
                  {(() => {
                    const Icon = getFileIcon(
                      selectedResource.fileName
                    );
                    return <Icon size={28} />;
                  })()}
                </div>

                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900">
                    {selectedResource.title}
                  </h3>
                  <p className="mt-1 break-all text-xs text-slate-400">
                    {selectedResource.fileName}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {selectedResource.fileSize}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-6 text-slate-600">
                {selectedResource.description ||
                  "No description provided."}
              </p>

              <div className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                {[
                  ["Resource Type", selectedResource.type],
                  ["Course", selectedResource.course],
                  ["Academic Session", selectedResource.session],
                  ["Semester", selectedResource.semester],
                  ["Uploaded", formatDate(selectedResource.uploadedAt)],
                  ["Visibility", selectedResource.visibility],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex justify-between gap-4 px-4 py-3 text-sm"
                  >
                    <span className="text-slate-500">{label}</span>
                    <span className="text-right font-medium text-slate-800">
                      {value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => downloadResource(selectedResource)}
                  disabled={actionLoading === selectedResource.id}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <Download size={16} />
                  Download
                </button>

                <button
                  onClick={() => toggleVisibility(selectedResource)}
                  disabled={actionLoading === selectedResource.id}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {selectedResource.visibility === "Students" ? (
                    <Lock size={16} />
                  ) : (
                    <Globe size={16} />
                  )}
                  {selectedResource.visibility === "Students"
                    ? "Make Private"
                    : "Share with Students"}
                </button>
              </div>

              <button
                onClick={() => deleteResource(selectedResource)}
                disabled={actionLoading === selectedResource.id}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-100 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 size={16} />
                Delete Resource
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
