/** Browser-side upload of one video straight to Cloudinary (chunked, with progress). */

export interface UploadTicket {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

export interface UploadedVideo {
  public_id: string;
  secure_url: string;
  bytes: number;
  duration?: number;
  width?: number;
  height?: number;
}

const CHUNK = 20 * 1024 * 1024;

function post(url: string, body: FormData, headers: Record<string, string>, onProgress: (loaded: number) => void): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onerror = () => reject(new Error("Network error while uploading."));
    xhr.onload = () => {
      let json: Record<string, unknown> = {};
      try {
        json = JSON.parse(xhr.responseText) as Record<string, unknown>;
      } catch {
        json = {}; // not JSON: the status check below reports it
      }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(json);
      const message = (json.error as { message?: string } | undefined)?.message;
      reject(new Error(message || `Upload failed (${xhr.status}).`));
    };
    xhr.send(body);
  });
}

export async function uploadVideo(file: File, t: UploadTicket, onProgress: (fraction: number) => void): Promise<UploadedVideo> {
  const url = `https://api.cloudinary.com/v1_1/${t.cloudName}/video/upload`;
  const uploadId = crypto.randomUUID();
  const chunked = file.size > CHUNK;
  let last: Record<string, unknown> = {};

  for (let start = 0; start < file.size; start += CHUNK) {
    const end = Math.min(start + CHUNK, file.size);
    const form = new FormData();
    form.append("file", chunked ? file.slice(start, end) : file, file.name);
    form.append("api_key", t.apiKey);
    form.append("timestamp", String(t.timestamp));
    form.append("folder", t.folder);
    form.append("signature", t.signature);
    const headers: Record<string, string> = chunked
      ? { "X-Unique-Upload-Id": uploadId, "Content-Range": `bytes ${start}-${end - 1}/${file.size}` }
      : {};
    last = await post(url, form, headers, (loaded) => onProgress(Math.min(1, (start + loaded) / file.size)));
  }
  if (!last.secure_url || !last.public_id) throw new Error("Cloudinary did not return the uploaded video.");
  onProgress(1);
  return last as unknown as UploadedVideo;
}

/** Uploads a thumbnail image (already cropped) to Cloudinary and returns its URL. */
export async function uploadImage(blob: Blob, t: UploadTicket): Promise<string> {
  const form = new FormData();
  form.append("file", blob, "thumbnail.jpg");
  form.append("api_key", t.apiKey);
  form.append("timestamp", String(t.timestamp));
  form.append("folder", t.folder);
  form.append("signature", t.signature);
  const json = await post(`https://api.cloudinary.com/v1_1/${t.cloudName}/image/upload`, form, {}, () => undefined);
  if (typeof json.secure_url !== "string") throw new Error("Cloudinary did not return the thumbnail.");
  return json.secure_url;
}
