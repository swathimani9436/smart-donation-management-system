import { useState } from "react";
import { Download } from "lucide-react";
import { downloadDonationReceipt } from "../../api/donations";
import { useToast } from "../../context/ToastContext";

export default function ReceiptDownloadButton({ donation }) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    try {
      setLoading(true);

      const blob = await downloadDonationReceipt(donation._id);

      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `${donation.trackingId || "donation"}-receipt.pdf`;

      document.body.appendChild(a);
      a.click();
      a.remove();

      window.URL.revokeObjectURL(url);

      showToast("Receipt downloaded successfully", "success");
    } catch (err) {
      showToast(err.message || "Unable to download receipt", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDownload}
      disabled={loading}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
    >
      <Download size={16} />
      {loading ? "Downloading..." : "Receipt"}
    </button>
  );
}