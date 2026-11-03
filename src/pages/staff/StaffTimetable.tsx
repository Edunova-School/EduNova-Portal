
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getStaffCourses, getStaffTimetable } from "../../lib/api";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  BookOpen,
  Users,
  CalendarCheck,
} from "lucide-react";
type Day =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday";

interface ClassSession {
  id: string | number;
  courseCode: string;
  courseTitle: string;
  day: Day;
  start: string;
  end: string;
  venue: string;
  students: number;
  type: string;
}

interface TimetableSummary {
  courses: number;
  scheduled_classes: number;
  student_seats: number;
  teaching_hours: number;
}

interface TimetableResponse {
  academic_session?: string;
  academic_session_id?: string;
  semester?: string;
  semester_id?: string;
  sessions?: Record<string, any>[];
  summary?: TimetableSummary;
  weekly_schedule?: Record<string, Record<string, any>[]>;
}

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const days: Day[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

const timeSlots = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
];

const dayKeyMap: Record<string, Day> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getMinutes = (time: string) => {
  if (!time) return 0;

  const [hours, minutes] = time.split(":").map(Number);

  return (hours || 0) * 60 + (minutes || 0);
};

const formatTime = (time: string) => {
  if (!time) return "--";

  const [hours, minutes] = time.split(":").map(Number);

  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;

  return `${hour}:${String(minutes || 0).padStart(2, "0")} ${suffix}`;
};

const getValue = (
  object: Record<string, any>,
  keys: string[],
  fallback: any = "",
) => {
  for (const key of keys) {
    const value = object?.[key];

    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return fallback;
};

const getClassType = (value: unknown): string => {
  if (!value) return "Class";

  const normalized = String(value).toLowerCase();

  if (
    normalized.includes("practical") ||
    normalized.includes("laboratory") ||
    normalized.includes("lab")
  ) {
    return "Practical";
  }

  if (normalized.includes("lecture")) {
    return "Lecture";
  }

  return String(value);
};

const typeStyles: Record<string, string> = {
  Lecture: "border-blue-700 bg-blue-50 text-blue-950",
  Practical: "border-emerald-600 bg-emerald-50 text-emerald-950",
  Class: "border-slate-500 bg-slate-50 text-slate-900",
};

const getTypeStyle = (type: string) =>
  typeStyles[type] ?? typeStyles.Class;

// Convert the backend timetable into the format used by the UI.
const normalizeSession = (
  session: Record<string, any>,
  day: Day,
  index: number,
): ClassSession | null => {
  const course =
    typeof session.course === "object" && session.course !== null
      ? session.course
      : {};

  const courseCode = String(
    getValue(session, ["course_code", "courseCode", "code"],
      getValue(course, ["course_code", "code"], "")),
  );

  const courseTitle = String(
    getValue(
      session,
      ["course_title", "course_name", "courseTitle", "title"],
      getValue(course, ["course_title", "title", "name"], ""),
    ),
  );

  const start = String(
    getValue(session, [
      "start_time",
      "start",
      "starts_at",
      "time_start",
    ]),
  );

  const end = String(
    getValue(session, [
      "end_time",
      "end",
      "ends_at",
      "time_end",
    ]),
  );

  // A session without its time cannot be placed accurately on the calendar.
  if (!start || !end) return null;

  return {
    id: getValue(session, ["id", "session_id"], `${day}-${index}`),
    courseCode,
    courseTitle,
    day,
    start,
    end,
    venue: String(
      getValue(
        session,
        ["venue", "venue_name", "location", "classroom"],
        "",
      ),
    ),
    students: Number(
      getValue(
        session,
        ["student_count", "students", "enrolled_students", "student_seats"],
        0,
      ),
    ),
    type: getClassType(
      getValue(session, ["type", "class_type", "session_type"], ""),
    ),
  };
};

// Extract sessions from weekly_schedule.
// The backend currently returns an array for each day.
const getTimetableSessions = (
  timetable: TimetableResponse | undefined,
): ClassSession[] => {
  if (!timetable) return [];

  const schedule = timetable.weekly_schedule;

  if (schedule && typeof schedule === "object") {
    return Object.entries(schedule).flatMap(([dayKey, daySessions]) => {
      const day = dayKeyMap[dayKey.toUpperCase()];

      if (!day || !Array.isArray(daySessions)) return [];

      return daySessions
        .map((session, index) =>
          normalizeSession(session, day, index),
        )
        .filter((session): session is ClassSession => session !== null);
    });
  }

  // Fallback in case the backend supplies sessions without weekly_schedule.
  if (Array.isArray(timetable.sessions)) {
    return timetable.sessions
      .map((session, index) => {
        const dayValue = String(
          getValue(session, ["day", "day_of_week"], ""),
        ).toUpperCase();

        const day = dayKeyMap[dayValue];

        if (!day) return null;

        return normalizeSession(session, day, index);
      })
      .filter((session): session is ClassSession => session !== null);
  }

  return [];
};

// --------------------------------------------------
// COMPONENTS
// --------------------------------------------------

function StatCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: typeof CalendarDays;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {description}
          </p>
        </div>

        <div className="rounded-lg bg-blue-50 p-3 text-blue-900">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function ClassCard({ session }: { session: ClassSession }) {
  return (
    <div
      className={`rounded-lg border-l-4 p-3 ${getTypeStyle(session.type)}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold">
          {session.courseCode || "Course"}
        </span>

        <span className="rounded-full bg-white/80 px-2 py-1 text-[10px] font-semibold">
          {session.type}
        </span>
      </div>

      <p className="mt-2 text-sm font-bold">
        {session.courseTitle || "Untitled course"}
      </p>

      <p className="mt-2 flex items-center gap-1.5 text-xs opacity-80">
        <Clock3 size={13} />
        {formatTime(session.start)} – {formatTime(session.end)}
      </p>

      {session.venue && (
        <p className="mt-1 flex items-start gap-1.5 text-xs opacity-80">
          <MapPin size={13} className="mt-0.5 shrink-0" />
          <span>{session.venue}</span>
        </p>
      )}

      <p className="mt-1 flex items-center gap-1.5 text-xs opacity-80">
        <Users size={13} />
        {session.students} students
      </p>
    </div>
  );
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function StaffTimetable() {
  const [selectedDay, setSelectedDay] = useState<Day | "All">("All");
  const [selectedType, setSelectedType] = useState("All");
  const [weekOffset, setWeekOffset] = useState(0);

  // Get the staff's academic sessions and semesters.
  const {
    data: coursesData,
    isLoading: coursesLoading,
    error: coursesError,
  } = useQuery({
    queryKey: ["staff-courses"],
    queryFn: async () => {
      const response = await getStaffCourses();

      return (response as any)?.data ?? response;
    },
  });

  // Use the selected semester, or First Semester if none is selected.
  const semesterId =
    coursesData?.selected_semester_id ??
    coursesData?.semesters?.[0]?.id;

  // Fetch timetable for the selected semester.
  const {
    data: timetableData,
    isLoading: timetableLoading,
    error: timetableError,
  } = useQuery({
    queryKey: ["staff-timetable", semesterId],
    queryFn: async () => {
      const response = await getStaffTimetable(semesterId as string);

      return (response as any)?.data ?? response;
    },
    enabled: Boolean(semesterId),
  });

  const timetable = timetableData as TimetableResponse | undefined;

  // Convert backend timetable sessions into UI sessions.
  const sessions = useMemo(
    () => getTimetableSessions(timetable),
    [timetable],
  );

  // Apply the selected filters.
  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      const matchesDay =
        selectedDay === "All" || session.day === selectedDay;

      const matchesType =
        selectedType === "All" || session.type === selectedType;

      return matchesDay && matchesType;
    });
  }, [sessions, selectedDay, selectedType]);

  // Use backend summary values when no filters are active.
  const summary = timetable?.summary;

  const hasActiveFilters =
    selectedDay !== "All" || selectedType !== "All";

  const totalStudents = hasActiveFilters
    ? filteredSessions.reduce(
        (total, session) => total + session.students,
        0,
      )
    : Number(summary?.student_seats ?? 0);

  const totalHours = hasActiveFilters
    ? filteredSessions.reduce((total, session) => {
        return (
          total +
          (getMinutes(session.end) - getMinutes(session.start)) / 60
        );
      }, 0)
    : Number(summary?.teaching_hours ?? 0);

  const scheduledClasses = hasActiveFilters
    ? filteredSessions.length
    : Number(summary?.scheduled_classes ?? 0);

  const totalCourses = hasActiveFilters
    ? new Set(
        filteredSessions
          .map((session) => session.courseCode)
          .filter(Boolean),
      ).size
    : Number(summary?.courses ?? 0);

  // --------------------------------------------------
  // WEEK NAVIGATION
  // --------------------------------------------------

  const weekStart = useMemo(() => {
    const today = new Date();
    const monday = new Date(today);

    monday.setHours(0, 0, 0, 0);

    const day = monday.getDay();

    monday.setDate(
      monday.getDate() -
        (day === 0 ? 6 : day - 1) +
        weekOffset * 7,
    );

    return monday;
  }, [weekOffset]);

  const weekDates = useMemo(() => {
    return days.map((_, index) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + index);

      return date;
    });
  }, [weekStart]);

  const dateRange = `${weekDates[0].toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  })} – ${weekDates[4].toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;

  const todayIndex = (() => {
    const today = new Date().getDay();

    return today >= 1 && today <= 5 ? today - 1 : -1;
  })();

  const upcomingSessions = [...filteredSessions].sort((a, b) => {
    const dayA = days.indexOf(a.day);
    const dayB = days.indexOf(b.day);

    if (dayA !== dayB) return dayA - dayB;

    return a.start.localeCompare(b.start);
  });

  // --------------------------------------------------
  // LOADING AND ERROR STATES
  // --------------------------------------------------

  if (coursesLoading || (semesterId && timetableLoading)) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-900" />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Loading your timetable...
          </p>
        </div>
      </main>
    );
  }

  if (coursesError || timetableError || !semesterId) {
    const errorMessage =
      (coursesError as Error)?.message ||
      (timetableError as Error)?.message ||
      "No academic semester is currently available.";

    return (
      <main className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-md text-center">
          <CalendarDays
            size={36}
            className="mx-auto text-slate-400"
          />

          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Unable to load timetable
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {errorMessage}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <div>
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">

          {/* ACADEMIC SESSION INFORMATION */}

          <div className="mb-6">
            <p className="text-sm text-slate-500">
              {timetable?.academic_session || "Academic session"}
              {timetable?.semester
                ? ` · ${timetable.semester}`
                : ""}
            </p>
          </div>

          {/* STATISTICS */}

          <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Scheduled Classes"
              value={scheduledClasses}
              description={
                hasActiveFilters
                  ? "Matching your filters"
                  : "Total scheduled classes"
              }
              icon={CalendarCheck}
            />

            <StatCard
              label="Teaching Hours"
              value={Number(totalHours.toFixed(2))}
              description="Total scheduled duration"
              icon={Clock3}
            />

            <StatCard
              label="Student Seats"
              value={totalStudents}
              description="Across scheduled sessions"
              icon={Users}
            />

            <StatCard
              label="Courses"
              value={totalCourses}
              description="Courses on your timetable"
              icon={BookOpen}
            />
          </section>

          {/* FILTERS AND WEEK NAVIGATION */}

          <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="font-bold text-slate-900">
                  Weekly Schedule
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {dateRange}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setWeekOffset((offset) => offset - 1)
                  }
                  aria-label="Previous week"
                  className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  type="button"
                  onClick={() => setWeekOffset(0)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
                >
                  This week
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setWeekOffset((offset) => offset + 1)
                  }
                  aria-label="Next week"
                  className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <div className="flex-1">
                <label
                  htmlFor="timetable-day"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Filter by day
                </label>

                <select
                  id="timetable-day"
                  value={selectedDay}
                  onChange={(event) =>
                    setSelectedDay(
                      event.target.value as Day | "All",
                    )
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-900"
                >
                  <option value="All">All weekdays</option>

                  {days.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1">
                <label
                  htmlFor="timetable-type"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Filter by class type
                </label>

                <select
                  id="timetable-type"
                  value={selectedType}
                  onChange={(event) =>
                    setSelectedType(event.target.value)
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-900"
                >
                  <option value="All">All class types</option>
                  <option value="Lecture">Lecture</option>
                  <option value="Practical">Practical</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-700" />
                Lecture
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                Practical
              </span>
            </div>
          </section>

          {/* WEEKLY CALENDAR */}

          <section className="mb-8 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 p-5">
              <h2 className="font-bold">Weekly Overview</h2>

              <p className="mt-1 text-sm text-slate-500">
                Select a day above to focus on a specific day's classes.
              </p>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[900px]">
                <div className="grid grid-cols-[90px_repeat(5,minmax(0,1fr))] border-b border-slate-200 bg-slate-50">
                  <div className="p-3 text-xs font-semibold text-slate-500">
                    Time
                  </div>

                  {days.map((day, index) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setSelectedDay((current) =>
                          current === day ? "All" : day,
                        )
                      }
                      className={`border-l border-slate-200 p-3 text-left transition ${
                        selectedDay === day
                          ? "bg-blue-50"
                          : "hover:bg-slate-100"
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-600">
                        {day}
                      </p>

                      <p
                        className={`mt-1 text-lg font-bold ${
                          index === todayIndex && weekOffset === 0
                            ? "text-blue-900"
                            : "text-slate-900"
                        }`}
                      >
                        {weekDates[index].getDate()}
                      </p>
                    </button>
                  ))}
                </div>

                {timeSlots.slice(0, -1).map((time) => {
                  const slotStart = getMinutes(time);
                  const slotEnd = slotStart + 60;

                  return (
                    <div
                      key={time}
                      className="grid min-h-[92px] grid-cols-[90px_repeat(5,minmax(0,1fr))] border-b border-slate-100 last:border-b-0"
                    >
                      <div className="p-3 text-xs font-medium text-slate-500">
                        {formatTime(time)}
                      </div>

                      {days.map((day) => {
                        const daySessions = filteredSessions.filter(
                          (session) => {
                            const start = getMinutes(session.start);
                            const end = getMinutes(session.end);

                            return (
                              session.day === day &&
                              start < slotEnd &&
                              end > slotStart
                            );
                          },
                        );

                        return (
                          <div
                            key={`${day}-${time}`}
                            className="border-l border-slate-100 p-1.5"
                          >
                            {daySessions.map((session) => {
                              const startsHere =
                                getMinutes(session.start) >= slotStart &&
                                getMinutes(session.start) < slotEnd;

                              if (!startsHere) return null;

                              return (
                                <div
                                  key={session.id}
                                  className="mb-1"
                                >
                                  <ClassCard session={session} />
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SCHEDULED SESSIONS */}

          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-col justify-between gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-bold">Scheduled Sessions</h2>

                <p className="mt-1 text-sm text-slate-500">
                  A detailed list of your classes for the selected filters.
                </p>
              </div>

              <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                {upcomingSessions.length} sessions
              </span>
            </div>

            {upcomingSessions.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {upcomingSessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-4">
                      <div className="min-w-[72px] rounded-lg bg-slate-50 p-3 text-center">
                        <p className="text-xs font-semibold text-slate-500">
                          {session.day.slice(0, 3)}
                        </p>

                        <p className="mt-1 text-lg font-bold text-slate-900">
                          {formatTime(session.start).split(" ")[0]}
                        </p>

                        <p className="text-xs text-slate-500">
                          {formatTime(session.start).split(" ")[1]}
                        </p>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900">
                            {session.courseTitle || "Untitled course"}
                          </h3>

                          <span className="text-xs font-semibold text-blue-900">
                            {session.courseCode}
                          </span>
                        </div>

                        <p className="mt-1 text-sm text-slate-500">
                          {formatTime(session.start)} –{" "}
                          {formatTime(session.end)}
                        </p>

                        {session.venue && (
                          <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                            <MapPin size={15} />
                            {session.venue}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                      <span
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${getTypeStyle(session.type)}`}
                      >
                        {session.type}
                      </span>

                      <span className="flex items-center gap-1.5 text-sm text-slate-500">
                        <Users size={15} />
                        {session.students}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-5 py-12 text-center">
                <CalendarDays
                  size={30}
                  className="mx-auto text-slate-400"
                />

                <h3 className="mt-3 font-bold text-slate-900">
                  No classes scheduled
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  There are currently no classes available for this semester.
                </p>

                {(selectedDay !== "All" || selectedType !== "All") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDay("All");
                      setSelectedType("All");
                    }}
                    className="mt-4 text-sm font-semibold text-blue-900 hover:text-blue-700"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            )}
          </section>

          {/* FOOTER */}

          <footer className="mt-8 border-t border-slate-200 py-5 text-center text-xs text-slate-500">
            EduNova Staff Portal
            {timetable?.academic_session
              ? ` · Academic Session ${timetable.academic_session}`
              : ""}
          </footer>
        </div>
      </main>
    </div>
  );
}
