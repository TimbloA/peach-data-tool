// import React, { useMemo, useState } from "react";
// import {
//   apiPreviewCrew,
//   apiProcess,
//   clipboardTextToCsvBlob,
//   downloadBlob,
//   type CrewMember,
// } from "./telemetryToolApi";

// const WORKOUT_ZONES = ["T1", "T2", "T3", "T4", "T5", "T6"] as const;

// function classNames(...xs: Array<string | false | undefined | null>) {
//   return xs.filter(Boolean).join(" ");
// }

// const TELEMPROC_BASE =
//   (import.meta as any)?.env?.VITE_TELEMPROC_BASE ?? "https://timblo-telem-web-app.onrender.com";

// export default function TelemetryProcessorPage() {
//   // Source
//   const [file, setFile] = useState<File | null>(null);
//   const [clipboardText, setClipboardText] = useState("");
//   const [useClipboard, setUseClipboard] = useState(false);

//   // Auth
//   const [password, setPassword] = useState("");

//   // Metadata (NO DEFAULTS)
//   const [season, setSeason] = useState("");
//   const [shell, setShell] = useState("");
//   const [zone, setZone] = useState<(typeof WORKOUT_ZONES)[number]>("T1");
//   const [piece, setPiece] = useState("");
//   const [pieceNumber, setPieceNumber] = useState("");
//   const [coxUni, setCoxUni] = useState("");
//   const [rigInfo, setRigInfo] = useState("");
//   const [wind, setWind] = useState("");
//   const [stream, setStream] = useState("");
//   const [temperature, setTemperature] = useState("");

//   // Crew + weights
//   const [crew, setCrew] = useState<CrewMember[]>([]);
//   const [weights, setWeights] = useState<Record<string, string>>({});

//   // UI
//   const [busy, setBusy] = useState(false);
//   const [msg, setMsg] = useState<string | null>(null);

//   const canPreview = useMemo(() => {
//     if (!password.trim()) return false;
//     if (useClipboard) return clipboardText.trim().length > 0;
//     return !!file;
//   }, [password, useClipboard, clipboardText, file]);

//   const canProcess = useMemo(() => {
//     if (!canPreview) return false;

//     // require metadata
//     if (!season.trim()) return false;
//     if (!shell.trim()) return false;
//     if (!piece.trim()) return false;
//     if (!pieceNumber.trim()) return false;
//     if (!coxUni.trim()) return false;
//     if (!rigInfo.trim()) return false;

//     // require weights 1..8 > 0
//     for (let s = 1; s <= 8; s++) {
//       const v = (weights[`pos_${s}`] ?? "").trim();
//       const n = Number(v);
//       if (!v || Number.isNaN(n) || n <= 0) return false;
//     }
//     return true;
//   }, [canPreview, season, shell, piece, pieceNumber, coxUni, rigInfo, weights]);

//   function handlePasteReplace(e: React.ClipboardEvent<HTMLTextAreaElement>) {
//     e.preventDefault();
//     const text = e.clipboardData.getData("text/plain") || "";
//     setClipboardText(text);
//   }

//   async function buildUpload(): Promise<{ blob: Blob; filename: string }> {
//     if (!useClipboard) {
//       if (!file) throw new Error("No file selected.");
//       return { blob: file, filename: file.name };
//     }
//     if (!clipboardText.trim()) throw new Error("Clipboard text is empty.");
//     return { blob: clipboardTextToCsvBlob(clipboardText), filename: "clipboard.csv" };
//   }

//   async function previewCrew() {
//     if (!canPreview) return;
//     setBusy(true);
//     setMsg(null);

//     try {
//       const { blob, filename } = await buildUpload();

//       const data = await apiPreviewCrew({
//         apiBaseUrl: TELEMPROC_BASE,
//         password: password.trim(),
//         file: blob,
//         filename,
//       });

//       setCrew(data.crew || []);
//       setMsg(data.warning || "Crew loaded.");

//       // Prefill weights from existing_weight only if user hasn't typed
//       setWeights((prev) => {
//         const next = { ...prev };
//         for (const m of data.crew || []) {
//           const k = `pos_${m.pos}`;
//           if (!next[k] && m.existing_weight?.trim()) next[k] = m.existing_weight.trim();
//         }
//         return next;
//       });
//     } catch (err: any) {
//       setMsg(err?.message || "Preview failed.");
//       setCrew([]);
//     } finally {
//       setBusy(false);
//     }
//   }

//   async function processAndDownload() {
//     if (!canProcess) return;
//     setBusy(true);
//     setMsg(null);

//     try {
//       const { blob, filename } = await buildUpload();

//       const weights_json = JSON.stringify(weights);

//       const { blob: outBlob, filename: outName } = await apiProcess({
//         apiBaseUrl: TELEMPROC_BASE,
//         password: password.trim(),
//         file: blob,
//         filename,
//         fields: {
//           season,
//           shell,
//           zone,
//           piece,
//           piece_number: pieceNumber,
//           cox_uni: coxUni,
//           rig_info: rigInfo,
//           wind,
//           stream,
//           temperature,
//           weights_json,
//         },
//       });

//       downloadBlob(outName, outBlob);
//       setMsg("Processed and downloaded.");
//     } catch (err: any) {
//       setMsg(err?.message || "Process failed.");
//     } finally {
//       setBusy(false);
//     }
//   }

//   const rows =
//     crew.length > 0
//       ? crew
//       : Array.from({ length: 8 }).map((_, i) => ({ pos: i + 1, name: "", abbr: "" } as CrewMember));

//   return (
//     <div className="px-6 py-6">
//       <div className="mb-5">
//         <div className="flex items-start justify-between gap-4">
//           <div>
//             <h1 className="text-xl font-semibold text-gray-900">Telemetry Processor</h1>
//             <p className="text-sm text-gray-500 mt-1">
//               Upload or paste → preview crew → enter weights + metadata → download processed CSV.
//             </p>
//             <p className="text-xs text-gray-400 mt-1">Backend: {TELEMPROC_BASE}</p>
//           </div>

//           <div className="flex items-center gap-2">
//             <button
//               onClick={previewCrew}
//               disabled={!canPreview || busy}
//               className={classNames(
//                 "px-3 py-1.5 rounded-md text-sm border",
//                 canPreview && !busy
//                   ? "border-gray-300 bg-white hover:bg-gray-50 text-gray-900"
//                   : "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed"
//               )}
//             >
//               Preview crew
//             </button>

//             <button
//               onClick={processAndDownload}
//               disabled={!canProcess || busy}
//               className={classNames(
//                 "px-3 py-1.5 rounded-md text-sm font-medium",
//                 canProcess && !busy
//                   ? "bg-gray-900 text-white hover:bg-gray-800"
//                   : "bg-gray-200 text-gray-400 cursor-not-allowed"
//               )}
//             >
//               Process + Download
//             </button>
//           </div>
//         </div>

//         {msg && (
//           <div className="mt-3 text-sm">
//             <span className="text-gray-600">{msg}</span>
//           </div>
//         )}
//       </div>

//       <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
//         <div className="border border-gray-200 rounded-lg bg-white p-4">
//           <h2 className="text-sm font-semibold text-gray-900">Input</h2>

//           <div className="mt-4 grid grid-cols-1 gap-4">
//             <div>
//               <label className="block text-xs font-medium text-gray-600">Password</label>
//               <input
//                 value={password}
//                 onChange={(e) => setPassword(e.target.value)}
//                 type="password"
//                 className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
//                 placeholder="C150 password"
//               />
//             </div>

//             <div className="flex items-center gap-3">
//               <label className="text-xs font-medium text-gray-600">Source</label>
//               <button
//                 type="button"
//                 onClick={() => setUseClipboard(false)}
//                 className={classNames(
//                   "px-2 py-1 rounded border text-xs",
//                   !useClipboard ? "bg-gray-900 text-white border-gray-900" : "bg-white border-gray-300 text-gray-700"
//                 )}
//               >
//                 File upload
//               </button>
//               <button
//                 type="button"
//                 onClick={() => setUseClipboard(true)}
//                 className={classNames(
//                   "px-2 py-1 rounded border text-xs",
//                   useClipboard ? "bg-gray-900 text-white border-gray-900" : "bg-white border-gray-300 text-gray-700"
//                 )}
//               >
//                 Paste text
//               </button>
//             </div>

//             {!useClipboard ? (
//               <div>
//                 <label className="block text-xs font-medium text-gray-600">Telemetry CSV</label>
//                 <input
//                   type="file"
//                   accept=".csv,text/csv"
//                   onChange={(e) => setFile(e.target.files?.[0] || null)}
//                   className="mt-1 block w-full text-sm"
//                 />
//                 {file && <div className="text-xs text-gray-500 mt-1">{file.name}</div>}
//               </div>
//             ) : (
//               <div>
//                 <label className="block text-xs font-medium text-gray-600">Paste export</label>
//                 <textarea
//                   value={clipboardText}
//                   onChange={(e) => setClipboardText(e.target.value)}
//                   onPaste={handlePasteReplace}
//                   className="mt-1 w-full h-40 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono"
//                   placeholder="Paste Peach export here (paste replaces existing content)."
//                 />
//               </div>
//             )}
//           </div>

//           <div className="mt-6">
//             <h3 className="text-sm font-semibold text-gray-900">Metadata</h3>

//             <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
//               <Field label="Season" value={season} onChange={setSeason} placeholder="FY26" />
//               <Field label="Shell (Boat Name)" value={shell} onChange={setShell} placeholder="ZIMMER" />

//               <div>
//                 <label className="block text-xs font-medium text-gray-600">Zone</label>
//                 <select
//                   value={zone}
//                   onChange={(e) => setZone(e.target.value as any)}
//                   className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white"
//                 >
//                   {WORKOUT_ZONES.map((z) => (
//                     <option key={z} value={z}>
//                       {z}
//                     </option>
//                   ))}
//                 </select>
//               </div>

//               <Field label="Piece" value={piece} onChange={setPiece} placeholder="1250m" />
//               <Field label="Piece Number" value={pieceNumber} onChange={setPieceNumber} placeholder="1" />
//               <Field label="Cox UNI" value={coxUni} onChange={setCoxUni} placeholder="at####" />

//               <div className="md:col-span-2">
//                 <Field label="Rig Info (comment)" value={rigInfo} onChange={setRigInfo} placeholder="82.5/83.0, span 160..." />
//               </div>

//               <Field label="Wind (m/s)" value={wind} onChange={setWind} placeholder="0" />
//               <Field label="Stream (m/s)" value={stream} onChange={setStream} placeholder="0" />
//               <Field label="Temperature (°C)" value={temperature} onChange={setTemperature} placeholder="0" />
//             </div>
//           </div>
//         </div>

//         <div className="border border-gray-200 rounded-lg bg-white p-4">
//           <div className="flex items-center justify-between">
//             <h2 className="text-sm font-semibold text-gray-900">Weights (kg) — Seats 1–8</h2>
//             <button
//               type="button"
//               onClick={() => setWeights({})}
//               className="text-xs text-gray-600 hover:text-gray-900"
//               title="Clear all weight inputs"
//             >
//               Clear
//             </button>
//           </div>

//           <div className="mt-3 overflow-x-auto">
//             <table className="min-w-full text-sm">
//               <thead>
//                 <tr className="text-xs text-gray-500 border-b border-gray-200">
//                   <th className="text-left py-2 pr-3 font-medium">Seat</th>
//                   <th className="text-left py-2 pr-3 font-medium">Name</th>
//                   <th className="text-left py-2 pr-3 font-medium">UNI</th>
//                   <th className="text-left py-2 font-medium">Weight (kg)</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-gray-100">
//                 {rows.map((m) => (
//                   <tr key={m.pos} className="hover:bg-gray-50">
//                     <td className="py-2 pr-3 text-gray-700">{m.pos}</td>
//                     <td className="py-2 pr-3 text-gray-900">{m.name || <span className="text-gray-400">—</span>}</td>
//                     <td className="py-2 pr-3 text-gray-600">{m.abbr || <span className="text-gray-400">—</span>}</td>
//                     <td className="py-2">
//                       <input
//                         value={weights[`pos_${m.pos}`] ?? ""}
//                         onChange={(e) =>
//                           setWeights((prev) => ({ ...prev, [`pos_${m.pos}`]: e.target.value }))
//                         }
//                         className="w-36 rounded-md border border-gray-300 px-2 py-1 text-sm"
//                         placeholder="kg"
//                         inputMode="decimal"
//                       />
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>

//           <div className="mt-3 text-xs text-gray-500">
//             All seats 1–8 must have weights &gt; 0 before processing.
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// function Field({
//   label,
//   value,
//   onChange,
//   placeholder,
// }: {
//   label: string;
//   value: string;
//   onChange: (v: string) => void;
//   placeholder?: string;
// }) {
//   return (
//     <div>
//       <label className="block text-xs font-medium text-gray-600">{label}</label>
//       <input
//         value={value}
//         onChange={(e) => onChange(e.target.value)}
//         className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
//         placeholder={placeholder}
//       />
//     </div>
//   );
// }