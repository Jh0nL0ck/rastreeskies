import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, ExternalLink, QrCode, X } from "lucide-react";
import type { Device } from "../types";
import { DeviceIconBadge, StatusPill } from "./DeviceIconBadge";

export function QrModal({
  device,
  onClose,
}: {
  device: Device;
  onClose: () => void;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const publicUrl = `${window.location.origin}/tag/${device.publicCode}`;

  useEffect(() => {
    QRCode.toDataURL(publicUrl, {
      width: 300,
      margin: 2,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(""));
  }, [publicUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `rastreeskies-${device.publicCode}.png`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <DeviceIconBadge icon={device.icon} color={device.color} />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Etiqueta QR · {device.name}
              </h2>
              <div className="mt-1 flex items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {device.publicCode}
                </span>
                <StatusPill status={device.status} />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-5">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`Código QR para ${device.name}`}
              className="h-56 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xs"
            />
          ) : (
            <div className="flex h-56 w-56 items-center justify-center rounded-xl bg-white text-slate-400">
              <QrCode className="h-12 w-12" />
            </div>
          )}
          <p className="mt-3 text-center text-xs text-slate-600">
            Imprime y pega este QR junto al localizador de tus esquís. Quien los
            encuentre podrá avisarte{" "}
            <strong>sin ver tu teléfono personal</strong> (salvo que actives el
            modo <strong>SOS Emergencia</strong>).
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <input
            type="text"
            readOnly
            value={publicUrl}
            className="w-full bg-transparent font-mono text-xs text-slate-700 outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-slate-200 hover:bg-slate-100"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copiar
              </>
            )}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
          >
            <Download className="h-4 w-4" />
            Descargar PNG
          </button>
          <a
            href={`/tag/${device.publicCode}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-4 w-4" />
            Probar página QR
          </a>
        </div>
      </div>
    </div>
  );
}

