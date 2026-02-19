// src/telemetryToolApi.ts

export type CrewMember = {
    pos: number;
    name: string;
    abbr: string;
    existing_weight?: string;
  };
  
  export type PreviewResponse = {
    crew: CrewMember[];
    warning?: string;
  };
  
  export type PreviewCrewArgs = {
    apiBaseUrl: string;
    password: string;
    file: Blob;
    filename: string;
  };
  
  export type ProcessArgs = {
    apiBaseUrl: string;
    password: string;
    file: Blob;
    filename: string;
    fields: {
      season: string;
      shell: string;
      zone: string;
      piece: string;
      piece_number: string;
      cox_uni: string;
      rig_info: string;
      wind: string;
      stream: string;
      temperature: string;
      weights_json: string; // JSON.stringify(weights)
    };
  };
  
  export async function apiPreviewCrew({ apiBaseUrl, password, file, filename }: PreviewCrewArgs) {
    const form = new FormData();
    form.append("file", file, filename);
  
    const res = await fetch(`${apiBaseUrl}/preview-crew`, {
      method: "POST",
      headers: { "X-C150-Password": password },
      body: form,
    });
  
    const text = await res.text();
    if (!res.ok) throw new Error(text || "Preview failed.");
  
    return JSON.parse(text) as PreviewResponse;
  }
  
  export async function apiProcess({ apiBaseUrl, password, file, filename, fields }: ProcessArgs) {
    const form = new FormData();
    form.append("file", file, filename);
  
    Object.entries(fields).forEach(([k, v]) => form.append(k, v));
  
    const res = await fetch(`${apiBaseUrl}/process`, {
      method: "POST",
      headers: { "X-C150-Password": password },
      body: form,
    });
  
    if (!res.ok) {
      const t = await res.text();
      throw new Error(t || "Process failed.");
    }
  
    const blob = await res.blob();
    const cd = res.headers.get("Content-Disposition") || "";
    const match = /filename="([^"]+)"/.exec(cd);
    const outName = match?.[1] || "processed.csv";
  
    return { blob, filename: outName };
  }
  
  export function downloadBlob(filename: string, blob: Blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  
  export function clipboardTextToCsvBlob(text: string): Blob {
    // if clipboard is TSV-ish, normalize tabs -> commas
    const csv = text.replace(/\t/g, ",");
    return new Blob([csv], { type: "text/csv" });
  }