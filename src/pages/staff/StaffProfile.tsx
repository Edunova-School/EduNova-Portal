
import { useEffect, useState } from "react";
import type { ElementType, ReactNode } from "react";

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
  Plus,
  Trash2,
  RefreshCw,
} from "lucide-react";

import {
  getStaffProfile,
  updateStaffPersonalInformation,
  updateStaffEmergencyContact,
  getStaffQualifications,
  addStaffQualification,
  updateStaffQualification,
  deleteStaffQualification,
  changeStaffPassword,
} from "../../lib/api";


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
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
  emergencyAlternativePhone: string;
  emergencyAddress: string;
  accountStatus: string;
  accountRole: string;
};

type Qualification = {
  id: string;
  qualification: string;
  fieldOfStudy: string;
  institution: string;
  yearObtained: string;
};

type QualificationForm = {
  qualification: string;
  fieldOfStudy: string;
  institution: string;
  yearObtained: string;
};

type SectionProps = {
  title: string;
  description?: string;
  icon: ElementType;
  children: ReactNode;
  action?: ReactNode;
};

type FieldProps = {
  label: string;
  value: string;
  editing?: boolean;
  onChange?: (value: string) => void;
  type?: string;
  options?: string[];
  disabled?: boolean;
  placeholder?: string;
};

const emptyProfile: StaffProfileData = {
  firstName: "",
  middleName: "",
  lastName: "",
  staffId: "",
  email: "",
  phone: "",
  alternativePhone: "",
  gender: "",
  dateOfBirth: "",
  address: "",
  state: "",
  country: "",
  designation: "",
  staffCategory: "",
  employmentType: "",
  employmentDate: "",
  faculty: "",
  department: "",
  office: "",
  officePhone: "",
  emergencyName: "",
  emergencyRelationship: "",
  emergencyPhone: "",
  emergencyAlternativePhone: "",
  emergencyAddress: "",
  accountStatus: "",
  accountRole: "",
};

const emptyQualificationForm: QualificationForm = {
  qualification: "",
  fieldOfStudy: "",
  institution: "",
  yearObtained: "",
};



const getObject = (value: any): Record<string, any> => {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value
    : {};
};

const getString = (...values: any[]): string => {
  const value = values.find(
    (item) => item !== undefined && item !== null
  );

  return value === undefined ? "" : String(value);
};

const getArray = (value: any): any[] => {
  if (Array.isArray(value)) return value;

  if (Array.isArray(value?.qualifications)) {
    return value.qualifications;
  }

  if (Array.isArray(value?.items)) {
    return value.items;
  }

  if (Array.isArray(value?.results)) {
    return value.results;
  }

  return [];
};

const getProfileRoot = (response: any) => {
  const data = response?.data ?? response;

  return data?.profile ?? data;
};

const normalizeProfile = (response: any): StaffProfileData => {
  const root = getObject(getProfileRoot(response));

  const overview = getObject(root.overview);
  const personal = getObject(root.personal_information);
  const employment = getObject(root.employment_information);
  const contact = getObject(root.contact_information);
  const emergency = getObject(root.emergency_contact);
  const security = getObject(root.account_security);

  const fullName = getString(
    overview.full_name,
    personal.full_name
  );

  const nameParts = fullName.trim().split(/\s+/).filter(Boolean);

  return {
    ...emptyProfile,

    firstName: getString(
      personal.first_name,
      personal.firstName,
      overview.first_name,
      nameParts[0]
    ),

    middleName: getString(
      personal.middle_name,
      personal.middleName,
      nameParts.length > 2 ? nameParts.slice(1, -1).join(" ") : ""
    ),

    lastName: getString(
      personal.last_name,
      personal.lastName,
      overview.last_name,
      nameParts.length > 1 ? nameParts[nameParts.length - 1] : ""
    ),

    staffId: getString(
      overview.staff_number,
      personal.staff_number,
      employment.staff_number
    ),

    email: getString(
      overview.email,
      personal.email,
      security.email
    ),

    phone: getString(
      personal.phone_number,
      personal.phone,
      overview.phone_number
    ),

    alternativePhone: getString(
      personal.alternative_phone,
      personal.alternative_phone_number
    ),

    gender: getString(personal.gender),

    dateOfBirth: getString(
      personal.date_of_birth,
      personal.dateOfBirth
    ).slice(0, 10),

    address: getString(
      contact.residential_address,
      contact.address,
      personal.address
    ),

    state: getString(contact.state, personal.state),

    country: getString(contact.country, personal.country),

    designation: getString(
      overview.job_title,
      employment.designation,
      employment.job_title
    ),

    staffCategory: getString(
      employment.staff_category,
      employment.category
    ),

    employmentType: getString(
      employment.employment_type
    ),

    employmentDate: getString(
      employment.employment_date,
      employment.date_of_employment
    ).slice(0, 10),

    faculty: getString(
      overview.faculty,
      employment.faculty
    ),

    department: getString(
      overview.department,
      employment.department
    ),

    office: getString(
      contact.office_location,
      employment.office_location
    ),

    officePhone: getString(
      contact.office_phone,
      contact.office_phone_number
    ),

    emergencyName: getString(
      emergency.contact_name
    ),

    emergencyRelationship: getString(
      emergency.relationship_to_staff
    ),

    emergencyPhone: getString(
      emergency.phone_number
    ),

    emergencyAlternativePhone: getString(
      emergency.alternative_phone
    ),

    emergencyAddress: getString(
      emergency.address
    ),

    accountStatus: getString(
      overview.status,
      security.status
    ),

    accountRole: getString(
      security.role,
      security.account_role,
      security.user_type
    ),
  };
};

const normalizeQualification = (item: any): Qualification => ({
  id: getString(item?.id, item?.qualification_id),

  qualification: getString(
    item?.qualification,
    item?.qualification_name
  ),

  fieldOfStudy: getString(
    item?.field_of_study,
    item?.fieldOfStudy
  ),

  institution: getString(item?.institution),

  yearObtained: getString(
    item?.year_obtained,
    item?.yearObtained
  ),
});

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
              <p className="mt-0.5 text-xs text-slate-500">
                {description}
              </p>
            )}
          </div>
        </div>

        {action}
      </div>

      <div className="p-5">{children}</div>
    </section>
  );
}

function ProfileField({
  label,
  value,
  editing = false,
  onChange,
  type = "text",
  options,
  disabled = false,
  placeholder,
}: FieldProps) {
  const canEdit = editing && !disabled;

  return (
    <div>
      <label className="mb-2 block text-xs font-semibold text-slate-500">
        {label}
      </label>

      {canEdit ? (
        options ? (
          <select
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Select {label.toLowerCase()}</option>

            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            placeholder={placeholder || `Enter ${label.toLowerCase()}`}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          />
        )
      ) : (
        <p className="min-h-[20px] break-words text-sm font-medium text-slate-800">
          {value || (
            <span className="font-normal text-slate-400">
              Not provided
            </span>
          )}
        </p>
      )}
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  variant = "primary",
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
}) {
  const styles = {
    primary: "bg-blue-900 text-white hover:bg-blue-800",
    secondary: "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
    danger: "border border-red-200 bg-white text-red-600 hover:bg-red-50",
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]}`}
    >
      {children}
    </button>
  );
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function StaffProfile() {
  const [profile, setProfile] = useState<StaffProfileData>(emptyProfile);

  const [qualifications, setQualifications] = useState<Qualification[]>([]);

  const [loading, setLoading] = useState(true);
  const [qualificationLoading, setQualificationLoading] = useState(false);

  const [profileError, setProfileError] = useState("");
  const [qualificationError, setQualificationError] = useState("");

  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState<"success" | "error">("success");

  const [activeTab, setActiveTab] = useState("Personal Information");

  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingEmergency, setEditingEmergency] = useState(false);

  const [savingPersonal, setSavingPersonal] = useState(false);
  const [savingEmergency, setSavingEmergency] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [passwords, setPasswords] = useState({
    current: "",
    newPassword: "",
    confirm: "",
  });

  const [showQualificationForm, setShowQualificationForm] = useState(false);
  const [editingQualificationId, setEditingQualificationId] = useState<string | null>(null);
  const [qualificationForm, setQualificationForm] = useState<QualificationForm>(
    emptyQualificationForm
  );
  const [savingQualification, setSavingQualification] = useState(false);
  const [deletingQualificationId, setDeletingQualificationId] = useState<string | null>(null);

  const [profilePhoto] = useState<string | null>(null);

  // ------------------------------------------------
  // NOTIFICATIONS
  // ------------------------------------------------

  const showNotice = (
    message: string,
    type: "success" | "error" = "success"
  ) => {
    setNotice(message);
    setNoticeType(type);
  };

  // ------------------------------------------------
  // LOAD PROFILE
  // ------------------------------------------------

  const loadProfile = async () => {
    setLoading(true);
    setProfileError("");

    try {
      const response = await getStaffProfile();
      const normalized = normalizeProfile(response);

      setProfile(normalized);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to retrieve your profile.";

      setProfileError(message);
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------------
  // LOAD QUALIFICATIONS
  // ------------------------------------------------

  const loadQualifications = async () => {
    setQualificationLoading(true);
    setQualificationError("");

    try {
      const response = await getStaffQualifications();

      const data = response?.data ?? response;

      const items = getArray(
        data?.qualifications ?? data
      );

      setQualifications(items.map(normalizeQualification));
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to retrieve qualifications.";

      setQualificationError(message);
    } finally {
      setQualificationLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    loadQualifications();
  }, []);

  // ------------------------------------------------
  // PROFILE HELPERS
  // ------------------------------------------------

  const updateField = (
    field: keyof StaffProfileData,
    value: string
  ) => {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const fullName = [
    profile.firstName,
    profile.middleName,
    profile.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  const initials = (
    `${profile.firstName[0] || ""}${profile.lastName[0] || ""}`
  ).toUpperCase();

  const isActive =
    profile.accountStatus.toUpperCase() === "ACTIVE";

  // ------------------------------------------------
  // SAVE PERSONAL INFORMATION
  // ------------------------------------------------

  const savePersonalInformation = async () => {
    if (!profile.phone.trim()) {
      showNotice("Phone number is required.", "error");
      return;
    }

    setSavingPersonal(true);

    try {
      await updateStaffPersonalInformation({
        middle_name: profile.middleName,
        gender: profile.gender,
        date_of_birth: profile.dateOfBirth || undefined,
        phone_number: profile.phone,
        alternative_phone: profile.alternativePhone,
      });

      setEditingPersonal(false);
      showNotice("Personal information updated successfully.");
      await loadProfile();
    } catch (error) {
      showNotice(
        error instanceof Error
          ? error.message
          : "Unable to update personal information.",
        "error"
      );
    } finally {
      setSavingPersonal(false);
    }
  };

  const cancelPersonalEditing = () => {
    setEditingPersonal(false);
    loadProfile();
  };

  // ------------------------------------------------
  // SAVE EMERGENCY CONTACT
  // ------------------------------------------------

  const saveEmergencyContact = async () => {
    if (!profile.emergencyName.trim() || !profile.emergencyPhone.trim()) {
      showNotice(
        "Contact name and phone number are required.",
        "error"
      );
      return;
    }

    setSavingEmergency(true);

    try {
      await updateStaffEmergencyContact({
        contact_name: profile.emergencyName,
        relationship_to_staff: profile.emergencyRelationship,
        phone_number: profile.emergencyPhone,
        alternative_phone: profile.emergencyAlternativePhone,
        address: profile.emergencyAddress,
      });

      setEditingEmergency(false);
      showNotice("Emergency contact updated successfully.");
      await loadProfile();
    } catch (error) {
      showNotice(
        error instanceof Error
          ? error.message
          : "Unable to update emergency contact.",
        "error"
      );
    } finally {
      setSavingEmergency(false);
    }
  };

  const cancelEmergencyEditing = () => {
    setEditingEmergency(false);
    loadProfile();
  };

  // ------------------------------------------------
  // QUALIFICATIONS
  // ------------------------------------------------

  const openAddQualification = () => {
    setEditingQualificationId(null);
    setQualificationForm(emptyQualificationForm);
    setShowQualificationForm(true);
  };

  const openEditQualification = (item: Qualification) => {
    setEditingQualificationId(item.id);

    setQualificationForm({
      qualification: item.qualification,
      fieldOfStudy: item.fieldOfStudy,
      institution: item.institution,
      yearObtained: item.yearObtained,
    });

    setShowQualificationForm(true);
  };

  const saveQualification = async () => {
    const year = Number(qualificationForm.yearObtained);

    if (
      !qualificationForm.qualification.trim() ||
      !qualificationForm.fieldOfStudy.trim() ||
      !qualificationForm.institution.trim() ||
      !qualificationForm.yearObtained.trim() ||
      !Number.isInteger(year) ||
      year < 1900 ||
      year > new Date().getFullYear()
    ) {
      showNotice(
        "Complete all qualification fields and enter a valid year.",
        "error"
      );
      return;
    }

    const payload = {
      qualification: qualificationForm.qualification,
      field_of_study: qualificationForm.fieldOfStudy,
      institution: qualificationForm.institution,
      year_obtained: year,
    };

    setSavingQualification(true);

    try {
      if (editingQualificationId) {
        await updateStaffQualification(
          editingQualificationId,
          payload
        );

        showNotice("Qualification updated successfully.");
      } else {
        await addStaffQualification(payload);

        showNotice("Qualification added successfully.");
      }

      setShowQualificationForm(false);
      setEditingQualificationId(null);
      setQualificationForm(emptyQualificationForm);

      await loadQualifications();
    } catch (error) {
      showNotice(
        error instanceof Error
          ? error.message
          : "Unable to save qualification.",
        "error"
      );
    } finally {
      setSavingQualification(false);
    }
  };

  const removeQualification = async (id: string) => {
    if (!id) {
      showNotice("This qualification has no valid ID.", "error");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this qualification?"
    );

    if (!confirmed) return;

    setDeletingQualificationId(id);

    try {
      await deleteStaffQualification(id);

      setQualifications((previous) =>
        previous.filter((item) => item.id !== id)
      );

      showNotice("Qualification deleted successfully.");
    } catch (error) {
      showNotice(
        error instanceof Error
          ? error.message
          : "Unable to delete qualification.",
        "error"
      );
    } finally {
      setDeletingQualificationId(null);
    }
  };

  // ------------------------------------------------
  // CHANGE PASSWORD
  // ------------------------------------------------

  const changePassword = async () => {
    if (
      !passwords.current ||
      !passwords.newPassword ||
      !passwords.confirm
    ) {
      showNotice("Please complete all password fields.", "error");
      return;
    }

    if (passwords.newPassword.length < 8) {
      showNotice(
        "Your new password must contain at least 8 characters.",
        "error"
      );
      return;
    }

    if (passwords.newPassword !== passwords.confirm) {
      showNotice(
        "The new password and confirmation do not match.",
        "error"
      );
      return;
    }

    setChangingPassword(true);

    try {
      await changeStaffPassword({
        current_password: passwords.current,
        new_password: passwords.newPassword,
        confirm_password: passwords.confirm,
      });

      setPasswords({
        current: "",
        newPassword: "",
        confirm: "",
      });

      setShowPasswordForm(false);
      showNotice("Password changed successfully.");
    } catch (error) {
      showNotice(
        error instanceof Error
          ? error.message
          : "Unable to change password.",
        "error"
      );
    } finally {
      setChangingPassword(false);
    }
  };

  // ------------------------------------------------
  // TABS
  // ------------------------------------------------

  const tabs = [
    "Personal Information",
    "Employment Information",
    "Academic Information",
    "Contact & Emergency",
    "Account Security",
  ];

  // ------------------------------------------------
  // LOADING STATE
  // ------------------------------------------------

  if (loading) {
    return (
      <main className="px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 py-20 text-sm text-slate-500">
          <RefreshCw size={19} className="animate-spin" />
          Loading staff profile...
        </div>
      </main>
    );
  }

  if (profileError) {
    return (
      <main className="px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-white p-6 text-center">
          <p className="font-semibold text-red-700">
            Unable to load your staff profile
          </p>

          <p className="mt-2 text-sm text-slate-500">
            {profileError}
          </p>

          <button
            onClick={loadProfile}
            className="mt-5 rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  // ------------------------------------------------
  // PAGE
  // ------------------------------------------------

  return (
    <main className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* NOTIFICATION */}

        {notice && (
          <div
            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
              noticeType === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} />
              {notice}
            </span>

            <button
              onClick={() => setNotice("")}
              aria-label="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* PROFILE OVERVIEW */}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="h-20 bg-white" />

          <div className="px-5 pb-5 sm:px-7">
            <div className="-mt-12 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <div className="h-24 w-24 shrink-0 rounded-2xl border-4 border-white bg-blue-100 shadow-sm">
                  {profilePhoto ? (
                    <img
                      src={profilePhoto}
                      alt="Staff profile"
                      className="h-full w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-xl text-2xl font-bold text-blue-900">
                      {initials || <UserRound size={32} />}
                    </div>
                  )}
                </div>

                <div className="pb-1">
                  <h2 className="text-xl font-bold text-slate-900">
                    {fullName || "Staff Profile"}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {[profile.designation, profile.department]
                      .filter(Boolean)
                      .join(" · ") || "Staff"}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {profile.accountStatus && (
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {profile.accountStatus}
                      </span>
                    )}

                    {profile.staffId && (
                      <span className="text-xs text-slate-400">
                        Staff ID: {profile.staffId}
                      </span>
                    )}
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
                    {profile.email || "Not provided"}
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
                    {profile.faculty || "Not provided"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TABS */}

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

        {/* PERSONAL INFORMATION */}

        {activeTab === "Personal Information" && (
          <ProfileSection
            title="Personal Information"
            description="Your basic personal and identification details."
            icon={UserRound}
            action={
              editingPersonal ? (
                <div className="flex gap-2">
                  <ActionButton
                    variant="secondary"
                    onClick={cancelPersonalEditing}
                  >
                    <X size={15} />
                    Cancel
                  </ActionButton>

                  <ActionButton
                    onClick={savePersonalInformation}
                    disabled={savingPersonal}
                  >
                    <Save size={15} />
                    {savingPersonal ? "Saving..." : "Save Changes"}
                  </ActionButton>
                </div>
              ) : (
                <ActionButton onClick={() => setEditingPersonal(true)}>
                  <Pencil size={14} />
                  Edit Personal Information
                </ActionButton>
              )
            }
          >
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              <ProfileField
                label="First Name"
                value={profile.firstName}
              />

              <ProfileField
                label="Middle Name"
                value={profile.middleName}
                editing={editingPersonal}
                onChange={(value) => updateField("middleName", value)}
              />

              <ProfileField
                label="Last Name"
                value={profile.lastName}
              />

              <ProfileField
                label="Staff ID"
                value={profile.staffId}
              />

              <ProfileField
                label="Gender"
                value={profile.gender}
                editing={editingPersonal}
                options={["Male", "Female", "Prefer not to say"]}
                onChange={(value) => updateField("gender", value)}
              />

              <ProfileField
                label="Date of Birth"
                value={profile.dateOfBirth}
                type="date"
                editing={editingPersonal}
                onChange={(value) => updateField("dateOfBirth", value)}
              />

              <ProfileField
                label="Email Address"
                value={profile.email}
              />

              <ProfileField
                label="Phone Number"
                value={profile.phone}
                editing={editingPersonal}
                onChange={(value) => updateField("phone", value)}
              />

              <ProfileField
                label="Alternative Phone"
                value={profile.alternativePhone}
                editing={editingPersonal}
                onChange={(value) =>
                  updateField("alternativePhone", value)
                }
              />
            </div>

            <p className="mt-6 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-800">
              First name, last name, staff ID and email are displayed from
              your institutional records. The available personal update
              endpoint currently supports middle name, gender, date of
              birth and phone numbers.
            </p>
          </ProfileSection>
        )}

        {/* EMPLOYMENT INFORMATION */}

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
              />

              <ProfileField
                label="Staff Category"
                value={profile.staffCategory}
              />

              <ProfileField
                label="Employment Type"
                value={profile.employmentType}
              />

              <ProfileField
                label="Faculty"
                value={profile.faculty}
              />

              <ProfileField
                label="Department"
                value={profile.department}
              />

              <ProfileField
                label="Date of Employment"
                value={profile.employmentDate}
              />

              <ProfileField
                label="Office Location"
                value={profile.office}
              />

              <ProfileField
                label="Office Phone"
                value={profile.officePhone}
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
                    These details are retrieved from your institutional
                    records. Contact your HR administrator to request
                    corrections.
                  </p>
                </div>
              </div>
            </div>
          </ProfileSection>
        )}

        {/* ACADEMIC INFORMATION */}

        {activeTab === "Academic Information" && (
          <ProfileSection
            title="Academic Qualifications"
            description="Manage your qualifications, institutions and years obtained."
            icon={GraduationCap}
            action={
              <ActionButton onClick={openAddQualification}>
                <Plus size={15} />
                Add Qualification
              </ActionButton>
            }
          >
            {showQualificationForm && (
              <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50/50 p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900">
                    {editingQualificationId
                      ? "Edit Qualification"
                      : "Add Qualification"}
                  </h3>

                  <button
                    onClick={() => {
                      setShowQualificationForm(false);
                      setEditingQualificationId(null);
                    }}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-500">
                      Qualification
                    </label>

                    <select
                      value={qualificationForm.qualification}
                      onChange={(event) =>
                        setQualificationForm((previous) => ({
                          ...previous,
                          qualification: event.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-700"
                    >
                      <option value="">Select qualification</option>

                      {[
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
                      ].map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-500">
                      Field of Study
                    </label>

                    <input
                      value={qualificationForm.fieldOfStudy}
                      onChange={(event) =>
                        setQualificationForm((previous) => ({
                          ...previous,
                          fieldOfStudy: event.target.value,
                        }))
                      }
                      placeholder="e.g. Computer Science"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-700"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-500">
                      Awarding Institution
                    </label>

                    <input
                      value={qualificationForm.institution}
                      onChange={(event) =>
                        setQualificationForm((previous) => ({
                          ...previous,
                          institution: event.target.value,
                        }))
                      }
                      placeholder="Enter institution"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-700"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-500">
                      Year Obtained
                    </label>

                    <input
                      type="number"
                      min="1900"
                      max={new Date().getFullYear()}
                      value={qualificationForm.yearObtained}
                      onChange={(event) =>
                        setQualificationForm((previous) => ({
                          ...previous,
                          yearObtained: event.target.value,
                        }))
                      }
                      placeholder="e.g. 2024"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-700"
                    />
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <ActionButton
                    variant="secondary"
                    onClick={() => {
                      setShowQualificationForm(false);
                      setEditingQualificationId(null);
                    }}
                  >
                    Cancel
                  </ActionButton>

                  <ActionButton
                    onClick={saveQualification}
                    disabled={savingQualification}
                  >
                    <Save size={15} />
                    {savingQualification ? "Saving..." : "Save Qualification"}
                  </ActionButton>
                </div>
              </div>
            )}

            {qualificationError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {qualificationError}

                <button
                  onClick={loadQualifications}
                  className="ml-2 font-semibold underline"
                >
                  Retry
                </button>
              </div>
            )}

            {qualificationLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                <RefreshCw size={17} className="animate-spin" />
                Loading qualifications...
              </div>
            ) : qualifications.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 py-12 text-center">
                <GraduationCap
                  size={32}
                  className="mx-auto text-slate-300"
                />

                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No qualifications found
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Add your academic qualifications to your staff profile.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {qualifications.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-blue-50 p-2.5 text-blue-800">
                        <Award size={20} />
                      </div>

                      <div>
                        <h3 className="font-semibold text-slate-900">
                          {item.qualification || "Qualification"}
                          {item.fieldOfStudy
                            ? ` — ${item.fieldOfStudy}`
                            : ""}
                        </h3>

                        <p className="mt-1 text-sm text-slate-600">
                          {item.institution || "Institution not provided"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Year obtained: {item.yearObtained || "Not provided"}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => openEditQualification(item)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                        title="Edit qualification"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        onClick={() => removeQualification(item.id)}
                        disabled={deletingQualificationId === item.id}
                        className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        title="Delete qualification"
                      >
                        {deletingQualificationId === item.id ? (
                          <RefreshCw size={16} className="animate-spin" />
                        ) : (
                          <Trash2 size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ProfileSection>
        )}

        {/* CONTACT AND EMERGENCY */}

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
                />

                <ProfileField
                  label="State"
                  value={profile.state}
                />

                <ProfileField
                  label="Country"
                  value={profile.country}
                />

                <ProfileField
                  label="Office Location"
                  value={profile.office}
                />

                <ProfileField
                  label="Office Phone"
                  value={profile.officePhone}
                />
              </div>

              <p className="mt-5 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-800">
                General contact information is currently read-only because
                an update endpoint for these details has not been provided.
              </p>
            </ProfileSection>

            <ProfileSection
              title="Emergency Contact"
              description="Contact details of someone to reach in an emergency."
              icon={Phone}
              action={
                editingEmergency ? (
                  <div className="flex gap-2">
                    <ActionButton
                      variant="secondary"
                      onClick={cancelEmergencyEditing}
                    >
                      <X size={15} />
                      Cancel
                    </ActionButton>

                    <ActionButton
                      onClick={saveEmergencyContact}
                      disabled={savingEmergency}
                    >
                      <Save size={15} />
                      {savingEmergency ? "Saving..." : "Save Changes"}
                    </ActionButton>
                  </div>
                ) : (
                  <ActionButton
                    onClick={() => setEditingEmergency(true)}
                  >
                    <Pencil size={14} />
                    Edit Contact
                  </ActionButton>
                )
              }
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <ProfileField
                  label="Contact Name"
                  value={profile.emergencyName}
                  editing={editingEmergency}
                  onChange={(value) =>
                    updateField("emergencyName", value)
                  }
                />

                <ProfileField
                  label="Relationship"
                  value={profile.emergencyRelationship}
                  editing={editingEmergency}
                  onChange={(value) =>
                    updateField("emergencyRelationship", value)
                  }
                />

                <ProfileField
                  label="Phone Number"
                  value={profile.emergencyPhone}
                  editing={editingEmergency}
                  onChange={(value) =>
                    updateField("emergencyPhone", value)
                  }
                />

                <ProfileField
                  label="Alternative Phone"
                  value={profile.emergencyAlternativePhone}
                  editing={editingEmergency}
                  onChange={(value) =>
                    updateField("emergencyAlternativePhone", value)
                  }
                />

                <div className="sm:col-span-2">
                  <ProfileField
                    label="Emergency Contact Address"
                    value={profile.emergencyAddress}
                    editing={editingEmergency}
                    onChange={(value) =>
                      updateField("emergencyAddress", value)
                    }
                  />
                </div>
              </div>
            </ProfileSection>
          </div>
        )}

        {/* ACCOUNT SECURITY */}

        {activeTab === "Account Security" && (
          <div className="space-y-6">
            <ProfileSection
              title="Account Information"
              description="Your staff account identification and access information."
              icon={ShieldCheck}
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <ProfileField
                  label="Staff ID"
                  value={profile.staffId}
                />

                <ProfileField
                  label="Account Email"
                  value={profile.email}
                />

                <ProfileField
                  label="Account Status"
                  value={profile.accountStatus}
                />

                <ProfileField
                  label="Account Role"
                  value={profile.accountRole}
                />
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
                  {showPasswordForm ? "Cancel" : "Change Password"}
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
                            setPasswords((previous) => ({
                              ...previous,
                              [field.key]: event.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-11 text-sm outline-none focus:border-blue-700"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowPasswords((previous) => !previous)
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                        >
                          {showPasswords ? (
                            <EyeOff size={17} />
                          ) : (
                            <Eye size={17} />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="flex gap-2 pt-2">
                    <ActionButton
                      variant="secondary"
                      onClick={() => {
                        setShowPasswordForm(false);
                        setPasswords({
                          current: "",
                          newPassword: "",
                          confirm: "",
                        });
                      }}
                    >
                      Cancel
                    </ActionButton>

                    <ActionButton
                      onClick={changePassword}
                      disabled={changingPassword}
                    >
                      <Lock size={15} />
                      {changingPassword
                        ? "Updating..."
                        : "Update Password"}
                    </ActionButton>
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
                      Change your password periodically to help protect
                      your account.
                    </p>
                  </div>
                </div>
              )}
            </ProfileSection>
          </div>
        )}

        {/* FOOTER */}

        <footer className="pb-4 pt-2 text-center text-xs text-slate-400">
          EduNova Staff Portal © {new Date().getFullYear()}. All rights reserved.
        </footer>
      </div>
    </main>
  );
}
