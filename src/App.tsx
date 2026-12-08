import { Routes, Route } from "react-router-dom";

import StaffLayout from "./components/layouts/StaffLayout";
import StudentLayout from "./components/layouts/StudentLayout";

import Login from "./pages/login";
import Dashboard from "./pages/dashboard";
import Course from "./pages/course";
import ProgramChange from "./pages/programChange";
import Results from "./pages/result";
import RateLecturer from "./pages/rateLecturer";
import Fees from "./pages/fees";

import ProtectedRoute from "./components/ProtectedRoute";
import StaffVerifyEmail from "./pages/staff/StaffVerifyEmail";

// Staff pages
import StaffDashboard from "./pages/staff/StaffDashboard";
import StaffCourses from "./pages/staff/StaffCourses";
import StaffTimetable from "./pages/staff/StaffTimetable";
import StaffAttendance from "./pages/staff/StaffAttendance";
import StaffResults from "./pages/staff/StaffResults";
import StaffStudents from "./pages/staff/StaffStudents";
import StaffAdvising from "./pages/staff/StaffAdvising";
import StaffResources from "./pages/staff/StaffResources";
import StaffProfile from "./pages/staff/StaffProfile";

function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Login />} />
      <Route path="/staff/verify-email" element={<StaffVerifyEmail />} />

      {/* Student portal */}
      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route element={<StudentLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/courses" element={<Course />} />
          <Route path="/dashboard/program-change" element={<ProgramChange />} />
          <Route path="/dashboard/results" element={<Results />} />
          <Route path="/dashboard/rate-lecturer" element={<RateLecturer />} />
          <Route path="/dashboard/fees" element={<Fees />} />
        </Route>
      </Route>

      {/* Staff portal */}
      <Route element={<ProtectedRoute allowedRoles={["staff"]} />}>
        <Route path="/staff" element={<StaffLayout />}>
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="courses" element={<StaffCourses />} />
          <Route path="timetable" element={<StaffTimetable />} />
          <Route path="attendance" element={<StaffAttendance />} />
          <Route path="results" element={<StaffResults />} />
          <Route path="students" element={<StaffStudents />} />
          <Route path="advising" element={<StaffAdvising />} />
          <Route path="resources" element={<StaffResources />} />
          <Route path="profile" element={<StaffProfile />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;