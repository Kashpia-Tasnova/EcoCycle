
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Edit3,
  LayoutDashboard,
  Leaf,
  Loader2,
  LogOut,
  MapPin,
  MapPinned,
  Mail,
  Menu,
  Package,
  Phone,
  Plus,
  Recycle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import { authClient } from "@/lib/auth-client";
import { authenticatedFetch } from "@/lib/api";

interface AdminProfile {
  id?: string;
  name?: string;
  email?: string;
  image?: string | null;
  role?: string;
}

interface RecyclingCenter {
  _id: string;
  name: string;
  address: string;
  city: string;
  district: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  acceptedMaterials: string[];
  description?: string;
  isActive: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

interface RecyclingCenterForm {
  name: string;
  address: string;
  city: string;
  district: string;
  contactPerson: string;
  phone: string;
  email: string;
  acceptedMaterials: string[];
  description: string;
}

type StatusFilter = "all" | "active" | "inactive";

const emptyForm: RecyclingCenterForm = {
  name: "",
  address: "",
  city: "",
  district: "",
  contactPerson: "",
  phone: "",
  email: "",
  acceptedMaterials: [],
  description: "",
};

const navigationItems = [
  { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
  {
    label: "Collection Requests",
    href: "/admin/requests",
    icon: ClipboardList,
  },
  {
    label: "Waste Categories",
    href: "/admin/categories",
    icon: Package,
  },
  { label: "Pricing", href: "/admin/pricing", icon: Wallet },
  { label: "Operators", href: "/admin/operators", icon: Users },
  { label: "Service Areas", href: "/admin/areas", icon: MapPin },
  {
    label: "Recycling Centers",
    href: "/admin/recycling-centers",
    icon: Recycle,
  },
  { label: "My Profile", href: "/admin/profile", icon: UserRound },
];

const materialSuggestions = [
  "Plastic",
  "Paper",
  "Cardboard",
  "Glass",
  "Metal",
  "Aluminum",
  "Steel",
  "Organic Waste",
  "Electronic Waste",
  "Textiles",
  "Rubber",
];

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function formatDate(value?: string | Date) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-7">
      <div className="h-8 w-56 rounded-lg bg-[#EAEAE2]" />
      <div className="h-4 w-80 max-w-full rounded bg-[#EEEEEA]" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-28 rounded-2xl border border-[#EEEDE6] bg-white"
          />
        ))}
      </div>

      <div className="h-16 rounded-2xl bg-[#EEEEEA]" />

      <div className="space-y-3">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-24 rounded-2xl border border-[#EEEDE6] bg-white"
          />
        ))}
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  accent: "olive" | "green" | "amber";
}) {
  const accentClasses = {
    olive: "bg-[#EEF1E9] text-[#3F5E2A]",
    green: "bg-[#EAF4EA] text-[#397346]",
    amber: "bg-[#FBF1E5] text-[#B45309]",
  };

  return (
    <div className="rounded-2xl border border-[#EEEDE6] bg-white p-5 shadow-[0_3px_15px_rgba(40,70,21,0.035)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#929589]">
            {title}
          </p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#26351F]">
            {value}
          </p>
          <p className="mt-1 text-xs text-[#858B7D]">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${accentClasses[accent]}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function RecyclingCenterModal({
  open,
  editingCenter,
  saving,
  onClose,
  onSave,
}: {
  open: boolean;
  editingCenter: RecyclingCenter | null;
  saving: boolean;
  onClose: () => void;
  onSave: (form: RecyclingCenterForm) => Promise<void>;
}) {
  const [form, setForm] = useState<RecyclingCenterForm>(emptyForm);
  const [materialInput, setMaterialInput] = useState("");

  useEffect(() => {
    if (!open) return;

    if (editingCenter) {
      setForm({
        name: editingCenter.name || "",
        address: editingCenter.address || "",
        city: editingCenter.city || "",
        district: editingCenter.district || "",
        contactPerson: editingCenter.contactPerson || "",
        phone: editingCenter.phone || "",
        email: editingCenter.email || "",
        acceptedMaterials: editingCenter.acceptedMaterials || [],
        description: editingCenter.description || "",
      });
    } else {
      setForm(emptyForm);
    }

    setMaterialInput("");
  }, [open, editingCenter]);

  const updateField = (
    field: keyof RecyclingCenterForm,
    value: string
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const addMaterial = (value: string) => {
    const material = value.trim();

    if (!material) return;

    const exists = form.acceptedMaterials.some(
      (item) => item.toLowerCase() === material.toLowerCase()
    );

    if (exists) {
      toast.error("This material has already been added.");
      return;
    }

    setForm((current) => ({
      ...current,
      acceptedMaterials: [...current.acceptedMaterials, material],
    }));

    setMaterialInput("");
  };

  const removeMaterial = (material: string) => {
    setForm((current) => ({
      ...current,
      acceptedMaterials: current.acceptedMaterials.filter(
        (item) => item !== material
      ),
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.name.trim()) {
      toast.error("Please enter the recycling center name.");
      return;
    }

    if (!form.address.trim()) {
      toast.error("Please enter the center address.");
      return;
    }

    if (!form.city.trim() || !form.district.trim()) {
      toast.error("Please enter both city and district.");
      return;
    }

    if (form.acceptedMaterials.length === 0) {
      toast.error("Add at least one accepted material.");
      return;
    }

    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      toast.error("Please enter a valid email address.");
      return;
    }

    await onSave({
      ...form,
      name: form.name.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      district: form.district.trim(),
      contactPerson: form.contactPerson.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      description: form.description.trim(),
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#172014]/55 p-3 backdrop-blur-[3px] sm:p-5">
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="my-auto flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#EEEDE6] bg-[#FAF9F4] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EEEDE6] bg-white px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#829078]">
                  Recycling management
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#284615]">
                  {editingCenter
                    ? "Edit Recycling Center"
                    : "Add Recycling Center"}
                </h2>
                <p className="mt-1 text-xs text-[#858B7D]">
                  Enter the center information and accepted materials.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-xl p-2 text-[#777E70] transition hover:bg-[#F1F2EC] hover:text-[#284615] disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5544]">
                    Center name <span className="text-[#B45309]">*</span>
                  </label>
                  <input
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="Enter recycling center name"
                    maxLength={120}
                    className="w-full rounded-xl border border-[#E5E6DC] bg-white px-4 py-3 text-sm text-[#35412E] outline-none transition placeholder:text-[#A5A99E] focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5544]">
                    Full address <span className="text-[#B45309]">*</span>
                  </label>
                  <input
                    value={form.address}
                    onChange={(event) =>
                      updateField("address", event.target.value)
                    }
                    placeholder="Street, building, area..."
                    maxLength={250}
                    className="w-full rounded-xl border border-[#E5E6DC] bg-white px-4 py-3 text-sm text-[#35412E] outline-none transition placeholder:text-[#A5A99E] focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5544]">
                    City <span className="text-[#B45309]">*</span>
                  </label>
                  <input
                    value={form.city}
                    onChange={(event) =>
                      updateField("city", event.target.value)
                    }
                    placeholder="Enter city"
                    maxLength={80}
                    className="w-full rounded-xl border border-[#E5E6DC] bg-white px-4 py-3 text-sm text-[#35412E] outline-none transition placeholder:text-[#A5A99E] focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5544]">
                    District <span className="text-[#B45309]">*</span>
                  </label>
                  <input
                    value={form.district}
                    onChange={(event) =>
                      updateField("district", event.target.value)
                    }
                    placeholder="Enter district"
                    maxLength={80}
                    className="w-full rounded-xl border border-[#E5E6DC] bg-white px-4 py-3 text-sm text-[#35412E] outline-none transition placeholder:text-[#A5A99E] focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                    required
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#E8E9DF] bg-white p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Recycle size={16} className="text-[#526D40]" />
                  <h3 className="text-sm font-bold text-[#35412E]">
                    Accepted materials
                    <span className="ml-1 text-[#B45309]">*</span>
                  </h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  {form.acceptedMaterials.map((material) => (
                    <span
                      key={material}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5D5] bg-[#F0F4EC] px-3 py-1.5 text-xs font-semibold text-[#3F5E2A]"
                    >
                      {material}
                      <button
                        type="button"
                        onClick={() => removeMaterial(material)}
                        className="rounded-full p-0.5 transition hover:bg-[#DCE5D5]"
                        aria-label={`Remove ${material}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}

                  {form.acceptedMaterials.length === 0 && (
                    <p className="py-1 text-xs text-[#929589]">
                      No materials added yet.
                    </p>
                  )}
                </div>

                <div className="mt-4 flex gap-2">
                  <input
                    value={materialInput}
                    onChange={(event) => setMaterialInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addMaterial(materialInput);
                      }
                    }}
                    placeholder="Type a material and press Add"
                    maxLength={60}
                    className="min-w-0 flex-1 rounded-xl border border-[#E5E6DC] bg-[#FAF9F4] px-3 py-2.5 text-sm text-[#35412E] outline-none placeholder:text-[#A5A99E] focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                  />
                  <button
                    type="button"
                    onClick={() => addMaterial(materialInput)}
                    className="rounded-xl bg-[#284615] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                  >
                    Add
                  </button>
                </div>

                <div className="mt-3">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#929589]">
                    Quick add
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {materialSuggestions.map((material) => {
                      const selected = form.acceptedMaterials.some(
                        (item) =>
                          item.toLowerCase() === material.toLowerCase()
                      );

                      return (
                        <button
                          key={material}
                          type="button"
                          disabled={selected}
                          onClick={() => addMaterial(material)}
                          className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                            selected
                              ? "border-[#DCE5D5] bg-[#F0F4EC] text-[#829078]"
                              : "border-[#E8E9DF] bg-white text-[#697262] hover:border-[#A8B99B] hover:text-[#284615]"
                          }`}
                        >
                          {selected ? "✓ " : "+ "}
                          {material}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5544]">
                    Contact person
                  </label>
                  <input
                    value={form.contactPerson}
                    onChange={(event) =>
                      updateField("contactPerson", event.target.value)
                    }
                    placeholder="Contact person's name"
                    maxLength={100}
                    className="w-full rounded-xl border border-[#E5E6DC] bg-white px-4 py-3 text-sm text-[#35412E] outline-none transition placeholder:text-[#A5A99E] focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5544]">
                    Phone number
                  </label>
                  <input
                    value={form.phone}
                    onChange={(event) =>
                      updateField("phone", event.target.value)
                    }
                    placeholder="Enter phone number"
                    maxLength={30}
                    className="w-full rounded-xl border border-[#E5E6DC] bg-white px-4 py-3 text-sm text-[#35412E] outline-none transition placeholder:text-[#A5A99E] focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5544]">
                    Email address
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    placeholder="center@example.com"
                    maxLength={150}
                    className="w-full rounded-xl border border-[#E5E6DC] bg-white px-4 py-3 text-sm text-[#35412E] outline-none transition placeholder:text-[#A5A99E] focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5544]">
                    Description
                  </label>
                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    placeholder="Add details about this recycling center..."
                    rows={3}
                    maxLength={500}
                    className="w-full resize-none rounded-xl border border-[#E5E6DC] bg-white px-4 py-3 text-sm text-[#35412E] outline-none transition placeholder:text-[#A5A99E] focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                  />
                  <p className="mt-1 text-right text-[10px] text-[#929589]">
                    {form.description.length}/500
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-[#E8E9DF] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="rounded-xl border border-[#DDE0D5] bg-white px-5 py-3 text-sm font-semibold text-[#596451] transition hover:bg-[#F4F5EF] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}
                  {saving
                    ? "Saving..."
                    : editingCenter
                      ? "Save Changes"
                      : "Create Center"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function DeleteConfirmationModal({
  center,
  deleting,
  onClose,
  onConfirm,
}: {
  center: RecyclingCenter | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <AnimatePresence>
      {center && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#172014]/55 p-4 backdrop-blur-[3px]">
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            className="w-full max-w-md rounded-2xl border border-[#EEEDE6] bg-white p-6 shadow-2xl"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF0E8] text-[#B45309]">
              <Trash2 size={22} />
            </div>

            <h3 className="mt-4 text-center text-lg font-bold text-[#2D3B27]">
              Delete recycling center?
            </h3>

            <p className="mt-2 text-center text-sm leading-6 text-[#7E8577]">
              Are you sure you want to delete{" "}
              <span className="font-bold text-[#35412E]">{center.name}</span>?
              This action cannot be undone.
            </p>

            <p className="mt-3 rounded-xl bg-[#FBF5EC] p-3 text-xs leading-5 text-[#95652F]">
              If this center is already linked to a waste request, the server
              will prevent deletion. You can deactivate it instead.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={deleting}
                className="flex-1 rounded-xl border border-[#E5E6DC] px-4 py-3 text-sm font-semibold text-[#596451] transition hover:bg-[#F7F7F2] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={onConfirm}
                disabled={deleting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#A94731] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#913A28] disabled:opacity-60"
              >
                {deleting && <Loader2 size={15} className="animate-spin" />}
                {deleting ? "Deleting..." : "Delete Center"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default function AdminRecyclingCentersPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending: sessionPending } = authClient.useSession();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCenter, setEditingCenter] = useState<RecyclingCenter | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<RecyclingCenter | null>(
    null
  );

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const currentUser = session?.user as
    | {
        id: string;
        name?: string;
        email?: string;
        role?: string;
        phone?: string;
        image?: string | null;
      }
    | undefined;

  const loadCenters = useCallback(async () => {
    try {
      setLoading(true);

      const response = await authenticatedFetch("/api/recycling-centers");
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load recycling centers.");
      }

      setCenters(Array.isArray(result.data) ? result.data : []);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to load recycling centers."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionPending) return;

    if (!session?.user) {
      router.replace("/login");
      return;
    }

    const role = currentUser?.role?.toLowerCase();

    if (role !== "admin") {
      toast.error("You do not have permission to access this page.");
      router.replace(
        role === "operator" ? "/operator/dashboard" : "/customer/dashboard"
      );
      return;
    }

    setProfile({
      id: currentUser?.id,
      name: currentUser?.name || "Administrator",
      email: currentUser?.email || "",
      image: currentUser?.image || null,
      role,
    });

    void loadCenters();
  }, [sessionPending, session, currentUser, router, loadCenters]);

  const stats = useMemo(() => {
    const total = centers.length;
    const active = centers.filter((center) => center.isActive).length;
    const inactive = total - active;

    return { total, active, inactive };
  }, [centers]);

  const filteredCenters = useMemo(() => {
    const query = search.trim().toLowerCase();

    return centers.filter((center) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && center.isActive) ||
        (statusFilter === "inactive" && !center.isActive);

      const searchableText = [
        center.name,
        center.address,
        center.city,
        center.district,
        center.contactPerson,
        center.phone,
        center.email,
        ...(center.acceptedMaterials || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!query || searchableText.includes(query));
    });
  }, [centers, search, statusFilter]);

  const openCreateModal = () => {
    setEditingCenter(null);
    setModalOpen(true);
  };

  const openEditModal = (center: RecyclingCenter) => {
    setEditingCenter(center);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingCenter(null);
  };

  const saveCenter = async (form: RecyclingCenterForm) => {
    try {
      setSaving(true);

      const isEditing = Boolean(editingCenter);
      const url = isEditing
        ? `/api/recycling-centers/${editingCenter!._id}`
        : "/api/recycling-centers";

      const response = await authenticatedFetch(url, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            `Unable to ${isEditing ? "update" : "create"} recycling center.`
        );
      }

      toast.success(
        isEditing
          ? "Recycling center updated successfully."
          : "Recycling center created successfully."
      );

      setModalOpen(false);
      setEditingCenter(null);
      await loadCenters();
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save recycling center."));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (center: RecyclingCenter) => {
    try {
      setUpdatingId(center._id);

      const response = await authenticatedFetch(
        `/api/recycling-centers/${center._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !center.isActive }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update recycling center status."
        );
      }

      setCenters((current) =>
        current.map((item) =>
          item._id === center._id
            ? { ...item, isActive: !center.isActive }
            : item
        )
      );

      toast.success(
        center.isActive
          ? "Recycling center deactivated."
          : "Recycling center activated."
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Unable to update recycling center status.")
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const deleteCenter = async () => {
    if (!deleteTarget) return;

    try {
      setDeleting(true);

      const response = await authenticatedFetch(
        `/api/recycling-centers/${deleteTarget._id}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to delete recycling center.");
      }

      setCenters((current) =>
        current.filter((item) => item._id !== deleteTarget._id)
      );

      toast.success("Recycling center deleted successfully.");
      setDeleteTarget(null);
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Unable to delete this recycling center. Try deactivating it instead."
        )
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      router.replace("/login");
    } catch {
      toast.error("Unable to log out. Please try again.");
    }
  };

  const displayName = profile?.name || "Administrator";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const SidebarContent = () => (
    <>
      <div className="mb-7 flex items-center gap-3 px-2">
        <div className="relative h-[38px] w-[38px] shrink-0">
          <Image
            src="/images/ecocycle-logo.png"
            alt="EcoCycle"
            fill
            className="object-contain"
            priority
          />
        </div>

        <div>
          <p className="text-base font-extrabold tracking-tight text-[#284615]">
            EcoCycle
          </p>
          <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#929589]">
            Admin Workspace
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#A0A497]">
          Workspace
        </p>

        <nav className="space-y-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#EDF2E8] text-[#284615]"
                    : "text-[#70796A] hover:bg-[#F7F7F2] hover:text-[#284615]"
                }`}
              >
                <Icon size={17} strokeWidth={active ? 2.3 : 1.8} />
                <span>{item.label}</span>

                {active && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#557641]" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-5 w-full min-w-0 rounded-xl bg-[#F5F4EF] p-3.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6EBDD] text-[#284615]">
          <Leaf size={17} />
        </div>

        <p className="mt-2.5 whitespace-normal break-words text-[13px] font-bold leading-5 text-[#284615]">
          Managing a greener future.
        </p>

        <p className="mt-1 whitespace-normal break-words text-[11px] leading-[18px] text-[#74796D]">
          Keep EcoCycle operations organized and running smoothly.
        </p>
      </div>
    </>
  );

  if (sessionPending || (loading && !profile)) {
    return (
      <div className="min-h-screen bg-[#FAF9F4]">
        <div className="flex min-h-screen">
          <aside className="hidden w-64 border-r border-[#E8E6DC] bg-white lg:block" />
          <main className="flex-1 p-6 sm:p-9">
            <PageSkeleton />
          </main>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F4]">
        <Loader2 className="animate-spin text-[#557641]" size={28} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#35412E]">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[#E8E6DC] bg-white px-4 py-5 lg:flex">
          <SidebarContent />
        </aside>

        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.button
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 z-50 bg-[#172014]/45 backdrop-blur-[2px] lg:hidden"
                aria-label="Close navigation"
              />

              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ duration: 0.22 }}
                className="fixed inset-y-0 left-0 z-[60] flex w-[280px] flex-col border-r border-[#E9EAE2] bg-white px-4 py-5 shadow-xl lg:hidden"
              >
                <div className="absolute right-3 top-5 z-10">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg p-2 text-[#788071] hover:bg-[#F1F3ED]"
                  >
                    <X size={18} />
                  </button>
                </div>

                <SidebarContent />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E9EAE2] bg-white/95 px-4 backdrop-blur-md sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl p-2 text-[#596451] transition hover:bg-[#F1F3ED] lg:hidden"
                aria-label="Open navigation"
              >
                <Menu size={21} />
              </button>

              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#35412E]">
                  Recycling Centers
                </p>
                <p className="hidden text-[11px] text-[#929589] sm:block">
                  Manage recycling facilities and accepted materials
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationOpen((value) => !value);
                    setProfileMenuOpen(false);
                  }}
                  className="relative rounded-xl p-2.5 text-[#788071] transition hover:bg-[#F1F3ED] hover:text-[#284615]"
                  aria-label="Notifications"
                >
                  <Bell size={19} />
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#B45309]" />
                </button>

                <AnimatePresence>
                  {notificationOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-[#E9EAE2] bg-white p-4 shadow-xl"
                    >
                      <p className="text-sm font-bold text-[#35412E]">
                        Notifications
                      </p>
                      <p className="mt-2 text-xs leading-5 text-[#858B7D]">
                        You are all caught up. New platform notifications will
                        appear here.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((value) => !value);
                    setNotificationOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl p-1.5 pr-2 transition hover:bg-[#F4F5EF]"
                >
                  <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-[#EAF0E5] text-xs font-bold text-[#3F5E2A]">
                    {profile.image ? (
                      <Image
                        src={profile.image}
                        alt={displayName}
                        width={36}
                        height={36}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      initials
                    )}
                  </div>

                  <div className="hidden text-left sm:block">
                    <p className="max-w-[125px] truncate text-xs font-bold text-[#35412E]">
                      {displayName}
                    </p>
                    <p className="text-[10px] text-[#929589]">
                      Administrator
                    </p>
                  </div>

                  <ChevronDown size={15} className="text-[#8B9284]" />
                </button>

                <AnimatePresence>
                  {profileMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-xl border border-[#E9EAE2] bg-white shadow-xl"
                    >
                      <div className="border-b border-[#EEEDE6] px-4 py-3">
                        <p className="truncate text-sm font-bold text-[#35412E]">
                          {displayName}
                        </p>
                        <p className="truncate text-[11px] text-[#929589]">
                          {profile.email}
                        </p>
                        <span className="mt-2 inline-flex rounded-md bg-[#EAF0E5] px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-[#3F5E2A]">
                          Admin
                        </span>
                      </div>

                      <Link
                        href="/admin/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 text-xs font-semibold text-[#596451] transition hover:bg-[#F4F5EF] hover:text-[#284615]"
                      >
                        <UserRound size={16} />
                        My Profile
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 border-t border-[#EEEDE6] px-4 py-3 text-xs font-semibold text-[#A45A49] transition hover:bg-[#FBF0EC]"
                      >
                        <LogOut size={16} />
                        Log out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </header>

          <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9">
            <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#829078]">
                  <span>Admin workspace</span>
                  <span className="text-[#C5C9BD]">/</span>
                  <span>Management</span>
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight text-[#284615] sm:text-[30px]">
                  Recycling Centers
                </h1>

                <p className="mt-2 max-w-xl text-sm leading-6 text-[#818879]">
                  Manage recycling facilities, their contact information, and
                  the waste materials they accept.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadCenters()}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E0E3D9] bg-white px-4 py-3 text-xs font-bold text-[#596451] transition hover:bg-[#F4F5EF] disabled:opacity-50"
                >
                  <RefreshCw
                    size={15}
                    className={loading ? "animate-spin" : ""}
                  />
                  Refresh
                </button>

                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#284615] px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#3F5E2A]"
                >
                  <Plus size={16} />
                  Add Recycling Center
                </button>
              </div>
            </div>

            {loading ? (
              <PageSkeleton />
            ) : (
              <>
                <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <StatCard
                    title="Total Centers"
                    value={stats.total}
                    description="All registered facilities"
                    icon={Building2}
                    accent="olive"
                  />
                  <StatCard
                    title="Active Centers"
                    value={stats.active}
                    description="Available for recycling assignments"
                    icon={CheckCircle2}
                    accent="green"
                  />
                  <StatCard
                    title="Inactive Centers"
                    value={stats.inactive}
                    description="Currently unavailable"
                    icon={XCircle}
                    accent="amber"
                  />
                </div>

                <section className="overflow-hidden rounded-2xl border border-[#EEEDE6] bg-white shadow-[0_3px_15px_rgba(40,70,21,0.035)]">
                  <div className="border-b border-[#EEEDE6] p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <h2 className="text-base font-bold text-[#35412E]">
                          All Recycling Centers
                        </h2>
                        <p className="mt-1 text-xs text-[#929589]">
                          {filteredCenters.length}{" "}
                          {filteredCenters.length === 1 ? "center" : "centers"}{" "}
                          found
                        </p>
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative min-w-0 sm:w-64">
                          <Search
                            size={16}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9BA194]"
                          />
                          <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search centers..."
                            className="w-full rounded-xl border border-[#E5E6DC] bg-[#FAF9F4] py-2.5 pl-9 pr-3 text-xs text-[#35412E] outline-none transition placeholder:text-[#A5A99E] focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                          />
                        </div>

                        <div className="relative min-w-[150px]">
                          <select
                            value={statusFilter}
                            onChange={(event) =>
                              setStatusFilter(
                                event.target.value as StatusFilter
                              )
                            }
                            aria-label="Filter recycling centers by status"
                            className="w-full appearance-none rounded-xl border border-[#E5E6DC] bg-[#FAF9F4] px-4 py-2.5 pr-10 text-xs font-bold text-[#596451] outline-none transition focus:border-[#82966F] focus:ring-2 focus:ring-[#284615]/10"
                          >
                            <option value="all">All</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>

                          <ChevronDown
                            size={15}
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#858B7D]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {filteredCenters.length === 0 ? (
                    <div className="px-5 py-16 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF1E9] text-[#557641]">
                        <Recycle size={25} />
                      </div>

                      <h3 className="mt-4 text-sm font-bold text-[#35412E]">
                        {centers.length === 0
                          ? "No recycling centers yet"
                          : "No matching recycling centers"}
                      </h3>

                      <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-[#929589]">
                        {centers.length === 0
                          ? "Create your first recycling center to make it available for operator recycling assignments."
                          : "Try another search term or change the status filter."}
                      </p>

                      {centers.length === 0 ? (
                        <button
                          type="button"
                          onClick={openCreateModal}
                          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#284615] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#3F5E2A]"
                        >
                          <Plus size={15} />
                          Add First Center
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSearch("");
                            setStatusFilter("all");
                          }}
                          className="mt-5 text-xs font-bold text-[#3F5E2A] underline underline-offset-4"
                        >
                          Clear filters
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="hidden overflow-x-auto md:block">
                        <table className="w-full min-w-[900px] border-collapse text-left">
                          <thead>
                            <tr className="border-b border-[#EEEDE6] bg-[#FAFAF6]">
                              <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#929589]">
                                Recycling Center
                              </th>
                              <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#929589]">
                                Location
                              </th>
                              <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#929589]">
                                Accepted Materials
                              </th>
                              <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#929589]">
                                Contact
                              </th>
                              <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#929589]">
                                Status
                              </th>
                              <th className="px-5 py-4 text-right text-[10px] font-bold uppercase tracking-wider text-[#929589]">
                                Actions
                              </th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-[#F0F0E9]">
                            {filteredCenters.map((center) => (
                              <tr
                                key={center._id}
                                className="transition hover:bg-[#FCFCF9]"
                              >
                                <td className="px-5 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF1E9] text-[#557641]">
                                      <Building2 size={19} />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="max-w-[190px] truncate text-xs font-bold text-[#35412E]">
                                        {center.name}
                                      </p>
                                      <p className="mt-1 text-[10px] text-[#929589]">
                                        Added {formatDate(center.createdAt)}
                                      </p>
                                    </div>
                                  </div>
                                </td>

                                <td className="px-5 py-4">
                                  <p className="max-w-[180px] text-xs font-semibold text-[#596451]">
                                    {center.city}, {center.district}
                                  </p>
                                  <p className="mt-1 max-w-[180px] truncate text-[10px] text-[#929589]">
                                    {center.address}
                                  </p>
                                </td>

                                <td className="px-5 py-4">
                                  <div className="flex max-w-[220px] flex-wrap gap-1">
                                    {(center.acceptedMaterials || [])
                                      .slice(0, 3)
                                      .map((material) => (
                                        <span
                                          key={material}
                                          className="rounded-md bg-[#F0F3EC] px-2 py-1 text-[9px] font-semibold text-[#557044]"
                                        >
                                          {material}
                                        </span>
                                      ))}
                                    {(center.acceptedMaterials || []).length >
                                      3 && (
                                      <span className="rounded-md bg-[#F4F4EF] px-2 py-1 text-[9px] font-semibold text-[#858B7D]">
                                        +
                                        {center.acceptedMaterials.length - 3}
                                      </span>
                                    )}
                                  </div>
                                </td>

                                <td className="px-5 py-4">
                                  <p className="text-xs font-semibold text-[#596451]">
                                    {center.contactPerson || "—"}
                                  </p>
                                  <p className="mt-1 text-[10px] text-[#929589]">
                                    {center.phone ||
                                      center.email ||
                                      "No contact"}
                                  </p>
                                </td>

                                <td className="px-5 py-4">
                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-bold ${
                                      center.isActive
                                        ? "bg-[#EAF4EA] text-[#397346]"
                                        : "bg-[#F3F1EC] text-[#858174]"
                                    }`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        center.isActive
                                          ? "bg-[#4B9459]"
                                          : "bg-[#A7A294]"
                                      }`}
                                    />
                                    {center.isActive ? "Active" : "Inactive"}
                                  </span>
                                </td>

                                <td className="px-5 py-4">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(center)}
                                      className="rounded-lg p-2 text-[#697762] transition hover:bg-[#EDF1E8] hover:text-[#284615]"
                                      title="Edit center"
                                    >
                                      <Edit3 size={15} />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => void toggleStatus(center)}
                                      disabled={updatingId === center._id}
                                      className="rounded-lg p-2 text-[#697762] transition hover:bg-[#F4F1E9] hover:text-[#8A672E] disabled:opacity-50"
                                      title={
                                        center.isActive
                                          ? "Deactivate center"
                                          : "Activate center"
                                      }
                                    >
                                      {updatingId === center._id ? (
                                        <Loader2
                                          size={15}
                                          className="animate-spin"
                                        />
                                      ) : center.isActive ? (
                                        <XCircle size={15} />
                                      ) : (
                                        <CheckCircle2 size={15} />
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget(center)}
                                      className="rounded-lg p-2 text-[#A16D60] transition hover:bg-[#FBF0EC] hover:text-[#A94731]"
                                      title="Delete center"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="space-y-3 p-3 md:hidden">
                        {filteredCenters.map((center) => (
                          <div
                            key={center._id}
                            className="rounded-xl border border-[#EEEDE6] bg-white p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF1E9] text-[#557641]">
                                  <Building2 size={19} />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-sm font-bold text-[#35412E]">
                                    {center.name}
                                  </h3>
                                  <p className="mt-1 text-[10px] text-[#929589]">
                                    Added {formatDate(center.createdAt)}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold ${
                                  center.isActive
                                    ? "bg-[#EAF4EA] text-[#397346]"
                                    : "bg-[#F3F1EC] text-[#858174]"
                                }`}
                              >
                                {center.isActive ? "Active" : "Inactive"}
                              </span>
                            </div>

                            <div className="mt-4 space-y-2 border-t border-[#F0F0E9] pt-3">
                              <div className="flex items-start gap-2 text-xs text-[#737C6E]">
                                <MapPinned
                                  size={14}
                                  className="mt-0.5 shrink-0 text-[#829078]"
                                />
                                <span>
                                  {center.address}, {center.city},{" "}
                                  {center.district}
                                </span>
                              </div>

                              {center.contactPerson && (
                                <div className="flex items-center gap-2 text-xs text-[#737C6E]">
                                  <UserRound
                                    size={14}
                                    className="shrink-0 text-[#829078]"
                                  />
                                  {center.contactPerson}
                                </div>
                              )}

                              {center.phone && (
                                <div className="flex items-center gap-2 text-xs text-[#737C6E]">
                                  <Phone
                                    size={14}
                                    className="shrink-0 text-[#829078]"
                                  />
                                  {center.phone}
                                </div>
                              )}

                              {center.email && (
                                <div className="flex min-w-0 items-center gap-2 text-xs text-[#737C6E]">
                                  <Mail
                                    size={14}
                                    className="shrink-0 text-[#829078]"
                                  />
                                  <span className="truncate">
                                    {center.email}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="mt-3">
                              <p className="mb-2 text-[9px] font-bold uppercase tracking-wider text-[#929589]">
                                Accepted materials
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {(center.acceptedMaterials || []).map(
                                  (material) => (
                                    <span
                                      key={material}
                                      className="rounded-md bg-[#F0F3EC] px-2 py-1 text-[10px] font-semibold text-[#557044]"
                                    >
                                      {material}
                                    </span>
                                  )
                                )}
                              </div>
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2 border-t border-[#F0F0E9] pt-3">
                              <button
                                type="button"
                                onClick={() => openEditModal(center)}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E5E6DC] px-3 py-2.5 text-[11px] font-bold text-[#596451] transition hover:bg-[#F4F5EF]"
                              >
                                <Edit3 size={13} />
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => void toggleStatus(center)}
                                disabled={updatingId === center._id}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E5E6DC] px-3 py-2.5 text-[11px] font-bold text-[#596451] transition hover:bg-[#F4F5EF] disabled:opacity-50"
                              >
                                {updatingId === center._id ? (
                                  <Loader2
                                    size={13}
                                    className="animate-spin"
                                  />
                                ) : center.isActive ? (
                                  <XCircle size={13} />
                                ) : (
                                  <CheckCircle2 size={13} />
                                )}
                                {center.isActive ? "Deactivate" : "Activate"}
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeleteTarget(center)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#F0DDD7] px-3 py-2.5 text-[11px] font-bold text-[#A94731] transition hover:bg-[#FBF0EC]"
                              >
                                <Trash2 size={13} />
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </section>

                <div className="mt-5 flex flex-col gap-2 rounded-xl border border-[#E8E9DF] bg-[#F4F5EF] p-4 sm:flex-row sm:items-center">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#557641]">
                    <ShieldCheck size={18} />
                  </div>
                  <p className="text-xs leading-5 text-[#747D6D]">
                    <span className="font-bold text-[#526447]">
                      Operator availability:
                    </span>{" "}
                    Only active recycling centers are displayed in the
                    operator&apos;s recycling management form. Deactivated
                    centers will no longer be available for new assignments.
                  </p>
                </div>
              </>
            )}
          </main>
{/* Footer */}
<footer className="mx-4 mt-5 grid grid-cols-1 items-center gap-3 border-t border-[#E8E6DC] bg-[#FAF9F4] pb-3 pt-5 text-center text-[11px] font-normal text-[#929589] sm:mx-6 sm:grid-cols-3 lg:mx-8">
  <div className="hidden sm:block" />

  <p className="text-center">
    © {new Date().getFullYear()} EcoCycle. Building a cleaner tomorrow,
    together.
  </p>

  <div className="flex justify-center sm:justify-end">
    <Link
      href="/"
      className="text-[11px] font-normal text-[#929589] transition-colors hover:text-[#556349]"
    >
      Public Website
    </Link>
  </div>
</footer>
        </div>
      </div>

      <RecyclingCenterModal
        open={modalOpen}
        editingCenter={editingCenter}
        saving={saving}
        onClose={closeModal}
        onSave={saveCenter}
      />

      <DeleteConfirmationModal
        center={deleteTarget}
        deleting={deleting}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={deleteCenter}
      />
    </div>
  );
}
