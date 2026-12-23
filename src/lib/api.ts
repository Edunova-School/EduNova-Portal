const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://new-edunova-backend.onrender.com/api/v1";

const TOKEN_KEY = "edunova_portal_token";
const ROLE_KEY = "edunova_portal_role";

export type UserRole = "student" | "staff" | "superadmin";

let sessionEnded = false;
let expiryTimer: number | undefined;
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);

export const getAuthRole = (): UserRole | null => {
  const role = sessionStorage.getItem(ROLE_KEY);

  if (role === "student" || role === "staff" || role === "superadmin") {
    return role;
  }

  return null;
};

export const setToken = (token: string) => {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionEnded = false;
  scheduleSessionExpiry();
};

export const setAuthRole = (role: UserRole) => {
  sessionStorage.setItem(ROLE_KEY, role);
};

export const clearToken = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(ROLE_KEY);
  sessionStorage.removeItem("edunova_portal_authenticated");
  sessionStorage.removeItem("edunova_portal_pending_verification");
  sessionStorage.removeItem("edunova_portal_pending_email");

  localStorage.removeItem("application_data");

  clearTimeout(expiryTimer);
  expiryTimer = undefined;
  sessionEnded = false;
};

export function handleSessionExpired(
  message = "Your session has expired. Please login again to continue.",
) {
  if (sessionEnded) return;

  sessionEnded = true;
  clearToken();

  window.dispatchEvent(
    new CustomEvent("auth-expired", {
      detail: { message },
    }),
  );
}

// --------------------
// TOKEN EXPIRY
// --------------------

function getTokenExpiry(token: string): number | null {
  try {
    const payloadPart = token.split(".")[1];

    if (!payloadPart) return null;

    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");

    const payload = JSON.parse(atob(base64));

    return payload.exp ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function scheduleSessionExpiry() {
  clearTimeout(expiryTimer);

  const token = getToken();

  if (!token) return;

  const exp = getTokenExpiry(token);

  if (!exp) return;

  const msLeft = exp - Date.now();

  if (msLeft <= 0) {
    handleSessionExpired();
    return;
  }

  expiryTimer = window.setTimeout(() => handleSessionExpired(), msLeft);
}

// --------------------
// API REQUEST HELPER
// --------------------

interface ApiOptions extends RequestInit {
  auth?: boolean;
}

async function apiFetch(path: string, options: ApiOptions = {}): Promise<any> {
  const { auth = true, headers, ...rest } = options;

  const finalHeaders: Record<string, string> = {
    ...(headers as Record<string, string>),
  };

  if (rest.body && !(rest.body instanceof FormData)) {
    finalHeaders["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getToken();

    if (token) {
      finalHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: finalHeaders,
  });

  let data: any = null;

  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 401 && auth) {
      handleSessionExpired();
      throw new Error("Session expired");
    }

    throw new Error(
      data?.message ||
        data?.error ||
        data?.msg ||
        `Request failed (${res.status})`,
    );
  }

  return data;
}

function getRolesFromToken(token: string): string[] {
  try {
    const payloadPart = token.split(".")[1];

    if (!payloadPart) return [];

    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");

    const payload = JSON.parse(atob(base64));

    if (Array.isArray(payload.roles)) {
      return payload.roles.map((role: unknown) =>
        String(role).trim().toUpperCase(),
      );
    }

    return [];
  } catch {
    return [];
  }
}

export async function login(
  email: string,
  password: string,
  role: "student" | "staff",
) {
  const endpoint = role === "staff" ? "/staffs/login" : "/students/login";

  // Clear any previous account session.
  clearToken();

  const response = await apiFetch(endpoint, {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
    }),
    auth: false,
  });

  const data = response?.data ?? response;

  const accessToken = data?.access_token || data?.token || data?.accessToken;

  if (!accessToken) {
    throw new Error("Login failed: authentication token was not returned.");
  }

  // Read the actual account roles from the JWT.
  const roles = getRolesFromToken(accessToken);

  const hasCorrectRole =
    role === "staff"
      ? roles.some((item) => item === "STAFF" || item === "LECTURER")
      : roles.includes("STUDENT");

  if (!hasCorrectRole) {
    throw new Error(
      `This account is not registered as a ${role}. Please select the correct account type.`,
    );
  }

  // Authenticate only after confirming the account type.
  setToken(accessToken);
  setAuthRole(role);

  return response;
}

// --------------------
// LOGOUT
// --------------------

export async function logout() {
  try {
    const response = await apiFetch("/auth/logout", {
      method: "POST",
      auth: true,
    });

    clearToken();
    window.dispatchEvent(new Event("auth:session-expired"));

    return response;
  } catch (error) {
    throw error;
  }
}

// --------------------
// STUDENT DASHBOARD
// --------------------

export const getStudentDashboard = () =>
  apiFetch("/students/dashboard", {
    method: "GET",
  });

// --------------------
// STUDENT COURSES
// --------------------

export const getStudentCourses = () =>
  apiFetch("/students/courses", {
    method: "GET",
  });

export const getAvailableStudentCourses = (search = "") => {
  const query = search.trim();
  const params = new URLSearchParams();

  if (query) {
    params.set("search", query);
  }

  const queryString = params.toString();

  return apiFetch(
    `/students/courses/available${queryString ? `?${queryString}` : ""}`,
    {
      method: "GET",
    },
  );
};

interface RegisterStudentCoursePayload {
  course_offering_ids: (string | number)[];
}

export const registerStudentCourse = (payload: RegisterStudentCoursePayload) =>
  apiFetch("/students/courses/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const registerStudentCourses = (payload: Record<string, any>) =>
  apiFetch("/students/courses/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const dropStudentCourse = (registrationId: string | number) =>
  apiFetch(
    `/students/courses/registrations/${encodeURIComponent(
      String(registrationId),
    )}/drop`,
    {
      method: "PATCH",
    },
  );

// --------------------
// STUDENT PROGRAMME CHANGE
// --------------------

export interface ProgramChangePayload {
  faculty_id: string | number;
  department_id: string | number;
  programme_id: string | number;
  reason: string;
}

export const getProgramChangeData = () =>
  apiFetch("/students/programme-change", {
    method: "GET",
  });

export const submitProgramChangeRequest = (payload: {
  requested_programme_id: string | number;
  reason: string;
}) =>
  apiFetch("/students/programme-change", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getProgramChangeRequest = (requestId: string | number) =>
  apiFetch(
    `/students/programme-change/${encodeURIComponent(String(requestId))}`,
    {
      method: "GET",
    },
  );

// --------------------
// STAFF API
// --------------------

export const getStaffDashboard = () =>
  apiFetch("/staffs/dashboard", {
    method: "GET",
  });

export interface ChangeStaffPasswordPayload {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export const changeStaffPassword = (payload: ChangeStaffPasswordPayload) =>
  apiFetch("/staffs/change-password", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
export interface StaffCourseFilters {
  session_id?: string;
  semester_id?: string;
  status?: "IN_PROGRESS" | "UPCOMING" | "COMPLETED";
}

export interface StaffAcademicSession {
  id: string;
  name: string;
  is_current: boolean;
}

export interface StaffSemester {
  id: string;
  name: string;
  order: number;
}

export interface StaffCoursesResponse {
  current_session: {
    id: string;
    name: string;
  } | null;

  selected_session_id: string | null;
  selected_session_name: string;

  sessions: StaffAcademicSession[];
  semesters: StaffSemester[];

  selected_semester_id: string | null;

  summary: {
    total_courses: number;
    active_courses: number;
    total_students: number;
    upcoming_courses: number | null;
    completed_courses: number;
  };

  courses: Record<string, unknown>[];
}

export const getStaffCourses = (
  filters: StaffCourseFilters = {},
): Promise<StaffCoursesResponse> => {
  const params = new URLSearchParams();

  if (filters.session_id) {
    params.set("session_id", filters.session_id);
  }

  if (filters.semester_id) {
    params.set("semester_id", filters.semester_id);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  const query = params.toString();

  return apiFetch(`/staffs/courses${query ? `?${query}` : ""}`, {
    method: "GET",
  });
};
// --------------------
// STAFF ATTENDANCE
// --------------------

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "UNMARKED";

export type AttendanceClassType = string;

export interface StaffAttendanceCourse {
  id: string;
  course_offering_id?: string;
  course_id?: string;
  course_code?: string;
  course_title?: string;
  title?: string;
  name?: string;
  [key: string]: unknown;
}

export interface CreateAttendanceSessionPayload {
  course_offering_id: string | number;
  date: string;
  class_type: AttendanceClassType;
}

export interface AttendanceRecordPayload {
  student_id: string | number;
  status: AttendanceStatus;
  note?: string;
}

export interface SaveAttendancePayload {
  records: AttendanceRecordPayload[];
}

export interface AttendanceReportFilters {
  start_date?: string;
  end_date?: string;
  threshold?: number;
}

/**
 * GET /api/v1/staffs/attendance/courses
 *
 * Get courses eligible for attendance.
 */
export const getStaffAttendanceCourses = () =>
  apiFetch("/staffs/attendance/courses", {
    method: "GET",
  });

/**
 * POST /api/v1/staffs/attendance/sessions
 *
 * Create a new attendance session or reopen an existing one.
 */
export const createAttendanceSession = (
  payload: CreateAttendanceSessionPayload,
) =>
  apiFetch("/staffs/attendance/sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });

/**
 * GET /api/v1/staffs/attendance/sessions/{id}
 *
 * Get an attendance session, including its student roster
 * and previously saved attendance statuses.
 */
export const getAttendanceSession = (attendanceSessionId: string | number) =>
  apiFetch(
    `/staffs/attendance/sessions/${encodeURIComponent(
      String(attendanceSessionId),
    )}`,
    {
      method: "GET",
    },
  );

/**
 * PUT /api/v1/staffs/attendance/sessions/{id}
 *
 * Save or submit the complete attendance sheet.
 */
export const saveAttendanceSession = (
  attendanceSessionId: string | number,
  payload: SaveAttendancePayload,
) =>
  apiFetch(
    `/staffs/attendance/sessions/${encodeURIComponent(
      String(attendanceSessionId),
    )}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );

/**
 * GET /api/v1/staffs/attendance/sessions/{id}/export
 *
 * Download an attendance session as a CSV file.
 *
 * This uses fetch directly because apiFetch() parses JSON,
 * whereas an export endpoint returns a downloadable file.
 */
export const exportAttendanceSession = async (
  attendanceSessionId: string | number,
): Promise<void> => {
  const path = `/staffs/attendance/sessions/${encodeURIComponent(
    String(attendanceSessionId),
  )}/export`;

  const token = getToken();

  const response = await fetch(`${BASE_URL}${path}`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    if (response.status === 401) {
      handleSessionExpired();
      throw new Error("Session expired");
    }

    let message = `Export failed (${response.status})`;

    try {
      const data = await response.json();
      message = data?.message || data?.error || data?.msg || message;
    } catch {
      // Keep the default error message if the response isn't JSON.
    }

    throw new Error(message);
  }

  const blob = await response.blob();
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = downloadUrl;
  link.download = `attendance-${attendanceSessionId}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(downloadUrl);
};

/**
 * POST /api/v1/staffs/attendance/sessions/{id}/import
 *
 * Import an attendance spreadsheet.
 *
 * Do not manually set Content-Type: multipart/form-data.
 * The browser sets the required boundary automatically.
 */
export const importAttendanceSession = (
  attendanceSessionId: string | number,
  file: File,
) => {
  const formData = new FormData();
  formData.append("file", file);

  return apiFetch(
    `/staffs/attendance/sessions/${encodeURIComponent(
      String(attendanceSessionId),
    )}/import`,
    {
      method: "POST",
      body: formData,
    },
  );
};

/**
 * GET /api/v1/staffs/attendance/courses/{course_offering_id}/history
 *
 * Get attendance history for a course offering.
 */
export const getAttendanceHistory = (courseOfferingId: string | number) =>
  apiFetch(
    `/staffs/attendance/courses/${encodeURIComponent(
      String(courseOfferingId),
    )}/history`,
    {
      method: "GET",
    },
  );

/**
 * GET /api/v1/staffs/attendance/courses/{course_offering_id}/student-report
 *
 * Get a student attendance report, optionally filtered by dates
 * and attendance threshold.
 */
export const getAttendanceStudentReport = (
  courseOfferingId: string | number,
  filters: AttendanceReportFilters = {},
) => {
  const params = new URLSearchParams();

  if (filters.start_date) {
    params.set("start_date", filters.start_date);
  }

  if (filters.end_date) {
    params.set("end_date", filters.end_date);
  }

  if (filters.threshold !== undefined) {
    params.set("threshold", String(filters.threshold));
  }

  const query = params.toString();

  return apiFetch(
    `/staffs/attendance/courses/${encodeURIComponent(
      String(courseOfferingId),
    )}/student-report${query ? `?${query}` : ""}`,
    {
      method: "GET",
    },
  );
};

/**
 * GET /api/v1/staffs/attendance/courses/{course_offering_id}/student-report/export
 *
 * Download a student attendance report as a CSV file.
 */
export const exportAttendanceStudentReport = async (
  courseOfferingId: string | number,
  filters: AttendanceReportFilters = {},
): Promise<void> => {
  const params = new URLSearchParams();

  if (filters.start_date) {
    params.set("start_date", filters.start_date);
  }

  if (filters.end_date) {
    params.set("end_date", filters.end_date);
  }

  if (filters.threshold !== undefined) {
    params.set("threshold", String(filters.threshold));
  }

  const query = params.toString();

  const path = `/staffs/attendance/courses/${encodeURIComponent(
    String(courseOfferingId),
  )}/student-report/export${query ? `?${query}` : ""}`;

  const token = getToken();

  const response = await fetch(`${BASE_URL}${path}`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    if (response.status === 401) {
      handleSessionExpired();
      throw new Error("Session expired");
    }

    let message = `Report export failed (${response.status})`;

    try {
      const data = await response.json();
      message = data?.message || data?.error || data?.msg || message;
    } catch {
      // Keep the default error message if the response isn't JSON.
    }

    throw new Error(message);
  }

  const blob = await response.blob();
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = downloadUrl;
  link.download = `attendance-report-${courseOfferingId}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(downloadUrl);
};
export const recordSessionActivity = () =>
  apiFetch("/auth/session/activity", {
    method: "POST",
  }).catch((error: Error) => {
    const message = error.message.toLowerCase();

    const sessionExpired =
      message.includes("session expired") ||
      message.includes("session is no longer active") ||
      message.includes("invalid session") ||
      message.includes("missing authorization header");

    if (sessionExpired) {
      handleSessionExpired();
    }

    throw error;
  });
export const getStaffTimetable = (semesterId: string) => {
  return apiFetch(
    `/staffs/timetable?semester_id=${encodeURIComponent(semesterId)}`,
    {
      method: "GET",
    },
  );
};

export const getStaffResultFilters = () => {
  return apiFetch("/staffs/results/filters", {
    method: "GET",
  });
};
export const getStaffResultCourses = (
  academicSessionId: string,
  semesterId: string,
) => {
  const params = new URLSearchParams({
    academic_session_id: academicSessionId,
    semester_id: semesterId,
  });

  return apiFetch(`/staffs/results/courses?${params.toString()}`, {
    method: "GET",
  });
};
export const getStaffCourseResults = (courseOfferingId: string) => {
  return apiFetch(
    `/students/results/courses/${encodeURIComponent(courseOfferingId)}`,
    {
      method: "GET",
    },
  );
};
export const updateStaffCourseResults = (
  courseOfferingId: string,
  payload: unknown,
) => {
  return apiFetch(
    `/staffs/results/courses/${encodeURIComponent(courseOfferingId)}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
};
export const submitStaffCourseResults = (courseOfferingId: string) => {
  return apiFetch(
    `/staffs/results/courses/${encodeURIComponent(courseOfferingId)}/submit`,
    {
      method: "POST",
    },
  );
};
export const reviewStaffCourseResults = (
  courseOfferingId: string,
  decision: "APPROVED" | "RETURNED",
  reviewComment: string,
) => {
  return apiFetch(
    `/staffs/results/courses/${encodeURIComponent(courseOfferingId)}/review`,
    {
      method: "POST",
      body: JSON.stringify({
        decision,
        review_comment: reviewComment,
      }),
    },
  );
};
export const publishStaffCourseResults = (courseOfferingId: string) => {
  return apiFetch(
    `/staffs/results/courses/${encodeURIComponent(courseOfferingId)}/publish`,
    {
      method: "POST",
    },
  );
};
export const exportStaffCourseResults = (courseOfferingId: string) => {
  return apiFetch(
    `/staffs/results/courses/${encodeURIComponent(courseOfferingId)}/export`,
    {
      method: "GET",
    },
  );
};

export const getStaffStudents = () =>
  apiFetch("/staffs/students", {
    method: "GET",
  });

export const assignAcademicAdviser = (payload: {
  staff_id: string;
  academic_level: number;
  academic_session_id: string;
}) =>
  apiFetch("/staffs/academic-advising/assign", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getAdvisingAssignmentAdvisees = (
  assignmentId: string,
  page = 1,
  perPage = 10,
  search = "",
) => {
  const params = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  return apiFetch(
    `/staffs/academic-advising/assignments/${encodeURIComponent(
      assignmentId,
    )}/advisees?${params.toString()}`,
    {
      method: "GET",
    },
  );
};

export const getAdvisingAssignmentDashboard = (assignmentId: string) =>
  apiFetch(
    `/staffs/academic-advising/assignments/${encodeURIComponent(
      assignmentId,
    )}/dashboard`,
    {
      method: "GET",
    },
  );

export const getAdviseeDetails = (assignmentId: string, studentId: string) =>
  apiFetch(
    `/staffs/academic-advising/assignments/${encodeURIComponent(
      assignmentId,
    )}/advisees/${encodeURIComponent(studentId)}`,
    {
      method: "GET",
    },
  );
export interface AssignAcademicAdviserPayload {
  staff_id: string;
  academic_level: number;
  academic_session_id: string;
}

export type StaffResourceType =
  | "LECTURE_NOTES"
  | "SLIDES"
  | "COURSE_OUTLINE"
  | "PAST_QUESTIONS"
  | "REFERENCE_MATERIAL"
  | "OTHER";

export type StaffResourceVisibility = "SHARED" | "PRIVATE";

export interface StaffResourceUploadData {
  title: string;
  description?: string;
  course_offering_id: string;
  resource_type: StaffResourceType;
  visibility?: StaffResourceVisibility;
  file: File;
}

export interface StaffResourceFilters {
  search?: string;
  course_offering_id?: string;
  resource_type?: StaffResourceType;
  visibility?: StaffResourceVisibility;
  page?: number;
  per_page?: number;
}

export interface StaffResourceUpdateData {
  title?: string;
  description?: string;
  resource_type?: StaffResourceType;
  visibility?: StaffResourceVisibility;
}

export const uploadStaffResource = (
  resource: StaffResourceUploadData,
): Promise<any> => {
  const formData = new FormData();

  formData.append("title", resource.title);
  formData.append("course_offering_id", resource.course_offering_id);
  formData.append("resource_type", resource.resource_type);
  formData.append("file", resource.file);

  if (resource.description) {
    formData.append("description", resource.description);
  }

  if (resource.visibility) {
    formData.append("visibility", resource.visibility);
  }

  return apiFetch("/staffs/academic-resources/", {
    method: "POST",
    body: formData,
  });
};

export const getStaffResources = (
  filters: StaffResourceFilters = {},
): Promise<any> => {
  const params = new URLSearchParams();

  if (filters.search) {
    params.set("search", filters.search);
  }

  if (filters.course_offering_id) {
    params.set("course_offering_id", filters.course_offering_id);
  }

  if (filters.resource_type) {
    params.set("resource_type", filters.resource_type);
  }

  if (filters.visibility) {
    params.set("visibility", filters.visibility);
  }

  if (filters.page !== undefined) {
    params.set("page", String(filters.page));
  }

  if (filters.per_page !== undefined) {
    params.set("per_page", String(filters.per_page));
  }

  const query = params.toString();

  return apiFetch(`/staffs/academic-resources${query ? `?${query}` : ""}`, {
    method: "GET",
  });
};

export const getStaffResource = (resourceId: string): Promise<any> => {
  return apiFetch(`/staffs/academic-resources/${resourceId}`, {
    method: "GET",
  });
};

export const updateStaffResource = (
  resourceId: string,
  updates: StaffResourceUpdateData,
): Promise<any> => {
  return apiFetch(`/staffs/academic-resources/${resourceId}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
};

export const deleteStaffResource = (resourceId: string): Promise<any> => {
  return apiFetch(`/staffs/academic-resources/${resourceId}`, {
    method: "DELETE",
  });
};

export const getStaffResourceDownloadUrl = (
  resourceId: string,
): Promise<any> => {
  return apiFetch(`/staffs/academic-resources/${resourceId}/download`, {
    method: "GET",
  });
};

export interface StaffProfilePersonalUpdate {
  middle_name?: string;
  gender?: string;
  date_of_birth?: string;
  phone_number?: string;
  alternative_phone?: string;
}

export interface StaffEmergencyContactUpdate {
  contact_name?: string;
  relationship_to_staff?: string;
  phone_number?: string;
  alternative_phone?: string;
  address?: string;
}

export interface StaffQualificationPayload {
  qualification: string;
  field_of_study: string;
  institution: string;
  year_obtained: number;
}

export const getStaffProfile = () =>
  apiFetch("/staffs/profile", {
    method: "GET",
  });

export const updateStaffPersonalInformation = (
  payload: StaffProfilePersonalUpdate,
) =>
  apiFetch("/staffs/profile/personal", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

// PATCH /staffs/profile/emergency-contact
export const updateStaffEmergencyContact = (
  payload: StaffEmergencyContactUpdate,
) =>
  apiFetch("/staffs/profile/emergency-contact", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

// GET /staffs/profile/qualifications
export const getStaffQualifications = () =>
  apiFetch("/staffs/profile/qualifications", {
    method: "GET",
  });

// POST /staffs/profile/qualifications
export const addStaffQualification = (payload: StaffQualificationPayload) =>
  apiFetch("/staffs/profile/qualifications", {
    method: "POST",
    body: JSON.stringify(payload),
  });

// PATCH /staffs/profile/qualifications/{qualification_id}
export const updateStaffQualification = (
  qualificationId: string,
  payload: Partial<StaffQualificationPayload>,
) =>
  apiFetch(
    `/staffs/profile/qualifications/${encodeURIComponent(qualificationId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );

// DELETE /staffs/profile/qualifications/{qualification_id}
export const deleteStaffQualification = (qualificationId: string) =>
  apiFetch(
    `/staffs/profile/qualifications/${encodeURIComponent(qualificationId)}`,
    {
      method: "DELETE",
    },
  );
// Verify staff invitation email
export const verifyStaffEmail = (token: string) =>
  apiFetch("/auth/staff/verify-email", {
    method: "POST",
    auth: false,
    body: JSON.stringify({ token }),
  });

// Set password after email verification
export const setStaffPassword = (
  token: string,
  newPassword: string,
  confirmPassword: string,
) =>
  apiFetch("/auth/staff/set-password", {
    method: "POST",
    auth: false,
    body: JSON.stringify({
      token,
      new_password: newPassword,
      confirm_password: confirmPassword,
    }),
  });
