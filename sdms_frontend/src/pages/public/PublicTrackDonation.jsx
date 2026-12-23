import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Package,
  MapPin,
  Calendar,
  CheckCircle2,
  Copy,
  Home,
  Building2,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function PublicTrackDonation() {
  const { trackingId } = useParams();

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/donations/track/${trackingId}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Donation not found');
        setData(json);
      })
      .catch((err) => setError(err.message));
  }, [trackingId]);

  const copyId = async () => {
    await navigator.clipboard.writeText(trackingId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
          <h1 className="text-2xl font-bold text-slate-950">Donation Not Found</h1>
          <p className="mt-3 text-slate-500">{error}</p>
          <Link to="/" className="mt-6 inline-flex rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="flex min-h-screen items-center justify-center">Loading tracking details...</div>;
  }

  const donation = data.donation;
  const history = data.history || [];
  const progress = getProgress(donation.status);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="text-2xl font-extrabold text-blue-600">SDMS</Link>
          <Link to="/" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold shadow-sm">
            <Home size={16} /> Home
          </Link>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-xl">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-sm font-bold text-blue-600">Donation Tracking</p>
              <h1 className="mt-2 text-3xl font-extrabold text-slate-950">{donation.title}</h1>
              <div className="mt-3 flex items-center gap-2">
                <span className="font-mono text-sm text-slate-600">{donation.trackingId}</span>
                <button onClick={copyId} className="rounded-lg bg-slate-100 p-2">
                  <Copy size={15} />
                </button>
                {copied && <span className="text-xs font-semibold text-emerald-600">Copied</span>}
              </div>
            </div>

            <span className="rounded-full bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700">
              {donation.status}
            </span>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex justify-between text-sm font-semibold">
              <span>Progress</span>
              <span>{progress}%</span>
            </div>
            <div className="h-3 rounded-full bg-slate-100">
              <div className="h-3 rounded-full bg-blue-600" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Info icon={Package} label="Category" value={donation.category} />
            <Info icon={Package} label="Quantity" value={`${donation.quantity?.value} ${donation.quantity?.unit}`} />
            <Info icon={MapPin} label="Location" value={`${donation.location?.city}, ${donation.location?.state}`} />
            <Info icon={Calendar} label="Created On" value={new Date(donation.createdAt).toLocaleString()} />
          </div>

          {donation.matchedNGO && (
            <div className="mt-6 rounded-2xl bg-blue-50 p-5">
              <div className="flex items-center gap-3">
                <Building2 className="text-blue-700" />
                <div>
                  <p className="font-bold text-slate-950">Matched NGO</p>
                  <p className="text-slate-600">{donation.matchedNGO.name}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 rounded-3xl bg-white p-6 shadow-xl">
          <h2 className="text-2xl font-extrabold text-slate-950">Tracking Timeline</h2>

          <div className="mt-5 space-y-4">
            {history.map((item) => (
              <div key={item._id} className="flex gap-3 rounded-2xl border border-slate-100 p-4">
                <CheckCircle2 className="mt-1 text-emerald-600" size={20} />
                <div>
                  <p className="font-bold text-slate-950">{item.status}</p>
                  <p className="text-sm text-slate-500">{item.note || 'Status updated'}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-500">
        <Icon size={16} /> {label}
      </div>
      <p className="mt-2 font-semibold text-slate-950">{value || 'Not available'}</p>
    </div>
  );
}

function getProgress(status) {
  const map = {
    Submitted: 15,
    Verified: 30,
    Matched: 50,
    Scheduled: 65,
    'In Transit': 80,
    Delivered: 90,
    Acknowledged: 100,
    Cancelled: 0,
  };

  return map[status] ?? 10;
}