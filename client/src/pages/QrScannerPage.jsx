import React, { useState } from 'react';
import jsQR from 'jsqr';
import { analyzeUrl, recordLocalScan } from '../lib/securityAnalyzers';
import RiskGauge from '../components/RiskGauge';

export default function QrScannerPage() {
  const [decoded, setDecoded] = useState('');
  const [urlRes, setUrlRes] = useState(null);
  const [err, setErr] = useState('');

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setDecoded('');
    setUrlRes(null);
    if (!file.type.startsWith('image/')) {
      setErr('Upload a valid image file.');
      return;
    }
    const u = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = u;
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
      });
      const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const code = jsQR(ctx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height);
      if (!code?.data) {
        setErr('No readable QR code found.');
        return;
      }
      setDecoded(code.data);
      if (/^(https?:\/\/|www\.|[a-z0-9.-]+\.[a-z]{2,})/i.test(code.data.trim())) {
        const a = analyzeUrl(code.data.trim());
        setUrlRes(a);
        recordLocalScan({ tool: 'QR Scanner', riskLevel: a.riskLevel, score: a.score });
      }
    } catch {
      setErr('Could not decode image.');
    } finally {
      URL.revokeObjectURL(u);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-white">QR Code Security Scanner</h1>
      <p className="mt-2 text-sm text-slate-400">
        Decodes QR images locally. Extracted links are never auto-opened.
      </p>
      <div className="glass-card mt-6 p-6">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-cyan-400/30 bg-slate-950/60 p-10 text-center hover:border-cyan-400/60">
          <span className="font-semibold text-white">Upload QR Code Image (PNG/JPG/WEBP)</span>
          <input type="file" accept="image/*" onChange={onFile} className="hidden" />
        </label>
        {err && <p className="mt-3 text-sm text-rose-300">{err}</p>}
      </div>
      {decoded && (
        <div className="glass-card mt-6 p-6">
          <h2 className="text-sm font-semibold text-white">Decoded Payload (Inert Text)</h2>
          <div className="mt-2 break-all rounded-xl border border-slate-800 bg-slate-950/80 p-3 font-mono text-xs text-cyan-200">
            {decoded}
          </div>
          {urlRes && (
            <div className="mt-5 flex flex-wrap items-center gap-6">
              <RiskGauge score={urlRes.score} riskLevel={urlRes.riskLevel} />
              <div className="flex-1 space-y-1 text-xs text-slate-300">
                {urlRes.indicators.map((i) => (
                  <p key={i.label}>
                    - <strong>{i.label}</strong>: {i.why}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
