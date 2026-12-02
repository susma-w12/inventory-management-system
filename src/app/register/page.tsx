"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
  User,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  NEPAL_PROVINCES,
  isValidEmail,
  isValidNepalPhone,
  isValidPanVat,
  validatePasswordStrength,
  type UploadedDocumentMeta,
} from "@/lib/validations/auth";

type DocType = "REGISTRATION_CERT" | "PAN_VAT_CERT" | "TAX_CLEARANCE";
type WizardStep = 1 | 2 | 3 | 4;
type UploadedDocumentItem = UploadedDocumentMeta & {
  previewUrl?: string;
};

const WIZARD_STEPS: Array<{
  step: WizardStep;
  title: string;
  shortTitle: string;
}> = [
  { step: 1, title: "Company Details", shortTitle: "Company" },
  { step: 2, title: "Admin Account", shortTitle: "Admin" },
  { step: 3, title: "Documents", shortTitle: "Documents" },
  { step: 4, title: "Review & Submit", shortTitle: "Review" },
];

const DOCUMENT_SLOTS: Array<{
  docType: DocType;
  label: string;
  required: boolean;
  hint: string;
}> = [
  {
    docType: "REGISTRATION_CERT",
    label: "Company Registration Certificate",
    required: true,
    hint: "Office of Company Registrar (OCR) certificate — PDF, JPG, or PNG, max 5 MB per file",
  },
  {
    docType: "PAN_VAT_CERT",
    label: "PAN / VAT Registration Certificate",
    required: true,
    hint: "Inland Revenue Department PAN/VAT certificate — PDF, JPG, or PNG, max 5 MB per file",
  },
  {
    docType: "TAX_CLEARANCE",
    label: "Tax Clearance / Board Authorization Letter",
    required: false,
    hint: "Supporting compliance document — PDF, JPG, or PNG, max 5 MB per file",
  },
];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ReviewField({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
        {label}
      </p>
      <p className="break-words text-[13px] font-medium text-[#162B4C]">
        {value && value.trim().length > 0 ? value : "—"}
      </p>
    </div>
  );
}

export default function RegisterCompanyPage() {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [highestVisitedStep, setHighestVisitedStep] = useState<WizardStep>(1);

  // Step 1: Company & Legal Registration + Address & Official Contact
  const [organizationName, setOrganizationName] = useState("");
  const [panVat, setPanVat] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");

  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [territory, setTerritory] = useState<string>(NEPAL_PROVINCES[2]);
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");

  // Step 2: First Company Admin + Optional Contact Person
  const [adminFirstName, setAdminFirstName] = useState("");
  const [adminLastName, setAdminLastName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [differentContactPerson, setDifferentContactPerson] = useState(false);
  const [contactPersonName, setContactPersonName] = useState("");
  const [contactPersonPhone, setContactPersonPhone] = useState("");
  const [contactPersonEmail, setContactPersonEmail] = useState("");

  // Step 3: Document Uploads
  const [documents, setDocuments] = useState<
    Partial<Record<DocType, UploadedDocumentItem[]>>
  >({});
  const [uploadingSlot, setUploadingSlot] = useState<DocType | null>(null);
  const [replacingKey, setReplacingKey] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<UploadedDocumentItem | null>(null);
  const previewUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  // Submission & Feedback
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedApplicationId, setSubmittedApplicationId] = useState<
    string | null
  >(null);

  function validateStep(step: WizardStep): string | null {
    if (step === 1) {
      if (!organizationName.trim()) return "Company legal name is required.";
      if (!isValidPanVat(panVat)) {
        return "PAN / VAT number must be exactly 9 digits.";
      }
      if (!registrationNumber.trim()) {
        return "Company registration number is required.";
      }
      if (!address.trim()) return "Street / ward address is required.";
      if (!city.trim()) return "City / municipality is required.";
      if (!isValidNepalPhone(companyPhone)) {
        return "Please enter a valid company phone number.";
      }
      if (!isValidEmail(companyEmail)) {
        return "Please enter a valid official company email.";
      }
      return null;
    }

    if (step === 2) {
      if (!adminFirstName.trim() || !adminLastName.trim()) {
        return "Company Admin first and last name are required.";
      }
      if (!isValidEmail(adminEmail)) {
        return "Please enter a valid Company Admin email.";
      }
      if (!isValidNepalPhone(adminPhone)) {
        return "Please enter a valid Company Admin phone number.";
      }
      const passwordError = validatePasswordStrength(password);
      if (passwordError) return passwordError;
      if (password !== confirmPassword) return "Passwords do not match.";

      if (differentContactPerson) {
        if (!contactPersonName.trim()) {
          return "Contact person full name is required.";
        }
        if (!isValidNepalPhone(contactPersonPhone)) {
          return "Please enter a valid contact person phone number.";
        }
        if (!isValidEmail(contactPersonEmail)) {
          return "Please enter a valid contact person email.";
        }
      }
      return null;
    }

    if (step === 3) {
      if (!documents.REGISTRATION_CERT?.length) {
        return "Company Registration Certificate is required.";
      }
      if (!documents.PAN_VAT_CERT?.length) {
        return "PAN / VAT Registration Certificate is required.";
      }
      return null;
    }

    return null;
  }

  function scrollToTop() {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleNext() {
    const validationError = validateStep(currentStep);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    if (currentStep < 4) {
      const nextStep = (currentStep + 1) as WizardStep;
      setCurrentStep(nextStep);
      setHighestVisitedStep((prev) =>
        nextStep > prev ? nextStep : prev
      );
      scrollToTop();
    }
  }

  function handleBack() {
    setError(null);
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as WizardStep);
      scrollToTop();
    }
  }

  function goToStep(targetStep: WizardStep) {
    if (targetStep === currentStep) return;

    if (targetStep < currentStep) {
      setError(null);
      setCurrentStep(targetStep);
      scrollToTop();
      return;
    }

    if (targetStep <= highestVisitedStep) {
      for (let s = currentStep; s < targetStep; s++) {
        const err = validateStep(s as WizardStep);
        if (err) {
          setError(err);
          setCurrentStep(s as WizardStep);
          scrollToTop();
          return;
        }
      }
      setError(null);
      setCurrentStep(targetStep);
      scrollToTop();
    }
  }

  function validateDocumentFile(file: File): string | null {
    if (
      !ALLOWED_DOCUMENT_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number]
      )
    ) {
      return `${file.name}: Invalid file type. Only PDF, JPG, and PNG files are allowed.`;
    }
    if (file.size <= 0 || file.size > MAX_DOCUMENT_SIZE_BYTES) {
      return `${file.name}: File must be between 1 byte and 5 MB.`;
    }
    return null;
  }

  async function uploadSingleFile(
    docType: DocType,
    file: File
  ): Promise<UploadedDocumentItem> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("docType", docType);

    const response = await fetch("/api/applications/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || `Failed to upload ${file.name}.`);
    }

    const previewUrl = URL.createObjectURL(file);
    previewUrlsRef.current.add(previewUrl);

    return {
      ...(data as UploadedDocumentMeta),
      previewUrl,
    };
  }

  async function handleFilesUpload(docType: DocType, fileList: FileList) {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setError(null);

    for (const file of files) {
      const validationError = validateDocumentFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    setUploadingSlot(docType);
    try {
      const uploadedItems = await Promise.all(
        files.map((file) => uploadSingleFile(docType, file))
      );

      setDocuments((prev) => ({
        ...prev,
        [docType]: [...(prev[docType] ?? []), ...uploadedItems],
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while uploading document. Please try again."
      );
    } finally {
      setUploadingSlot(null);
    }
  }

  async function deleteUploadedFile(storagePath: string): Promise<void> {
    try {
      await fetch("/api/applications/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath }),
      });
    } catch {
      // Best-effort cleanup; orphaned draft files are also cleaned up by cron.
    }
  }

  async function handleReplaceFile(
    docType: DocType,
    storagePath: string,
    file: File
  ) {
    setError(null);

    const validationError = validateDocumentFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setReplacingKey(storagePath);
    try {
      const replacement = await uploadSingleFile(docType, file);

      setDocuments((prev) => {
        const current = prev[docType] ?? [];
        const updated = current.map((item) => {
          if (item.storagePath !== storagePath) return item;
          if (item.previewUrl) {
            URL.revokeObjectURL(item.previewUrl);
            previewUrlsRef.current.delete(item.previewUrl);
          }
          return replacement;
        });
        return {
          ...prev,
          [docType]: updated,
        };
      });

      void deleteUploadedFile(storagePath);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while replacing document. Please try again."
      );
    } finally {
      setReplacingKey(null);
    }
  }

  function removeDocumentFile(docType: DocType, storagePath: string) {
    setDocuments((prev) => {
      const current = prev[docType] ?? [];
      const target = current.find((item) => item.storagePath === storagePath);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current.delete(target.previewUrl);
      }
      if (previewDoc?.storagePath === storagePath) {
        setPreviewDoc(null);
      }
      const remaining = current.filter(
        (item) => item.storagePath !== storagePath
      );
      const next = { ...prev };
      if (remaining.length > 0) {
        next[docType] = remaining;
      } else {
        delete next[docType];
      }
      return next;
    });

    void deleteUploadedFile(storagePath);
  }

  async function handleSubmit() {
    setError(null);

    const step1Error = validateStep(1);
    if (step1Error) {
      setError(step1Error);
      setCurrentStep(1);
      scrollToTop();
      return;
    }
    const step2Error = validateStep(2);
    if (step2Error) {
      setError(step2Error);
      setCurrentStep(2);
      scrollToTop();
      return;
    }
    const step3Error = validateStep(3);
    if (step3Error) {
      setError(step3Error);
      setCurrentStep(3);
      scrollToTop();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/register-company", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationName: organizationName.trim(),
          panVat: panVat.trim(),
          registrationNumber: registrationNumber.trim(),
          address: address.trim(),
          city: city.trim(),
          territory,
          companyPhone: companyPhone.trim(),
          companyEmail: companyEmail.trim(),
          adminFirstName: adminFirstName.trim(),
          adminLastName: adminLastName.trim(),
          adminEmail: adminEmail.trim(),
          adminPhone: adminPhone.trim(),
          password,
          contactPersonName: differentContactPerson
            ? contactPersonName.trim()
            : `${adminFirstName.trim()} ${adminLastName.trim()}`,
          contactPersonPhone: differentContactPerson
            ? contactPersonPhone.trim()
            : adminPhone.trim(),
          contactPersonEmail: differentContactPerson
            ? contactPersonEmail.trim()
            : adminEmail.trim(),
          documents: Object.values(documents)
            .flat()
            .filter((d): d is UploadedDocumentItem => Boolean(d))
            .map(({ previewUrl: _previewUrl, ...meta }) => meta),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Unable to submit registration application.");
        return;
      }

      setSubmittedApplicationId(data.applicationId);
      scrollToTop();
    } catch {
      setError("Network error while submitting application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedApplicationId) {
    return (
      <div className="min-h-screen bg-[#F0F1F9] px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-xl">
          <div className="overflow-hidden rounded-2xl border border-[#E2E5EF] bg-[#FCFBFD] shadow-sm">
            <div className="border-b border-[#E2E5EF] bg-white px-6 py-6 text-center sm:px-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#22A2EA]">
                NEXORA
              </p>
              <div className="mx-auto mt-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF8E5] text-[#45C70A]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h1 className="mt-3 text-xl font-semibold text-[#162B4C]">
                Application Submitted Successfully
              </h1>
              <p className="mt-1 text-sm text-[#64748B]">
                Your company registration has been sent for Platform Admin
                review.
              </p>
            </div>

            <div className="space-y-4 p-6 sm:p-8">
              <div className="rounded-lg border border-[#E2E5EF] bg-white p-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                  Application Reference ID
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#162B4C]">
                  {submittedApplicationId}
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-[#E2E5EF] bg-white p-4 text-[13px] text-[#475569]">
                <p className="font-semibold text-[#162B4C]">What happens next?</p>
                <ul className="list-disc space-y-1.5 pl-4">
                  <li>
                    Verify your Company Admin email (
                    <span className="font-medium text-[#162B4C]">
                      {adminEmail}
                    </span>
                    ) via the link sent to your inbox.
                  </li>
                  <li>
                    Our Platform Admin team will review your company details and
                    uploaded PAN/VAT &amp; OCR documents.
                  </li>
                  <li>
                    Dashboard access activates once your application is
                    approved.
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Link href="/login" className="flex-1">
                  <Button className="h-10 w-full bg-[#162B4C] text-white hover:bg-[#1e3a66]">
                    Go to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F1F9] px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <div className="overflow-hidden rounded-2xl border border-[#E2E5EF] bg-[#FCFBFD] shadow-sm">
          {/* Clean White Header */}
          <div className="border-b border-[#E2E5EF] bg-white px-6 py-6 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#22A2EA]">
                  NEXORA
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#162B4C]">
                  Company Registration
                </h1>
                <p className="mt-1 text-sm text-[#64748B]">
                  Submit your principal company details, legal documents, and
                  first Company Admin account for Platform Admin approval.
                </p>
              </div>
              <Link
                href="/login"
                className="text-xs font-medium text-[#22A2EA] hover:underline"
              >
                Already registered? Sign in
              </Link>
            </div>

            {/* 4-Step Numbered Stepper */}
            <nav
              aria-label="Registration progress"
              className="mt-6 grid grid-cols-4 gap-2 sm:gap-4"
            >
              {WIZARD_STEPS.map(({ step, title, shortTitle }) => {
                const isActive = step === currentStep;
                const isCompleted = step < currentStep;
                const isClickable =
                  step < currentStep || step <= highestVisitedStep;

                return (
                  <button
                    key={step}
                    type="button"
                    disabled={!isClickable}
                    onClick={() => goToStep(step)}
                    className={`group flex flex-col items-center gap-1.5 rounded-lg p-2 text-center transition ${
                      isClickable ? "cursor-pointer" : "cursor-default"
                    } ${isActive ? "bg-[#F0F4FA]" : "hover:bg-[#F8FAFC]"}`}
                  >
                    <div className="flex w-full items-center justify-center">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition ${
                          isActive
                            ? "bg-[#162B4C] text-white ring-4 ring-[#162B4C]/10"
                            : isCompleted
                              ? "bg-[#EAF8E5] text-[#2E8B06] ring-1 ring-[#45C70A]/40"
                              : "border border-[#D6DCEB] bg-white text-[#64748B]"
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          step
                        )}
                      </span>
                    </div>
                    <span
                      className={`hidden text-xs font-medium sm:block ${
                        isActive
                          ? "text-[#162B4C]"
                          : isCompleted
                            ? "text-[#162B4C]"
                            : "text-[#64748B]"
                      }`}
                    >
                      {title}
                    </span>
                    <span
                      className={`text-[11px] font-medium sm:hidden ${
                        isActive || isCompleted
                          ? "text-[#162B4C]"
                          : "text-[#64748B]"
                      }`}
                    >
                      {shortTitle}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Step Body */}
          <div className="space-y-6 p-6 sm:p-8">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[#F42902]/30 bg-[#FEECE8] px-4 py-3 text-[13px] text-[#991B1B]"
              >
                {error}
              </div>
            )}

            {/* STEP 1: Company Details */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <section className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#E2E5EF] pb-2">
                    <Building2 className="h-4 w-4 text-[#22A2EA]" />
                    <h2 className="text-sm font-semibold text-[#162B4C]">
                      Company &amp; Legal Registration
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-medium text-[#162B4C]">
                        Company Legal Name{" "}
                        <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        value={organizationName}
                        onChange={(e) => setOrganizationName(e.target.value)}
                        placeholder="e.g., Himalayan Consumer Goods Pvt. Ltd."
                        className="h-10 border-[#D6DCEB] bg-white text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        PAN / VAT Number (9 digits){" "}
                        <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        value={panVat}
                        onChange={(e) =>
                          setPanVat(
                            e.target.value.replace(/\D/g, "").slice(0, 9)
                          )
                        }
                        placeholder="e.g., 601234567"
                        maxLength={9}
                        className="h-10 border-[#D6DCEB] bg-white font-mono text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        OCR Registration Number{" "}
                        <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        value={registrationNumber}
                        onChange={(e) => setRegistrationNumber(e.target.value)}
                        placeholder="e.g., 128490/074/075"
                        className="h-10 border-[#D6DCEB] bg-white text-sm"
                      />
                    </div>
                  </div>
                </section>

                <section className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#E2E5EF] pb-2">
                    <MapPin className="h-4 w-4 text-[#22A2EA]" />
                    <h2 className="text-sm font-semibold text-[#162B4C]">
                      Address &amp; Official Contact
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-medium text-[#162B4C]">
                        Head Office Address{" "}
                        <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="e.g., Tripureshwor-11, Trade Tower"
                        className="h-10 border-[#D6DCEB] bg-white text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        City / Municipality{" "}
                        <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g., Kathmandu"
                        className="h-10 border-[#D6DCEB] bg-white text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        Province / Territory{" "}
                        <span className="text-[#F42902]">*</span>
                      </label>
                      <select
                        value={territory}
                        onChange={(e) => setTerritory(e.target.value)}
                        className="h-10 w-full rounded-md border border-[#D6DCEB] bg-white px-3 text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30"
                      >
                        {NEPAL_PROVINCES.map((prov) => (
                          <option key={prov} value={prov}>
                            {prov}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        Official Phone <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        value={companyPhone}
                        onChange={(e) => setCompanyPhone(e.target.value)}
                        placeholder="e.g., 01-5321456"
                        className="h-10 border-[#D6DCEB] bg-white text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        Official Email <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        type="email"
                        value={companyEmail}
                        onChange={(e) => setCompanyEmail(e.target.value)}
                        placeholder="info@company.com.np"
                        className="h-10 border-[#D6DCEB] bg-white text-sm"
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* STEP 2: Admin Account & Contact Person */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <section className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#E2E5EF] pb-2">
                    <User className="h-4 w-4 text-[#22A2EA]" />
                    <h2 className="text-sm font-semibold text-[#162B4C]">
                      First Company Admin Account
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        First Name <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        value={adminFirstName}
                        onChange={(e) => setAdminFirstName(e.target.value)}
                        placeholder="First name"
                        className="h-10 border-[#D6DCEB] bg-white text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        Last Name <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        value={adminLastName}
                        onChange={(e) => setAdminLastName(e.target.value)}
                        placeholder="Last name"
                        className="h-10 border-[#D6DCEB] bg-white text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        Admin Login Email{" "}
                        <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        type="email"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder="admin@company.com.np"
                        className="h-10 border-[#D6DCEB] bg-white text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        Admin Mobile <span className="text-[#F42902]">*</span>
                      </label>
                      <Input
                        value={adminPhone}
                        onChange={(e) => setAdminPhone(e.target.value)}
                        placeholder="98XXXXXXXX"
                        className="h-10 border-[#D6DCEB] bg-white text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        Password <span className="text-[#F42902]">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                        <Input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min. 8 chars (A-Z, a-z, 0-9, symbol)"
                          className="h-10 border-[#D6DCEB] bg-white pl-9 pr-10 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#162B4C]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#162B4C]">
                        Confirm Password{" "}
                        <span className="text-[#F42902]">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                        <Input
                          type={showPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="h-10 border-[#D6DCEB] bg-white pl-9 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#64748B]">
                    Password must be at least 8 characters and include uppercase,
                    lowercase, digit, and special character.
                  </p>

                  <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-medium text-[#162B4C]">
                    <input
                      type="checkbox"
                      checked={differentContactPerson}
                      onChange={(e) =>
                        setDifferentContactPerson(e.target.checked)
                      }
                      className="h-4 w-4 rounded border-[#D6DCEB] accent-[#162B4C]"
                    />
                    Primary contact person is different from the Company Admin
                  </label>

                  {differentContactPerson && (
                    <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E2E5EF] bg-white p-4 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-[#162B4C]">
                          Contact Name <span className="text-[#F42902]">*</span>
                        </label>
                        <Input
                          value={contactPersonName}
                          onChange={(e) => setContactPersonName(e.target.value)}
                          placeholder="Full name"
                          className="h-10 border-[#D6DCEB] bg-white text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-[#162B4C]">
                          Contact Phone{" "}
                          <span className="text-[#F42902]">*</span>
                        </label>
                        <Input
                          value={contactPersonPhone}
                          onChange={(e) =>
                            setContactPersonPhone(e.target.value)
                          }
                          placeholder="98XXXXXXXX"
                          className="h-10 border-[#D6DCEB] bg-white text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-[#162B4C]">
                          Contact Email{" "}
                          <span className="text-[#F42902]">*</span>
                        </label>
                        <Input
                          type="email"
                          value={contactPersonEmail}
                          onChange={(e) =>
                            setContactPersonEmail(e.target.value)
                          }
                          placeholder="contact@company.com.np"
                          className="h-10 border-[#D6DCEB] bg-white text-sm"
                        />
                      </div>
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* STEP 3: Legal Documents */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-[#E2E5EF] pb-2">
                  <FileText className="h-4 w-4 text-[#22A2EA]" />
                  <h2 className="text-sm font-semibold text-[#162B4C]">
                    Legal &amp; Compliance Documents
                  </h2>
                </div>

                <p className="text-xs text-[#64748B]">
                  Upload multiple page images or a combined PDF per document
                  (PDF, JPG, or PNG, max 5 MB per file).
                </p>

                <div className="space-y-3">
                  {DOCUMENT_SLOTS.map((slot) => {
                    const files = documents[slot.docType] ?? [];
                    const isUploading = uploadingSlot === slot.docType;

                    return (
                      <div
                        key={slot.docType}
                        className="space-y-3 rounded-xl border border-[#D6DCEB] bg-white p-4"
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[13px] font-semibold text-[#162B4C]">
                                {slot.label}
                                {slot.required && (
                                  <span className="ml-0.5 text-[#F42902]">*</span>
                                )}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#64748B]">
                              {slot.hint}
                            </p>
                          </div>

                          <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D6DCEB] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#162B4C] hover:bg-[#EEF2F8]">
                            {isUploading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <UploadCloud className="h-3.5 w-3.5 text-[#22A2EA]" />
                            )}
                            <span>
                              {isUploading
                                ? "Uploading..."
                                : files.length > 0
                                  ? "Add Files"
                                  : "Upload Files"}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              multiple
                              disabled={isUploading}
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.length) {
                                  handleFilesUpload(slot.docType, e.target.files);
                                }
                                e.currentTarget.value = "";
                              }}
                            />
                          </label>
                        </div>

                        {files.length > 0 && (
                          <div className="space-y-2 border-t border-[#E2E5EF] pt-3">
                            {files.map((doc) => {
                              const isReplacing =
                                replacingKey === doc.storagePath;
                              const isImage =
                                doc.mimeType.startsWith("image/");

                              return (
                                <div
                                  key={doc.storagePath}
                                  className="flex flex-col justify-between gap-2 rounded-lg border border-[#E2E5EF] bg-[#FCFBFD] px-3 py-2 sm:flex-row sm:items-center"
                                >
                                  <div className="flex min-w-0 items-center gap-2.5">
                                    {isImage && doc.previewUrl ? (
                                      <img
                                        src={doc.previewUrl}
                                        alt={doc.fileName}
                                        className="h-9 w-9 shrink-0 rounded border border-[#D6DCEB] object-cover bg-white"
                                      />
                                    ) : (
                                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#D6DCEB] bg-white text-[#22A2EA]">
                                        <FileText className="h-4 w-4" />
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <p className="truncate text-xs font-medium text-[#162B4C]">
                                        {doc.fileName}
                                      </p>
                                      <p className="text-[11px] text-[#64748B]">
                                        {formatBytes(doc.sizeBytes)}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex shrink-0 items-center gap-1.5">
                                    {doc.previewUrl && (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewDoc(doc)}
                                        className="inline-flex items-center gap-1 rounded-md border border-[#D6DCEB] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#162B4C] hover:bg-[#F8FAFC]"
                                      >
                                        <Eye className="h-3 w-3 text-[#22A2EA]" />
                                        Preview
                                      </button>
                                    )}

                                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#D6DCEB] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#162B4C] hover:bg-[#F8FAFC]">
                                      {isReplacing ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <RefreshCw className="h-3 w-3 text-[#64748B]" />
                                      )}
                                      <span>
                                        {isReplacing
                                          ? "Replacing..."
                                          : "Replace"}
                                      </span>
                                      <input
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        disabled={isReplacing || isUploading}
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleReplaceFile(
                                              slot.docType,
                                              doc.storagePath,
                                              file
                                            );
                                          }
                                          e.currentTarget.value = "";
                                        }}
                                      />
                                    </label>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        removeDocumentFile(
                                          slot.docType,
                                          doc.storagePath
                                        )
                                      }
                                      disabled={isReplacing}
                                      title="Remove file"
                                      aria-label={`Remove ${doc.fileName}`}
                                      className="rounded-md border border-[#D6DCEB] bg-white p-1.5 text-[#64748B] hover:border-[#F42902]/40 hover:text-[#F42902] disabled:opacity-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 4: Review & Submit */}
            {currentStep === 4 && (
              <div className="space-y-5">
                <div className="flex items-center gap-2 border-b border-[#E2E5EF] pb-2">
                  <ShieldCheck className="h-4 w-4 text-[#22A2EA]" />
                  <h2 className="text-sm font-semibold text-[#162B4C]">
                    Review Your Application
                  </h2>
                </div>

                {/* Company & Legal Summary */}
                <div className="rounded-xl border border-[#E2E5EF] bg-white p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between border-b border-[#E2E5EF] pb-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#162B4C]">
                      1. Company &amp; Address Details
                    </h3>
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#22A2EA] hover:underline"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <ReviewField
                      label="Company Legal Name"
                      value={organizationName}
                    />
                    <ReviewField label="PAN / VAT Number" value={panVat} />
                    <ReviewField
                      label="OCR Registration Number"
                      value={registrationNumber}
                    />
                    <ReviewField label="Head Office Address" value={address} />
                    <ReviewField label="City / Municipality" value={city} />
                    <ReviewField
                      label="Province / Territory"
                      value={territory}
                    />
                    <ReviewField label="Official Phone" value={companyPhone} />
                    <ReviewField label="Official Email" value={companyEmail} />
                  </div>
                </div>

                {/* Admin & Contact Summary */}
                <div className="rounded-xl border border-[#E2E5EF] bg-white p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between border-b border-[#E2E5EF] pb-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#162B4C]">
                      2. Company Admin &amp; Contact Person
                    </h3>
                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#22A2EA] hover:underline"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <ReviewField
                      label="Admin Full Name"
                      value={`${adminFirstName.trim()} ${adminLastName.trim()}`}
                    />
                    <ReviewField label="Admin Login Email" value={adminEmail} />
                    <ReviewField label="Admin Mobile" value={adminPhone} />
                    <ReviewField label="Account Password" value="••••••••" />
                    <ReviewField
                      label="Primary Contact Person"
                      value={
                        differentContactPerson
                          ? `${contactPersonName.trim()} (${contactPersonPhone.trim()} · ${contactPersonEmail.trim()})`
                          : "Same as Company Admin"
                      }
                    />
                  </div>
                </div>

                {/* Documents Summary */}
                <div className="rounded-xl border border-[#E2E5EF] bg-white p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between border-b border-[#E2E5EF] pb-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#162B4C]">
                      3. Uploaded Documents
                    </h3>
                    <button
                      type="button"
                      onClick={() => goToStep(3)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#22A2EA] hover:underline"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {DOCUMENT_SLOTS.map((slot) => {
                      const files = documents[slot.docType] ?? [];
                      return (
                        <div
                          key={slot.docType}
                          className="space-y-1.5 rounded-lg border border-[#E2E5EF] bg-[#FCFBFD] px-3 py-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[#162B4C]">
                              {slot.label}
                              {slot.required && (
                                <span className="ml-0.5 text-[#F42902]">*</span>
                              )}
                            </span>
                            {files.length === 0 ? (
                              <span className="text-xs text-[#64748B]">
                                Not uploaded
                              </span>
                            ) : (
                              <span className="text-[11px] font-medium text-[#2E8B06]">
                                {files.length}{" "}
                                {files.length === 1 ? "file" : "files"} uploaded
                              </span>
                            )}
                          </div>
                          {files.length > 0 && (
                            <ul className="space-y-1 border-t border-[#E2E5EF] pt-1.5">
                              {files.map((doc) => (
                                <li
                                  key={doc.storagePath}
                                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                                >
                                  <span className="truncate font-medium text-[#162B4C]">
                                    {doc.fileName}{" "}
                                    <span className="font-normal text-[#64748B]">
                                      ({formatBytes(doc.sizeBytes)})
                                    </span>
                                  </span>
                                  {doc.previewUrl && (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewDoc(doc)}
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22A2EA] hover:underline"
                                    >
                                      <Eye className="h-3 w-3" />
                                      Preview
                                    </button>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Wizard Navigation Footer */}
            <div className="flex flex-col-reverse gap-3 border-t border-[#E2E5EF] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                {currentStep > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBack}
                    disabled={submitting}
                    className="h-10 w-full border-[#D6DCEB] bg-white text-[#162B4C] hover:bg-[#F8FAFC] sm:w-auto"
                  >
                    <ChevronLeft className="mr-1.5 h-4 w-4" />
                    Back
                  </Button>
                ) : (
                  <span className="text-xs text-[#64748B]">
                    Step 1 of 4
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {currentStep < 4 ? (
                  <Button
                    type="button"
                    onClick={handleNext}
                    disabled={uploadingSlot !== null || replacingKey !== null}
                    className="h-10 w-full bg-[#162B4C] px-6 text-white hover:bg-[#1e3a66] sm:w-auto"
                  >
                    Next Step
                    <ChevronRight className="ml-1.5 h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleSubmit}
                    disabled={
                      submitting ||
                      uploadingSlot !== null ||
                      replacingKey !== null
                    }
                    className="h-10 w-full bg-[#162B4C] px-6 text-white hover:bg-[#1e3a66] sm:w-auto"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting Application...
                      </>
                    ) : (
                      "Submit Application"
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {previewDoc?.previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#D6DCEB] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#E2E5EF] px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#162B4C]">
                  {previewDoc.fileName}
                </p>
                <p className="text-xs text-[#64748B]">
                  {formatBytes(previewDoc.sizeBytes)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={previewDoc.previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-[#D6DCEB] px-2.5 py-1.5 text-xs font-medium text-[#162B4C] hover:bg-[#F8FAFC]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  aria-label="Close preview"
                  className="rounded-md border border-[#D6DCEB] p-1.5 text-[#64748B] hover:text-[#162B4C]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-[#F8FAFC] p-4">
              {previewDoc.mimeType === "application/pdf" ? (
                <iframe
                  src={previewDoc.previewUrl}
                  title={previewDoc.fileName}
                  className="h-[70vh] w-full rounded border border-[#E2E5EF] bg-white"
                />
              ) : (
                <img
                  src={previewDoc.previewUrl}
                  alt={previewDoc.fileName}
                  className="mx-auto max-h-[70vh] w-auto max-w-full rounded border border-[#E2E5EF] bg-white object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
