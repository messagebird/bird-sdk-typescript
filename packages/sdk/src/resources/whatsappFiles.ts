// `bird.whatsapp.files` — files stored for WhatsApp sends. Get is generated;
// the upload and the byte read are written here because one sends a multipart
// body and the other returns raw bytes.

import { createWhatsAppFile, getWhatsAppFileContent } from "../generated/sdk.gen.js";
import type { APIPromise, RequestOptions } from "../core/result.js";
import { WhatsappFilesResourceBase, type WhatsAppFile } from "./whatsappFiles.gen.js";
import { downloadedFileOutcome } from "./fileDownload.js";

// The server refuses a larger file with 413.
const MAX_FILE_BYTES = 100 * 1024 * 1024;

export type { WhatsAppFile };

/**
 * One file to upload from a number: a `File`, which carries its own name, or a
 * `Blob` with the `name` the file is stored under.
 */
export type WhatsappFilesCreateParams =
  | {
      /** Connected E.164 number this workspace owns. Only a message from this number can send the file. */
      from: string;
      /** The file, at most 100 MB. */
      file: File;
      /** Stores the file under this name instead of `file.name`. */
      name?: string;
      /** Media type of the file. Defaults to the type detected from the contents; send it for an Office document or AAC, AMR, M4A or 3GPP media. */
      mime_type?: string;
    }
  | {
      /** Connected E.164 number this workspace owns. Only a message from this number can send the file. */
      from: string;
      /** The file's bytes, at most 100 MB. */
      file: Blob;
      /** The name the file is stored under. */
      name: string;
      /** Media type of the file. Defaults to the type detected from the contents; send it for an Office document or AAC, AMR, M4A or 3GPP media. */
      mime_type?: string;
    };

/**
 * A stored WhatsApp file's bytes. `contentType` and `filename` are what the
 * server declared for it.
 */
export interface WhatsappFileContent {
  data: Uint8Array;
  contentType: string;
  filename?: string;
}

export class WhatsappFilesResource extends WhatsappFilesResourceBase {
  /**
   * Upload a file once and send it to many recipients by its `id`. The file is
   * handed to WhatsApp for the number in `from`, and only a message from that
   * number can send it: pass the `id` as `file_id` on an `image`, `video`,
   * `audio`, `sticker` or `document` send, or on a template's media header.
   *
   * The file is kept for 30 days after it is uploaded, and a send within 24
   * hours of that time is refused. Each call stores a new file; a retry reuses
   * the call's idempotency key, so it returns the first result without
   * uploading the file to WhatsApp again. A large file over a slow link can
   * outlast the default per-attempt timeout; pass `{ timeout }` for it.
   *
   * @example
   * import { readFile } from "node:fs/promises";
   *
   * const file = await bird.whatsapp.files.create({
   *   from: "+13124495648",
   *   file: new Blob([await readFile("invoice-4821.pdf")]),
   *   name: "invoice-4821.pdf",
   * });
   * // Send it from the same number as document.file_id.
   * console.log(file.id, file.mime_type, file.expires_at);
   */
  create(params: WhatsappFilesCreateParams, options?: RequestOptions): APIPromise<WhatsAppFile> {
    // The server's limit; refusing here saves uploading a file it would answer with 413.
    if (params.file.size > MAX_FILE_BYTES) {
      throw new TypeError("WhatsApp file exceeds 104,857,600 bytes");
    }
    if (params.name === undefined && !(params.file instanceof File)) {
      throw new TypeError("whatsapp.files.create needs `name` when `file` is a Blob rather than a File");
    }
    // A bare Blob would reach the server named "blob"; naming the part keeps
    // the stored name and the part's filename the same.
    const file = params.file instanceof File ? params.file : new File([params.file], params.name!, { type: params.file.type });
    // Parts go out in key order. The server reads only the fields sent before
    // the file and refuses a part after it, so `file` goes last. Built once, so
    // a retry sends what the first attempt did even if `params` changes meanwhile.
    const body = {
      from: params.from,
      ...(params.name === undefined ? {} : { name: params.name }),
      ...(params.mime_type === undefined ? {} : { mime_type: params.mime_type }),
      file,
    };
    return this.call<WhatsAppFile>("POST", options, ({ signal, headers }) =>
      createWhatsAppFile({
        client: this.client,
        body,
        headers: { ...headers, "Idempotency-Key": headers["Idempotency-Key"]! },
        signal,
      }));
  }

  /**
   * Download the bytes of a stored WhatsApp file, with the content type and
   * filename it was stored under.
   *
   * @example
   * import { writeFile } from "node:fs/promises";
   *
   * const content = await bird.whatsapp.files.download("waf_01kyb2m4xq7whs0d8n3prv6tez");
   * // Save it under a name you choose: the stored name may match a file you already have.
   * await writeFile("invoice-4821-copy.pdf", content.data, { mode: 0o600 });
   * console.log(content.contentType, content.data.length);
   */
  download(fileId: string, options?: RequestOptions): APIPromise<WhatsappFileContent> {
    return this.call<WhatsappFileContent>("GET", options, async ({ signal, headers }) =>
      downloadedFileOutcome(
        await getWhatsAppFileContent({
          client: this.client,
          path: { file_id: fileId },
          headers,
          signal,
          parseAs: "arrayBuffer",
        }),
      ));
  }
}
