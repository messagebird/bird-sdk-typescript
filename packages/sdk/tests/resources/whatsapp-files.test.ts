import { describe, it, expect } from "vitest";
import { BirdClient } from "../../src/client.js";
import { BirdNotFoundError } from "../../src/errors.js";
import { jsonResponse, recordFetch, scriptedFetch } from "../transport.js";

const PDF = new TextEncoder().encode("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n");
const FILE = {
  id: "waf_01kyb2m4xq7whs0d8n3prv6tez",
  from: "+13124495648",
  name: "invoice-4821.pdf",
  mime_type: "application/pdf",
  size: PDF.length,
  created_at: "2026-12-01T12:00:00Z",
  expires_at: "2026-12-31T12:00:00Z",
};

function client(fn: typeof fetch, maxRetries = 0) {
  return new BirdClient({ apiKey: "bk_eu1_x", fetch: fn, maxRetries });
}

async function formOf(request: Request): Promise<FormData> {
  return request.clone().formData();
}

describe("bird.whatsapp.files.create", () => {
  it("sends from, name and mime_type before the file", async () => {
    const { fn, calls } = recordFetch(() => jsonResponse(201, FILE));
    const file = await client(fn).whatsapp.files.create({
      from: "+13124495648",
      file: new Blob([PDF]),
      name: "invoice-4821.pdf",
      mime_type: "application/pdf",
    });

    expect(calls[0].method).toBe("POST");
    expect(new URL(calls[0].url).pathname).toBe("/v1/whatsapp/files");
    expect(calls[0].headers.get("content-type")).toMatch(/^multipart\/form-data; boundary=/);
    expect(calls[0].headers.get("idempotency-key")).toBeTruthy();
    const form = await formOf(calls[0]);
    expect([...form.keys()]).toEqual(["from", "name", "mime_type", "file"]);
    expect(form.get("from")).toBe("+13124495648");
    expect(form.get("name")).toBe("invoice-4821.pdf");
    expect(form.get("mime_type")).toBe("application/pdf");
    const part = form.get("file") as File;
    expect(part.name).toBe("invoice-4821.pdf");
    expect(new Uint8Array(await part.arrayBuffer())).toEqual(PDF);
    expect(file.id).toBe(FILE.id);
  });

  it("omits unset fields and keeps a File's own name", async () => {
    const { fn, calls } = recordFetch(() => jsonResponse(201, FILE));
    await client(fn).whatsapp.files.create({ from: "+13124495648", file: new File([PDF], "scan.pdf") });

    const form = await formOf(calls[0]);
    expect([...form.keys()]).toEqual(["from", "file"]);
    expect((form.get("file") as File).name).toBe("scan.pdf");
  });

  it("refuses a Blob with no name before sending", () => {
    const { fn, calls } = recordFetch(() => jsonResponse(201, FILE));
    const params = { from: "+13124495648", file: new Blob([PDF]) } as unknown as Parameters<
      BirdClient["whatsapp"]["files"]["create"]
    >[0];
    expect(() => client(fn).whatsapp.files.create(params)).toThrow(TypeError);
    expect(calls).toHaveLength(0);
  });

  // The server answers a larger file with 413 only after the whole upload.
  it("refuses a file over 100 MiB before sending", () => {
    const { fn, calls } = recordFetch(() => jsonResponse(201, FILE));
    const params = {
      from: "+13124495648",
      file: { size: 100 * 1024 * 1024 + 1, type: "" },
      name: "huge.pdf",
    } as unknown as Parameters<BirdClient["whatsapp"]["files"]["create"]>[0];
    expect(() => client(fn).whatsapp.files.create(params)).toThrow("WhatsApp file exceeds 104,857,600 bytes");
    expect(calls).toHaveLength(0);
  });

  // The server replays a retried upload by its key; a fresh key per attempt
  // would store a second file and upload it to WhatsApp again.
  it("retries with the same idempotency key and the same file", async () => {
    const { fn, calls } = scriptedFetch([
      () => jsonResponse(503, { error: { type: "service_unavailable_error", code: "E00503", message: "try again" } }),
      () => jsonResponse(201, FILE),
    ]);
    await client(fn, 1).whatsapp.files.create({ from: "+13124495648", file: new Blob([PDF]), name: "invoice-4821.pdf" });

    expect(calls).toHaveLength(2);
    expect(calls[1].headers.get("idempotency-key")).toBe(calls[0].headers.get("idempotency-key"));
    const retried = (await formOf(calls[1])).get("file") as File;
    expect(new Uint8Array(await retried.arrayBuffer())).toEqual(PDF);
  });

  it("sends a caller's idempotency key verbatim", async () => {
    const { fn, calls } = recordFetch(() => jsonResponse(201, FILE));
    await client(fn).whatsapp.files.create(
      { from: "+13124495648", file: new File([PDF], "scan.pdf") },
      { idempotencyKey: "upload-invoice-4821" },
    );
    expect(calls[0].headers.get("idempotency-key")).toBe("upload-invoice-4821");
  });
});

describe("bird.whatsapp.files.download", () => {
  it("returns the bytes, type and RFC 5987 filename", async () => {
    const { fn, calls } = recordFetch(
      () =>
        new Response(PDF, {
          status: 200,
          headers: {
            "content-type": "application/pdf",
            "content-disposition": `attachment; filename="factura-_rbol.pdf"; filename*=UTF-8''factura-%C3%A1rbol.pdf`,
          },
        }),
    );
    const content = await client(fn).whatsapp.files.download("waf_01kyb2m4xq7whs0d8n3prv6tez");

    expect(calls[0].method).toBe("GET");
    expect(new URL(calls[0].url).pathname).toBe("/v1/whatsapp/files/waf_01kyb2m4xq7whs0d8n3prv6tez/content");
    expect(content.data).toEqual(PDF);
    expect(content.contentType).toBe("application/pdf");
    expect(content.filename).toBe("factura-árbol.pdf");
  });

  it("reads an inline image's plain filename", async () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47]);
    const { fn } = recordFetch(
      () =>
        new Response(png, {
          status: 200,
          headers: { "content-type": "image/png", "content-disposition": `inline; filename="logo.png"` },
        }),
    );
    const content = await client(fn).whatsapp.files.download("waf_01kyb2m4xq7whs0d8n3prv6tez");

    expect(content.contentType).toBe("image/png");
    expect(content.filename).toBe("logo.png");
    expect(Array.from(content.data)).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  it("maps a 404 to the API error", async () => {
    const { fn } = recordFetch(() =>
      jsonResponse(404, { error: { type: "not_found_error", code: "E12044", message: "file not found" } }),
    );
    await expect(client(fn).whatsapp.files.download("waf_01kyb2m4xq7whs0d8n3prv6tez")).rejects.toBeInstanceOf(
      BirdNotFoundError,
    );
  });
});

describe("bird.whatsapp.send with a stored file", () => {
  it("sends media by file_id", async () => {
    const { fn, calls } = recordFetch(() => jsonResponse(202, { id: "wam_01kya19eknftrs2s6p82asmvnh", status: "accepted" }));
    await client(fn).whatsapp.send({
      from: "+13124495648",
      to: "+15551234567",
      document: { file_id: "waf_01kyb2m4xq7whs0d8n3prv6tez", caption: "Your invoice" },
    });

    expect(await calls[0].clone().json()).toMatchObject({
      document: { file_id: "waf_01kyb2m4xq7whs0d8n3prv6tez", caption: "Your invoice" },
    });
  });

  it("sends a template media header by file_id", async () => {
    const { fn, calls } = recordFetch(() => jsonResponse(202, { id: "wam_01kya19eknftrs2s6p82asmvnh", status: "accepted" }));
    await client(fn).whatsapp.send({
      from: "+13124495648",
      to: "+15551234567",
      template: {
        slug: "invoice_ready",
        components: [
          { type: "header", parameters: [{ type: "document", file_id: "waf_01kyb2m4xq7whs0d8n3prv6tez" }] },
        ],
      },
    });

    const body = await calls[0].clone().json();
    expect(body.template.components[0].parameters[0]).toEqual({
      type: "document",
      file_id: "waf_01kyb2m4xq7whs0d8n3prv6tez",
    });
  });
});
