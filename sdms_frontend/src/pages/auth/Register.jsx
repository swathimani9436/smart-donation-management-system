import { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  HeartHandshake,
  UserPlus,
  Building2,
  Mail,
  Phone,
  MapPin,
  Lock,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ORG_TYPES = [
  'Charitable Trust',
  'Foundation',
  'Educational Institution',
  'Healthcare',
  'Food Bank',
  'Shelter Home',
  'Orphanage',
  'Old Age Home',
  'Women Welfare',
  'Child Welfare',
  'Disability Support',
  'Disaster Relief',
  'Animal Welfare',
  'Environmental',
  'Community Development',
  'Blood Bank',
  'Other',
];

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

const ALLOWED_EMAIL_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'sastra.ac.in',
  'src.sastra.edu',
];

const COMMON_EMAIL_TYPOS = [
  'gamil.com',
  'gmial.com',
  'gnail.com',
  'gmail.co',
  'gmail.con',
  'yaho.com',
  'yahoo.co',
  'outlok.com',
  'hotnail.com',
  'mail.com',
];

export default function Register() {
  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState('donor');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    resetField,
    formState: { errors },
  } = useForm({
    defaultValues: {
      state: 'Tamil Nadu',
    },
  });

  const password = watch('password');

  const registrationMessage = useMemo(() => {
    return role === 'ngo'
      ? 'Example: NGO-2026-000001 after successful NGO registration.'
      : 'Example: DON-2026-000001 after successful donor registration.';
  }, [role]);

  const handleRoleChange = (selectedRole) => {
    setRole(selectedRole);

    if (selectedRole === 'donor') {
      resetField('organizationType');
    }
  };
const validateEmailDomain = (email) => {
  const domain = email.split('@')[1]?.toLowerCase();

  if (!domain) return 'Enter a valid email address';

  if (COMMON_EMAIL_TYPOS.includes(domain)) {
    return 'Please enter a valid email like gmail.com, yahoo.com, outlook.com, or college email.';
  }

  if (!ALLOWED_EMAIL_DOMAINS.includes(domain)) {
    return 'Only Gmail, Yahoo, Outlook, iCloud, or college email is allowed for now.';
  }

  return true;
};

  const onSubmit = async (data) => {
    setIsSubmitting(true);

    try {
      const payload = {
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        password: data.password,
        role,
        phone: data.phone.trim(),
        location: {
          city: data.city.trim(),
          state: data.state,
        },
      };

      if (role === 'ngo') {
        payload.ngoDetails = {
          organizationType: data.organizationType,
        };
      }

      const user = await registerUser(payload);

      showToast(
        role === 'ngo'
          ? 'NGO account created. Pending admin verification.'
          : 'Donor account created successfully.',
        'success'
      );

      navigate(`/${user.role}`, { replace: true });
    } catch (err) {
      showToast(err.message || 'Registration failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
        <section className="hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <HeartHandshake size={26} />
            </div>

            <div>
              <p className="text-2xl font-bold">SDMS</p>
              <p className="text-sm text-blue-100">
                Smart Donation Management System
              </p>
            </div>
          </Link>

          <div>
            <p className="mb-4 inline-flex rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-blue-100">
              Secure registration · Auto-generated ID
            </p>

            <h1 className="max-w-xl text-5xl font-extrabold leading-tight">
              Join a transparent donation ecosystem.
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-8 text-blue-100">
              Create a donor or NGO account to manage donations, verified needs,
              smart matching, QR tracking, and beneficiary allocation.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <SideStat value="JWT" label="Secure auth" />
              <SideStat value="RID" label="Auto ID" />
              <SideStat value="RBAC" label="Role access" />
            </div>
          </div>

          <p className="text-sm text-blue-100">
            Built using React, Node.js, Express, MongoDB, JWT, Cloudinary, QR,
            and PDF receipts.
          </p>
        </section>

        <section className="flex items-center justify-center px-5 py-10">
          <div className="w-full max-w-xl">
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-100">
                <UserPlus size={26} />
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">
                Create your account
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Register as a donor or NGO to access your SDMS dashboard.
              </p>
            </div>

            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => handleRoleChange('donor')}
                  className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition ${
                    role === 'donor'
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <UserPlus size={16} />
                  Donor
                </button>

                <button
                  type="button"
                  onClick={() => handleRoleChange('ngo')}
                  className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition ${
                    role === 'ngo'
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Building2 size={16} />
                  NGO
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-100"
            >
              <div className="grid gap-5">
                <Field
                  label={role === 'ngo' ? 'Organization name' : 'Full name'}
                  error={errors.name}
                >
                  <TextInput
                    icon={role === 'ngo' ? Building2 : UserPlus}
                    placeholder={role === 'ngo' ? 'Helping Hands NGO' : 'Swathi M'}
                    {...register('name', {
                      required: 'Name is required',
                      minLength: {
                        value: 3,
                        message: 'Name must contain at least 3 characters',
                      },
                    })}
                  />
                </Field>

                <Field label="Email address" error={errors.email}>
                  <TextInput
                    icon={Mail}
                    type="email"
                    placeholder="example@gmail.com"
                    {...register('email', {
                      required: 'Email is required',
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
                        message: 'Enter a valid email address',
                      },
                      validate: validateEmailDomain,
                    })}
                  />
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Password" error={errors.password}>
                    <PasswordInput
                      show={showPassword}
                      onToggle={() => setShowPassword((prev) => !prev)}
                      {...register('password', {
                        required: 'Password is required',
                        minLength: {
                          value: 8,
                          message: 'Password must be at least 8 characters',
                        },
                        pattern: {
                          value:
                            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.#_-]).+$/,
                          message:
                            'Use uppercase, lowercase, number, and special character',
                        },
                      })}
                    />
                  </Field>

                  <Field label="Confirm password" error={errors.confirmPassword}>
                    <PasswordInput
                      show={showConfirmPassword}
                      onToggle={() =>
                        setShowConfirmPassword((prev) => !prev)
                      }
                      {...register('confirmPassword', {
                        required: 'Confirm your password',
                        validate: (value) =>
                          value === password || 'Passwords do not match',
                      })}
                    />
                  </Field>
                </div>

                <Field label="Phone number" error={errors.phone}>
                  <TextInput
                    icon={Phone}
                    placeholder="9876543210"
                    maxLength={10}
                    inputMode="numeric"
                    {...register('phone', {
                      required: 'Phone number is required',
                      pattern: {
                        value: /^[6-9]\d{9}$/,
                        message:
                          'Enter a valid 10-digit Indian phone number starting with 6, 7, 8, or 9',
                      },
                    })}
                  />
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="City" error={errors.city}>
                    <TextInput
                      icon={MapPin}
                      placeholder="Tiruvannamalai"
                      {...register('city', {
                        required: 'City is required',
                        minLength: {
                          value: 2,
                          message: 'Enter a valid city',
                        },
                      })}
                    />
                  </Field>

                  <Field label="State" error={errors.state}>
                    <div className="relative">
                      <MapPin
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <select
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
                        {...register('state', {
                          required: 'State is required',
                        })}
                      >
                        {INDIAN_STATES.map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Field>
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex gap-3">
                    <ShieldCheck
                      className="mt-0.5 text-emerald-700"
                      size={20}
                    />

                    <div>
                      <p className="text-sm font-bold text-emerald-900">
                        Registration ID will be generated automatically
                      </p>

                      <p className="mt-1 text-sm text-emerald-700">
                        {registrationMessage}
                      </p>
                    </div>
                  </div>
                </div>

                {role === 'ngo' && (
                  <Field
                    label="Organization type"
                    error={errors.organizationType}
                  >
                    <select
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
                      {...register('organizationType', {
                        required: 'Organization type is required for NGO',
                      })}
                    >
                      <option value="">Select organization type</option>

                      {ORG_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-4 text-sm font-bold text-white shadow-xl shadow-blue-100 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting ? 'Creating account...' : 'Create account'}
                </button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-bold text-blue-700 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-bold text-slate-700">
        {label}
      </label>

      {children}

      {error && (
        <p className="mt-2 text-xs font-semibold text-red-600">
          {error.message}
        </p>
      )}
    </div>
  );
}

const TextInput = ({ icon: Icon, ...props }) => (
  <div className="relative">
    <Icon
      size={18}
      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
    />

    <input
      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
      {...props}
    />
  </div>
);

const PasswordInput = ({ show, onToggle, ...props }) => (
  <div className="relative">
    <Lock
      size={18}
      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
    />

    <input
      type={show ? 'text' : 'password'}
      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-12 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
      {...props}
    />

    <button
      type="button"
      onClick={onToggle}
      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
    >
      {show ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  </div>
);

function SideStat({ value, label }) {
  return (
    <div className="rounded-2xl bg-white/10 p-4">
      <p className="text-2xl font-extrabold">{value}</p>
      <p className="mt-1 text-xs font-semibold text-blue-100">{label}</p>
    </div>
  );
}