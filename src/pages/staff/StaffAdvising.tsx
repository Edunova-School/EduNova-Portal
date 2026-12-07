
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  GraduationCap,
  AlertTriangle,
  ChevronDown,
  Filter,
  Eye,
  X,
  BookOpen,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Plus,
  FileText,
  Mail,
  Loader2,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";

import {
  getStaffDashboard,
  assignAcademicAdviser,
  getAdvisingAssignmentAdvisees,
  getAdvisingAssignmentDashboard,
  getAdviseeDetails,
} from "../../lib/api";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type AcademicStatus =
  | "Good Standing"
  | "Needs Attention"
  | "At Risk"
  | "Not Assessed";

interface StaffInfo {
  id: string;
  full_name: string;
  staff_number: string;
  email: string;
}

interface AcademicSession {
  id: string;
  name: string;
}

interface Advisee {
  studentId: string;
  matricNumber: string;
  fullName: string;
  academicLevel: number | string;
  status: string;
  cgpa: number | null;
  academicStanding: string;
}

interface Pagination {
  page: number;
  pages: number;
  per_page: number;
  total: number;
}

interface DashboardStats {
  totalAdvisees: number;
  goodStanding: number;
  needsAttention: number;
  atRisk: number;
  notAssessed: number;
}

interface StudentProfile {
  student: {
    student_id: string;
    matric_number: string;
    full_name: string;
    academic_level: number;
    status: string;
  };
  academic_performance: {
    cgpa?: number | null;
    academic_standing?: string;
    summary?: Record<string, unknown>;
    advising_metrics?: Record<string, unknown>;
    academic_history?: Record<string, unknown>[];
  };
  advising_assignment: {
    assignment_id: string;
    academic_session_id: string;
    academic_level: number;
  };
}

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getData = (response: any) => response?.data ?? response ?? {};

const getStatusLabel = (status?: string): AcademicStatus => {
  const normalized = String(status ?? "")
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  switch (normalized) {
    case "GOOD_STANDING":
      return "Good Standing";

    case "NEEDS_ATTENTION":
      return "Needs Attention";

    case "AT_RISK":
      return "At Risk";

    case "NOT_ASSESSED":
    case "":
      return "Not Assessed";

    default:
      return "Not Assessed";
  }
};

const statusStyles: Record<AcademicStatus, string> = {
  "Good Standing": "bg-green-50 text-green-700",
  "Needs Attention": "bg-amber-50 text-amber-700",
  "At Risk": "bg-red-50 text-red-700",
  "Not Assessed": "bg-slate-100 text-slate-600",
};

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const formatStanding = (status?: string) =>
  getStatusLabel(status);

const findAssignmentId = (value: any): string | null => {
  if (!value || typeof value !== "object") return null;

  const possibleKeys = [
    "assignment_id",
    "id",
  ];

  for (const key of possibleKeys) {
    if (
      typeof value[key] === "string" &&
      key === "assignment_id"
    ) {
      return value[key];
    }
  }

  if (value.assignment && typeof value.assignment === "object") {
    const nested = findAssignmentId(value.assignment);
    if (nested) return nested;
  }

  if (value.data && typeof value.data === "object") {
    const nested = findAssignmentId(value.data);
    if (nested) return nested;
  }

  return null;
};

const mapAdvisee = (item: any): Advisee => {
  const student = item?.student ?? item ?? {};
  const performance = item?.academic_performance ?? item?.performance ?? {};

  return {
    studentId: String(
      student.student_id ??
      student.id ??
      item.student_id ??
      ""
    ),
    matricNumber: String(
      student.matric_number ??
      item.matric_number ??
      "Not available"
    ),
    fullName: String(
      student.full_name ??
      item.full_name ??
      [student.first_name, student.last_name]
        .filter(Boolean)
        .join(" ") ??
      "Unnamed student"
    ),
    academicLevel:
      student.academic_level ??
      item.academic_level ??
      "Not available",
    status: String(student.status ?? item.status ?? "UNKNOWN"),
    cgpa:
      typeof performance.cgpa === "number"
        ? performance.cgpa
        : typeof item.cgpa === "number"
          ? item.cgpa
          : null,
    academicStanding: String(
      performance.academic_standing ??
      item.academic_standing ??
      item.academic_status ??
      ""
    ),
  };
};

const extractAdvisees = (response: any): Advisee[] => {
  const data = getData(response);

  const possibleLists = [
    data?.advisees?.items,
    data?.directory?.items,
    data?.items,
    data?.advisees,
    data?.students,
  ];

  const list = possibleLists.find(Array.isArray);

  return (list ?? []).map(mapAdvisee);
};

const extractPagination = (response: any): Pagination => {
  const data = getData(response);

  const pagination =
    data?.advisees?.pagination ??
    data?.directory?.pagination ??
    data?.pagination ??
    {};

  return {
    page: Number(pagination.page ?? 1),
    pages: Number(pagination.pages ?? 1),
    per_page: Number(pagination.per_page ?? 10),
    total: Number(pagination.total ?? 0),
  };
};

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function StaffAdvising() {
  const [staff, setStaff] = useState<StaffInfo | null>(null);
  const [session, setSession] = useState<AcademicSession | null>(null);

  const [assignmentId, setAssignmentId] = useState<string | null>(null);

  const [academicLevel, setAcademicLevel] = useState("200");

  const [advisees, setAdvisees] = useState<Advisee[]>([]);
  const [dashboard, setDashboard] = useState<DashboardStats>({
    totalAdvisees: 0,
    goodStanding: 0,
    needsAttention: 0,
    atRisk: 0,
    notAssessed: 0,
  });

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pages: 1,
    per_page: 10,
    total: 0,
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [selectedLevel, setSelectedLevel] = useState("All Levels");

  const [selectedAdvisee, setSelectedAdvisee] =
    useState<StudentProfile | null>(null);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingAdvisees, setLoadingAdvisees] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [creatingAssignment, setCreatingAssignment] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // --------------------------------------------------
  // LOAD STAFF AND CURRENT SESSION
  // --------------------------------------------------

  useEffect(() => {
    const loadInitialData = async () => {
      setLoadingInitial(true);
      setError("");

      try {
        const response = await getStaffDashboard();
        const data = getData(response);

        if (!data?.staff?.id) {
          throw new Error(
            "The staff profile could not be retrieved."
          );
        }

        setStaff({
          id: data.staff.id,
          full_name: data.staff.full_name,
          staff_number: data.staff.staff_number,
          email: data.staff.email,
        });

        if (data.academic_session?.id) {
          setSession({
            id: data.academic_session.id,
            name: data.academic_session.name,
          });
        } else {
          setSession(null);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load staff information."
        );
      } finally {
        setLoadingInitial(false);
      }
    };

    loadInitialData();
  }, []);

  // --------------------------------------------------
  // LOAD ADVISEE DASHBOARD
  // --------------------------------------------------

  const loadAssignmentDashboard = useCallback(
    async (id: string) => {
      try {
        const response = await getAdvisingAssignmentDashboard(id);
        const data = getData(response);

        console.log("ADVISING DASHBOARD RESPONSE:", response);

        const source =
          data?.dashboard ??
          data?.summary ??
          data;

        setDashboard({
          totalAdvisees: Number(
            source.total_advisees ??
            source.total_students ??
            0
          ),
          goodStanding: Number(
            source.good_standing ??
            source.good_standing_count ??
            0
          ),
          needsAttention: Number(
            source.needs_attention ??
            source.needs_attention_count ??
            0
          ),
          atRisk: Number(
            source.at_risk ??
            source.at_risk_count ??
            0
          ),
          notAssessed: Number(
            source.not_assessed ??
            source.not_assessed_count ??
            0
          ),
        });
      } catch (err) {
        console.error("ADVISING DASHBOARD ERROR:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load advising dashboard."
        );
      }
    },
    []
  );

  // --------------------------------------------------
  // LOAD ADVISEES
  // --------------------------------------------------

  const loadAdvisees = useCallback(
    async (
      id: string,
      page = 1,
      search = searchTerm
    ) => {
      setLoadingAdvisees(true);
      setError("");

      try {
        const response = await getAdvisingAssignmentAdvisees(
          id,
          page,
          10,
          search
        );

        console.log("ADVISING ADVISEES RESPONSE:", response);

        const students = extractAdvisees(response);
        const pageInfo = extractPagination(response);

        setAdvisees(students);
        setPagination(pageInfo);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to retrieve advisees."
        );
      } finally {
        setLoadingAdvisees(false);
      }
    },
    [searchTerm]
  );

  // --------------------------------------------------
  // CREATE ADVISING ASSIGNMENT
  // --------------------------------------------------

  const handleCreateAssignment = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!staff?.id || !session?.id) {
      setError("Staff information or academic session is unavailable.");
      return;
    }

    const level = Number(academicLevel);

    if (!Number.isInteger(level) || level <= 0) {
      setError("Please select a valid academic level.");
      return;
    }

    setCreatingAssignment(true);
    setError("");
    setNotice("");

    try {
      const response = await assignAcademicAdviser({
        staff_id: staff.id,
        academic_level: level,
        academic_session_id: session.id,
      });

      console.log("ACADEMIC ADVISING ASSIGNMENT RESPONSE:", response);

      const newAssignmentId = findAssignmentId(response);

      if (!newAssignmentId) {
        console.warn(
          "The assignment response did not contain a recognisable assignment ID.",
          response
        );

        setNotice(
          "The assignment request was successful, but the response did not expose an assignment ID. Check the console response."
        );

        return;
      }

      setAssignmentId(newAssignmentId);
      setNotice("Academic adviser assignment created successfully.");

      setSearchTerm("");
      setSelectedLevel("All Levels");
      setSelectedStatus("All Status");

      await Promise.all([
        loadAdvisees(newAssignmentId, 1, ""),
        loadAssignmentDashboard(newAssignmentId),
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create the academic advising assignment."
      );
    } finally {
      setCreatingAssignment(false);
    }
  };

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  useEffect(() => {
    if (!assignmentId) return;

    const timeout = window.setTimeout(() => {
      loadAdvisees(assignmentId, 1, searchTerm);
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [searchTerm, assignmentId, loadAdvisees]);

  // --------------------------------------------------
  // STUDENT PROFILE
  // --------------------------------------------------

  const openStudentProfile = async (studentId: string) => {
    if (!assignmentId) return;

    setLoadingProfile(true);
    setSelectedAdvisee(null);
    setError("");

    try {
      const response = await getAdviseeDetails(
        assignmentId,
        studentId
      );

      console.log("ADVISEE PROFILE RESPONSE:", response);

      const data = getData(response);

      setSelectedAdvisee(data as StudentProfile);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load student profile."
      );
    } finally {
      setLoadingProfile(false);
    }
  };

  // --------------------------------------------------
  // EXPORT
  // --------------------------------------------------

  const exportAdvisees = () => {
    const headers = [
      "Full Name",
      "Matric Number",
      "Academic Level",
      "Student Status",
      "CGPA",
      "Academic Standing",
    ];

    const rows = filteredAdvisees.map((student) => [
      student.fullName,
      student.matricNumber,
      student.academicLevel,
      student.status,
      student.cgpa ?? "Not available",
      formatStanding(student.academicStanding),
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "edunova_advisees.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  // --------------------------------------------------
  // FILTERING
  // --------------------------------------------------

  const levels = useMemo(
    () => [
      ...new Set(
        advisees.map((student) => String(student.academicLevel))
      ),
    ],
    [advisees]
  );

  const filteredAdvisees = useMemo(() => {
    return advisees.filter((student) => {
      const matchesLevel =
        selectedLevel === "All Levels" ||
        String(student.academicLevel) === selectedLevel;

      const matchesStatus =
        selectedStatus === "All Status" ||
        formatStanding(student.academicStanding) === selectedStatus;

      return matchesLevel && matchesStatus;
    });
  }, [advisees, selectedLevel, selectedStatus]);

  const hasAssignment = Boolean(assignmentId);

  // --------------------------------------------------
  // LOADING STATE
  // --------------------------------------------------

  if (loadingInitial) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-blue-800" size={32} />
          <p className="mt-3 text-sm text-slate-500">
            Loading academic advising...
          </p>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <main className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADING */}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Academic Advising
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage academic advising assignments and monitor student progress.
            </p>
          </div>

          {hasAssignment && (
            <button
              onClick={() => {
                loadAdvisees(assignmentId!, 1);
                loadAssignmentDashboard(assignmentId!);
              }}
              disabled={loadingAdvisees}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loadingAdvisees ? "animate-spin" : ""}
              />
              Refresh
            </button>
          )}
        </div>

        {/* ERROR */}

        {error && (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* NOTICE */}

        {notice && (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={17} />
              {notice}
            </span>
            <button
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* STAFF INFORMATION */}

        {staff && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Logged-in Adviser
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  {staff.full_name}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {staff.staff_number} · {staff.email}
                </p>
              </div>

              <div className="rounded-lg bg-blue-50 px-4 py-3">
                <p className="text-xs text-blue-600">
                  Current Academic Session
                </p>
                <p className="mt-1 font-semibold text-blue-900">
                  {session?.name ?? "Not available"}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ASSIGNMENT CREATION */}

        {!hasAssignment && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-start gap-3">
              <div className="rounded-lg bg-blue-50 p-3 text-blue-800">
                <GraduationCap size={22} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Create Advising Assignment
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Select an academic level to assign yourself as its academic adviser for the current session.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleCreateAssignment}
              className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2"
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Academic Level
                </label>

                <div className="relative">
                  <select
                    value={academicLevel}
                    onChange={(event) => setAcademicLevel(event.target.value)}
                    required
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-3 pr-9 text-sm text-slate-700 outline-none focus:border-blue-700"
                  >
                    {[100, 200, 300, 400, 500, 600].map((level) => (
                      <option key={level} value={level}>
                        {level} Level
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  creatingAssignment ||
                  !staff?.id ||
                  !session?.id
                }
                className="flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creatingAssignment ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Creating Assignment...
                  </>
                ) : (
                  <>
                    <Plus size={17} />
                    Create Assignment
                  </>
                )}
              </button>
            </form>

            {!session && (
              <p className="mt-3 text-sm text-red-600">
                An active academic session was not returned by the staff dashboard.
              </p>
            )}
          </section>
        )}

        {/* ASSIGNMENT DASHBOARD */}

        {hasAssignment && (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">

              {[
                {
                  label: "Total Advisees",
                  value: dashboard.totalAdvisees,
                  description: "Students assigned to you",
                  icon: Users,
                  color: "text-blue-800",
                  bg: "bg-blue-50",
                },
                {
                  label: "Good Standing",
                  value: dashboard.goodStanding,
                  description: "Students progressing well",
                  icon: CheckCircle2,
                  color: "text-green-700",
                  bg: "bg-green-50",
                },
                {
                  label: "Needs Attention",
                  value: dashboard.needsAttention,
                  description: "Students requiring monitoring",
                  icon: AlertTriangle,
                  color: "text-amber-700",
                  bg: "bg-amber-50",
                },
                {
                  label: "At Risk",
                  value: dashboard.atRisk,
                  description: "Students requiring intervention",
                  icon: TrendingDown,
                  color: "text-red-700",
                  bg: "bg-red-50",
                },
                {
                  label: "Not Assessed",
                  value: dashboard.notAssessed,
                  description: "Students without assessment",
                  icon: GraduationCap,
                  color: "text-slate-600",
                  bg: "bg-slate-100",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-500">
                          {item.label}
                        </p>
                        <h3 className={`mt-2 text-2xl font-bold ${item.color}`}>
                          {item.value}
                        </h3>
                      </div>

                      <div className={`rounded-lg p-3 ${item.bg} ${item.color}`}>
                        <Icon size={21} />
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-slate-400">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </section>

            {/* AT RISK NOTICE */}

            {dashboard.atRisk > 0 && (
              <section className="flex flex-col justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-white p-2 text-red-600">
                    <AlertTriangle size={20} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-red-900">
                      Academic attention required
                    </h3>
                    <p className="mt-1 text-sm text-red-700">
                      {dashboard.atRisk} students are flagged as at risk.
                      Review their academic records and arrange appropriate support.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedStatus("At Risk")}
                  className="flex shrink-0 items-center gap-2 text-sm font-semibold text-red-800 hover:text-red-950"
                >
                  View students
                  <ArrowUpRight size={16} />
                </button>
              </section>
            )}

            {/* ADVISEE DIRECTORY */}

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-bold text-slate-900">
                    Advisee Directory
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Academic performance and student information.
                  </p>
                </div>

                <button
                  onClick={exportAdvisees}
                  disabled={!filteredAdvisees.length}
                  className="flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FileText size={17} />
                  Export Advisees
                </button>
              </div>

              {/* FILTERS */}

              <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-600">
                    Search Student
                  </label>

                  <div className="relative">
                    <Search
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="Name or matric number..."
                      className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-600">
                    Academic Level
                  </label>

                  <div className="relative">
                    <select
                      value={selectedLevel}
                      onChange={(event) => setSelectedLevel(event.target.value)}
                      className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-3 pr-9 text-sm text-slate-700 outline-none focus:border-blue-700"
                    >
                      <option>All Levels</option>
                      {levels.map((level) => (
                        <option key={level} value={level}>
                          {level} Level
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      size={16}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-600">
                    Academic Standing
                  </label>

                  <div className="relative">
                    <select
                      value={selectedStatus}
                      onChange={(event) => setSelectedStatus(event.target.value)}
                      className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-3 pr-9 text-sm text-slate-700 outline-none focus:border-blue-700"
                    >
                      <option>All Status</option>
                      <option>Good Standing</option>
                      <option>Needs Attention</option>
                      <option>At Risk</option>
                      <option>Not Assessed</option>
                    </select>

                    <ChevronDown
                      size={16}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* TABLE */}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Student</th>
                      <th className="px-4 py-4 font-semibold">Level</th>
                      <th className="px-4 py-4 text-center font-semibold">CGPA</th>
                      <th className="px-4 py-4 font-semibold">Student Status</th>
                      <th className="px-4 py-4 font-semibold">Academic Standing</th>
                      <th className="px-5 py-4 text-center font-semibold">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {loadingAdvisees ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-14 text-center">
                          <Loader2
                            size={26}
                            className="mx-auto animate-spin text-blue-800"
                          />
                          <p className="mt-3 text-sm text-slate-500">
                            Loading advisees...
                          </p>
                        </td>
                      </tr>
                    ) : (
                      <>
                        {filteredAdvisees.map((student) => {
                          const standing = formatStanding(
                            student.academicStanding
                          );

                          return (
                            <tr
                              key={student.studentId}
                              className="transition hover:bg-slate-50/80"
                            >
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-800">
                                    {getInitials(student.fullName)}
                                  </div>

                                  <div>
                                    <p className="font-semibold text-slate-800">
                                      {student.fullName}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-400">
                                      {student.matricNumber}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-4 text-slate-600">
                                {student.academicLevel}
                              </td>

                              <td className="px-4 py-4 text-center font-bold text-slate-800">
                                {student.cgpa !== null
                                  ? student.cgpa.toFixed(2)
                                  : "—"}
                              </td>

                              <td className="px-4 py-4 text-slate-600">
                                {student.status}
                              </td>

                              <td className="px-4 py-4">
                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[standing]}`}
                                >
                                  {standing}
                                </span>
                              </td>

                              <td className="px-5 py-4 text-center">
                                <button
                                  onClick={() =>
                                    openStudentProfile(student.studentId)
                                  }
                                  disabled={!student.studentId}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-blue-800 transition hover:border-blue-200 hover:bg-blue-50 disabled:opacity-50"
                                >
                                  <Eye size={14} />
                                  View
                                </button>
                              </td>
                            </tr>
                          );
                        })}

                        {!filteredAdvisees.length && (
                          <tr>
                            <td colSpan={6} className="px-5 py-14 text-center">
                              <Users
                                size={30}
                                className="mx-auto mb-3 text-slate-300"
                              />
                              <p className="font-semibold text-slate-700">
                                No advisees found
                              </p>
                              <p className="mt-1 text-sm text-slate-400">
                                Try changing your search or filters.
                              </p>
                            </td>
                          </tr>
                        )}
                      </>
                    )}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION */}

              <div className="mt-4 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                <p className="text-sm text-slate-500">
                  Showing {advisees.length} records · {pagination.total} total advisees
                </p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      loadAdvisees(assignmentId!, pagination.page - 1)
                    }
                    disabled={
                      loadingAdvisees ||
                      pagination.page <= 1
                    }
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <span className="px-2 text-sm text-slate-500">
                    Page {pagination.page} of {pagination.pages}
                  </span>

                  <button
                    onClick={() =>
                      loadAdvisees(assignmentId!, pagination.page + 1)
                    }
                    disabled={
                      loadingAdvisees ||
                      pagination.page >= pagination.pages
                    }
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {/* STUDENT PROFILE LOADING */}

        {loadingProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="rounded-xl bg-white p-6 text-center shadow-xl">
              <Loader2
                size={30}
                className="mx-auto animate-spin text-blue-800"
              />
              <p className="mt-3 text-sm text-slate-600">
                Loading student profile...
              </p>
            </div>
          </div>
        )}

        {/* STUDENT PROFILE MODAL */}

        {selectedAdvisee && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
            onClick={() => setSelectedAdvisee(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="advising-profile-title"
              onClick={(event) => event.stopPropagation()}
              className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                <div>
                  <h2
                    id="advising-profile-title"
                    className="text-lg font-bold text-slate-900"
                  >
                    Student Advising Profile
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Academic information and performance.
                  </p>
                </div>

                <button
                  onClick={() => setSelectedAdvisee(null)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                  aria-label="Close profile"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6 p-6">
                <div className="flex flex-col gap-4 rounded-xl bg-slate-50 p-5 sm:flex-row sm:items-center">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-900">
                    {getInitials(
                      selectedAdvisee.student?.full_name ?? ""
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-xl font-bold text-slate-900">
                      {selectedAdvisee.student?.full_name ?? "Student"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {selectedAdvisee.student?.matric_number ?? "No matric number"}
                    </p>

                    <span
                      className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                        statusStyles[
                          formatStanding(
                            selectedAdvisee.academic_performance?.academic_standing
                          )
                        ]
                      }`}
                    >
                      {formatStanding(
                        selectedAdvisee.academic_performance?.academic_standing
                      )}
                    </span>
                  </div>
                </div>

                <section>
                  <h4 className="mb-3 text-sm font-bold text-slate-900">
                    Academic Performance
                  </h4>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-100 p-4">
                      <p className="text-xs text-slate-400">Current CGPA</p>
                      <p className="mt-2 text-2xl font-bold text-slate-800">
                        {typeof selectedAdvisee.academic_performance?.cgpa === "number"
                          ? selectedAdvisee.academic_performance.cgpa.toFixed(2)
                          : "Not available"}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-100 p-4">
                      <p className="text-xs text-slate-400">Academic Standing</p>
                      <p className="mt-2 font-semibold text-slate-800">
                        {formatStanding(
                          selectedAdvisee.academic_performance?.academic_standing
                        )}
                      </p>
                    </div>
                  </div>
                </section>

                <section>
                  <h4 className="mb-3 text-sm font-bold text-slate-900">
                    Student Information
                  </h4>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <BookOpen
                        size={17}
                        className="mt-0.5 text-slate-400"
                      />
                      <div>
                        <p className="text-xs text-slate-400">Academic Level</p>
                        <p className="mt-1 text-sm font-medium text-slate-700">
                          {selectedAdvisee.student?.academic_level ?? "Not available"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <GraduationCap
                        size={17}
                        className="mt-0.5 text-slate-400"
                      />
                      <div>
                        <p className="text-xs text-slate-400">Student Status</p>
                        <p className="mt-1 text-sm font-medium text-slate-700">
                          {selectedAdvisee.student?.status ?? "Not available"}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                <section>
                  <h4 className="mb-3 text-sm font-bold text-slate-900">
                    Academic History
                  </h4>

                  {Array.isArray(
                    selectedAdvisee.academic_performance?.academic_history
                  ) &&
                  selectedAdvisee.academic_performance.academic_history.length > 0 ? (
                    <div className="overflow-x-auto rounded-lg border border-slate-100">
                      <pre className="max-h-72 overflow-auto p-4 text-xs text-slate-600">
                        {JSON.stringify(
                          selectedAdvisee.academic_performance.academic_history,
                          null,
                          2
                        )}
                      </pre>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center">
                      <BookOpen
                        size={24}
                        className="mx-auto mb-2 text-slate-300"
                      />
                      <p className="text-sm text-slate-500">
                        No academic history was returned.
                      </p>
                    </div>
                  )}
                </section>

                <section>
                  <h4 className="mb-3 text-sm font-bold text-slate-900">
                    Advising Metrics
                  </h4>

                  <pre className="max-h-72 overflow-auto rounded-lg border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600">
                    {JSON.stringify(
                      selectedAdvisee.academic_performance?.advising_metrics ?? {},
                      null,
                      2
                    )}
                  </pre>
                </section>

                <section>
                  <h4 className="mb-3 text-sm font-bold text-slate-900">
                    Academic Summary
                  </h4>

                  <pre className="max-h-72 overflow-auto rounded-lg border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600">
                    {JSON.stringify(
                      selectedAdvisee.academic_performance?.summary ?? {},
                      null,
                      2
                    )}
                  </pre>
                </section>

                <div className="flex justify-end border-t border-slate-100 pt-5">
                  <button
                    onClick={() => setSelectedAdvisee(null)}
                    className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                  >
                    Close Profile
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <footer className="pb-4 pt-2 text-center text-xs text-slate-400">
          EduNova Staff Portal © {new Date().getFullYear()}. All rights reserved.
        </footer>
      </div>
    </main>
  );
}
