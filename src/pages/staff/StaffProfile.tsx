
import {useState } from "react";
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  BriefcaseBusiness,
  GraduationCap,
  ShieldCheck,
  Lock,
  Pencil,
  Save,
  X,
  CheckCircle2,
  Building2,
  Award,
  Eye,
  EyeOff,
} from "lucide-react";
type StaffProfileData = {
  firstName: string;
  middleName: string;
  lastName: string;
  staffId: string;
  email: string;
  phone: string;
  alternativePhone: string;
  gender: string;
  dateOfBirth: string;
  address: string;
  state: string;
  country: string;
  designation: string;
  staffCategory: string;
  employmentType: string;
  employmentDate: string;
  faculty: string;
  department: string;
  office: string;
  officePhone: string;
  highestQualification: string;
  institution: string;
  specialisation: string;
  researchInterests: string;
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
};

const initialProfile: StaffProfileData = {
  firstName: "Edwin",
  middleName: "Adeyi",
  lastName: "Samuel",
  staffId: "EDU/STAFF/001",
  email: "edwin.samuel@edunova.edu.ng",
  phone: "08031234567",
  alternativePhone: "",
  gender: "Male",
  dateOfBirth: "",
  address: "Ogbomoso, Oyo State",
  state: "Oyo",
  country: "Nigeria",
  designation: "Lecturer",
  staffCategory: "Academic Staff",
  employmentType: "Full-Time",
  employmentDate: "",
  faculty: "Computing and Informatics",
  department: "Software Engineering",
  office: "Faculty of Computing and Informatics",
  officePhone: "",
  highestQualification: "B.Tech",
  institution: "Ladoke Akintola University of Technology",
  specialisation: "Software Engineering",
  researchInterests: "Software Development, Web Technologies",
  emergencyName: "",
  emergencyRelationship: "",
  emergencyPhone: "",
};

type SectionProps = {
  title: string;
  description?: string;
  icon: React.ElementType;
  children: React.ReactNode;
  action?: React.ReactNode;
};

function ProfileSection({
  title,
  description,
  icon: Icon,
  children,
  action,
}: SectionProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-blue-50 p-2.5 text-blue-800">
            <Icon size={19} />
          </div>
          <div>
            <h2 className="font-bold text-slate-900">{title}</h2>
            {description && (
              <p className="mt-0.5 text-xs text-slate-500">{description}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

type FieldProps = {
  label: string;
  value: string;
  editing: boolean;
  onChange: (value: string) => void;
  type?: string;
  options?: string[];
  disabled?: boolean;
  placeholder?: string;
};

function ProfileField({
  label,
  value,
  editing,
  onChange,
  type = "text",
  options,
  disabled = false,
  placeholder,
}: FieldProps) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold text-slate-500">
        {label}
      </label>

      {editing && !disabled ? (
        options ? (
          <select
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Select {label.toLowerCase()}</option>
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder || `Enter ${label.toLowerCase()}`}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          />
        )
      ) : (
        <p className="min-h-[20px] break-words text-sm font-medium text-slate-800">
          {value || <span className="font-normal text-slate-400">Not provided</span>}
        </p>
      )}
    </div>
  );
}

export default function StaffProfile() {
  const [profile, setProfile] = useState<StaffProfileData>(initialProfile);
  const [savedProfile, setSavedProfile] = useState<StaffProfileData>(initialProfile);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const [activeTab, setActiveTab] = useState("Personal Information");

  const [profilePhoto] = useState<string | null>(null);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwords, setPasswords] = useState({
    current: "",
    newPassword: "",
    confirm: "",
  });

  const fullName = [
    profile.firstName,
    profile.middleName,
    profile.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  const initials = `${profile.firstName[0] || ""}${profile.lastName[0] || ""}`.toUpperCase();

  const updateField = (field: keyof StaffProfileData, value: string) => {
    setProfile((previous) => ({ ...previous, [field]: value }));
  };

  const saveProfile = () => {
    if (!profile.firstName.trim() || !profile.lastName.trim() || !profile.email.trim()) {
      setNotice("First name, last name and email address are required.");
      return;
    }

    setSavedProfile({ ...profile });
    setEditing(false);
    setNotice("Profile changes saved locally.");
  };

  const cancelEditing = () => {
    setProfile({ ...savedProfile });
    setEditing(false);
  };
  const changePassword = () => {
    if (!passwords.current || !passwords.newPassword || !passwords.confirm) {
      setNotice("Please complete all password fields.");
      return;
    }

    if (passwords.newPassword.length < 8) {
      setNotice("Your new password must contain at least 8 characters.");
      return;
    }

    if (passwords.newPassword !== passwords.confirm) {
      setNotice("The new password and confirmation do not match.");
      return;
    }

    setNotice(
      "Password validation passed. Connect the password endpoint to complete this action."
    );

    setPasswords({ current: "", newPassword: "", confirm: "" });
    setShowPasswordForm(false);
  };

  const tabs = [
    "Personal Information",
    "Employment Information",
    "Academic Information",
    "Contact & Emergency",
    "Account Security",
  ];

  return (
    <div>
        <main className="px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-6">
            {/* Notification */}
            {notice && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={16} />
                  {notice}
                </span>
                <button onClick={() => setNotice("")} aria-label="Dismiss">
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Profile overview */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="h-20 bg-white" />

              <div className="px-5 pb-5 sm:px-7">
                <div className="-mt-12 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                    <div className="group relative h-24 w-24 shrink-0 rounded-2xl border-4 border-white bg-blue-100 shadow-sm">
                      {profilePhoto ? (
                        <img
                          src={profilePhoto}
                          alt="Staff profile"
                          className="h-full w-full rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center rounded-xl text-2xl font-bold text-blue-900">
                          {initials}
                        </div>
                      )}
                    </div>

                    <div className="pb-1">
                      <h2 className="text-xl font-bold text-slate-900">
                        {fullName}
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {profile.designation} · {profile.department}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                          Active Staff
                        </span>
                        <span className="text-xs text-slate-400">
                          Staff ID: {profile.staffId}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-blue-50 p-2.5 text-blue-800">
                      <Mail size={17} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">Email Address</p>
                      <p className="truncate text-sm font-medium text-slate-700">
                        {profile.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-blue-50 p-2.5 text-blue-800">
                      <Phone size={17} />
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Phone Number</p>
                      <p className="text-sm font-medium text-slate-700">
                        {profile.phone || "Not provided"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-blue-50 p-2.5 text-blue-800">
                      <Building2 size={17} />
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Faculty</p>
                      <p className="text-sm font-medium text-slate-700">
                        {profile.faculty}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Information tabs */}
            <div className="overflow-x-auto border-b border-slate-200">
              <div className="flex min-w-max gap-6">
                {tabs.map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`border-b-2 px-1 pb-3 text-sm font-semibold transition ${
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

            {/* Personal information */}
            {activeTab === "Personal Information" && (
              <ProfileSection
                title="Personal Information"
                description="Your basic personal and identification details."
                icon={UserRound}
              >
                <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                  <ProfileField
                    label="First Name"
                    value={profile.firstName}
                    editing={editing}
                    onChange={(value) => updateField("firstName", value)}
                  />
                  <ProfileField
                    label="Middle Name"
                    value={profile.middleName}
                    editing={editing}
                    onChange={(value) => updateField("middleName", value)}
                  />
                  <ProfileField
                    label="Last Name"
                    value={profile.lastName}
                    editing={editing}
                    onChange={(value) => updateField("lastName", value)}
                  />
                  <ProfileField
                    label="Staff ID"
                    value={profile.staffId}
                    editing={false}
                    onChange={() => {}}
                  />
                  <ProfileField
                    label="Gender"
                    value={profile.gender}
                    editing={editing}
                    options={["Male", "Female", "Prefer not to say"]}
                    onChange={(value) => updateField("gender", value)}
                  />
                  <ProfileField
                    label="Date of Birth"
                    value={profile.dateOfBirth}
                    type="date"
                    editing={editing}
                    onChange={(value) => updateField("dateOfBirth", value)}
                  />
                  <ProfileField
                    label="Email Address"
                    value={profile.email}
                    editing={editing}
                    onChange={(value) => updateField("email", value)}
                    type="email"
                  />
                  <ProfileField
                    label="Phone Number"
                    value={profile.phone}
                    editing={editing}
                    onChange={(value) => updateField("phone", value)}
                  />
                  <ProfileField
                    label="Alternative Phone"
                    value={profile.alternativePhone}
                    editing={editing}
                    onChange={(value) => updateField("alternativePhone", value)}
                  />
                  <div className="sm:col-span-2 lg:col-span-3">
                    <ProfileField
                      label="Residential Address"
                      value={profile.address}
                      editing={editing}
                      onChange={(value) => updateField("address", value)}
                    />
                  </div>
                  <ProfileField
                    label="State"
                    value={profile.state}
                    editing={editing}
                    onChange={(value) => updateField("state", value)}
                  />
                  <ProfileField
                    label="Country"
                    value={profile.country}
                    editing={editing}
                    onChange={(value) => updateField("country", value)}
                  />
                </div>
              </ProfileSection>
            )}

            {/* Employment information */}
            {activeTab === "Employment Information" && (
              <ProfileSection
                title="Employment Information"
                description="Your official staff appointment and institutional details."
                icon={BriefcaseBusiness}
              >
                <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                  <ProfileField
                    label="Designation"
                    value={profile.designation}
                    editing={false}
                    onChange={() => {}}
                  />
                  <ProfileField
                    label="Staff Category"
                    value={profile.staffCategory}
                    editing={false}
                    onChange={() => {}}
                  />
                  <ProfileField
                    label="Employment Type"
                    value={profile.employmentType}
                    editing={false}
                    onChange={() => {}}
                  />
                  <ProfileField
                    label="Faculty"
                    value={profile.faculty}
                    editing={false}
                    onChange={() => {}}
                  />
                  <ProfileField
                    label="Department"
                    value={profile.department}
                    editing={false}
                    onChange={() => {}}
                  />
                  <ProfileField
                    label="Date of Employment"
                    value={profile.employmentDate}
                    editing={false}
                    onChange={() => {}}
                  />
                  <ProfileField
                    label="Office Location"
                    value={profile.office}
                    editing={editing}
                    onChange={(value) => updateField("office", value)}
                  />
                  <ProfileField
                    label="Office Phone"
                    value={profile.officePhone}
                    editing={editing}
                    onChange={(value) => updateField("officePhone", value)}
                  />
                </div>

                <div className="mt-6 rounded-lg border border-blue-100 bg-blue-50 p-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck size={19} className="mt-0.5 text-blue-800" />
                    <div>
                      <p className="text-sm font-semibold text-blue-900">
                        Official employment records
                      </p>
                      <p className="mt-1 text-xs leading-5 text-blue-700">
                        Designation, staff category, employment type, faculty and
                        department are treated as institution-managed information.
                        Contact your HR administrator to request corrections.
                      </p>
                    </div>
                  </div>
                </div>
              </ProfileSection>
            )}

            {/* Academic information */}
            {activeTab === "Academic Information" && (
              <ProfileSection
                title="Academic Information"
                description="Your qualifications, specialisation and research interests."
                icon={GraduationCap}
              >
                <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                  <ProfileField
                    label="Highest Qualification"
                    value={profile.highestQualification}
                    editing={editing}
                    options={[
                      "OND",
                      "HND",
                      "B.Sc",
                      "B.Tech",
                      "B.Eng",
                      "M.Sc",
                      "M.Tech",
                      "M.Eng",
                      "MBA",
                      "Ph.D",
                      "Other",
                    ]}
                    onChange={(value) => updateField("highestQualification", value)}
                  />
                  <ProfileField
                    label="Awarding Institution"
                    value={profile.institution}
                    editing={editing}
                    onChange={(value) => updateField("institution", value)}
                  />
                  <ProfileField
                    label="Area of Specialisation"
                    value={profile.specialisation}
                    editing={editing}
                    onChange={(value) => updateField("specialisation", value)}
                  />
                  <div className="sm:col-span-2">
                    <ProfileField
                      label="Research Interests"
                      value={profile.researchInterests}
                      editing={editing}
                      onChange={(value) => updateField("researchInterests", value)}
                    />
                  </div>
                </div>

                <div className="mt-6 rounded-lg border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center gap-3">
                    <Award size={20} className="text-blue-800" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Qualifications and certifications
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        A dedicated qualifications document section can be added
                        when the staff document upload endpoint is available.
                      </p>
                    </div>
                  </div>
                </div>
              </ProfileSection>
            )}

            {/* Contact and emergency */}
            {activeTab === "Contact & Emergency" && (
              <div className="space-y-6">
                <ProfileSection
                  title="Contact Information"
                  description="Your residential and office contact details."
                  icon={MapPin}
                >
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <ProfileField
                      label="Residential Address"
                      value={profile.address}
                      editing={editing}
                      onChange={(value) => updateField("address", value)}
                    />
                    <ProfileField
                      label="State"
                      value={profile.state}
                      editing={editing}
                      onChange={(value) => updateField("state", value)}
                    />
                    <ProfileField
                      label="Office Location"
                      value={profile.office}
                      editing={editing}
                      onChange={(value) => updateField("office", value)}
                    />
                    <ProfileField
                      label="Office Phone"
                      value={profile.officePhone}
                      editing={editing}
                      onChange={(value) => updateField("officePhone", value)}
                    />
                  </div>
                </ProfileSection>

                <ProfileSection
                  title="Emergency Contact"
                  description="Contact details of someone to reach in an emergency."
                  icon={Phone}
                >
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                    <ProfileField
                      label="Contact Name"
                      value={profile.emergencyName}
                      editing={editing}
                      onChange={(value) => updateField("emergencyName", value)}
                    />
                    <ProfileField
                      label="Relationship"
                      value={profile.emergencyRelationship}
                      editing={editing}
                      onChange={(value) => updateField("emergencyRelationship", value)}
                    />
                    <ProfileField
                      label="Phone Number"
                      value={profile.emergencyPhone}
                      editing={editing}
                      onChange={(value) => updateField("emergencyPhone", value)}
                    />
                  </div>
                </ProfileSection>
              </div>
            )}

            {/* Account security */}
            {activeTab === "Account Security" && (
              <div className="space-y-6">
                <ProfileSection
                  title="Account Information"
                  description="Your staff account identification and access information."
                  icon={ShieldCheck}
                >
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <p className="mb-2 text-xs font-semibold text-slate-500">
                        Staff ID
                      </p>
                      <p className="text-sm font-semibold text-slate-800">
                        {profile.staffId}
                      </p>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-semibold text-slate-500">
                        Account Email
                      </p>
                      <p className="text-sm font-semibold text-slate-800">
                        {profile.email}
                      </p>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-semibold text-slate-500">
                        Account Status
                      </p>
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        Active
                      </span>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-semibold text-slate-500">
                        Account Role
                      </p>
                      <p className="text-sm font-semibold text-slate-800">
                        Staff / Lecturer
                      </p>
                    </div>
                  </div>
                </ProfileSection>

                <ProfileSection
                  title="Password & Security"
                  description="Keep your account secure by using a strong password."
                  icon={Lock}
                  action={
                    <button
                      onClick={() => setShowPasswordForm((previous) => !previous)}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50"
                    >
                      <Pencil size={14} />
                      Change Password
                    </button>
                  }
                >
                  {showPasswordForm ? (
                    <div className="max-w-xl space-y-4">
                      {[
                        {
                          label: "Current Password",
                          key: "current" as const,
                        },
                        {
                          label: "New Password",
                          key: "newPassword" as const,
                        },
                        {
                          label: "Confirm New Password",
                          key: "confirm" as const,
                        },
                      ].map((field) => (
                        <div key={field.key}>
                          <label className="mb-2 block text-xs font-semibold text-slate-500">
                            {field.label}
                          </label>
                          <div className="relative">
                            <input
                              type={showPasswords ? "text" : "password"}
                              value={passwords[field.key]}
                              onChange={(event) =>
                                setPasswords({
                                  ...passwords,
                                  [field.key]: event.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-11 text-sm outline-none focus:border-blue-700"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPasswords((previous) => !previous)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                            >
                              {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
                            </button>
                          </div>
                        </div>
                      ))}

                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={() => {
                            setShowPasswordForm(false);
                            setPasswords({
                              current: "",
                              newPassword: "",
                              confirm: "",
                            });
                          }}
                          className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={changePassword}
                          className="rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                        >
                          Update Password
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-4">
                      <Lock size={20} className="text-slate-500" />
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          Password protection
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Change your password periodically to help protect your account.
                        </p>
                      </div>
                    </div>
                  )}
                </ProfileSection>
              </div>
            )}

            {/* Bottom save action */}
            {editing && activeTab !== "Account Security" && (
              <div className="flex justify-end gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
                <button
                  onClick={cancelEditing}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={saveProfile}
                  className="flex items-center gap-2 rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  <Save size={16} />
                  Save Profile
                </button>
              </div>
            )}

            <footer className="pb-4 pt-2 text-center text-xs text-slate-400">
              EduNova Staff Portal © {new Date().getFullYear()}. All rights reserved.
            </footer>
          </div>
        </main>
      </div>
  );
}
