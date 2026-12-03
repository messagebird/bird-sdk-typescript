import { BirdClient } from "../../src/index.js";

const bird = new BirdClient({ apiKey: "bk_eu1_test" });
const bytes = new Blob(["%PDF-1.4"]);

void bird.whatsapp.files.create({ from: "+13124495648", file: new File([bytes], "invoice-4821.pdf") });
void bird.whatsapp.files.create({ from: "+13124495648", file: bytes, name: "invoice-4821.pdf" });
// @ts-expect-error a Blob carries no name, so `name` is required
void bird.whatsapp.files.create({ from: "+13124495648", file: bytes });
// @ts-expect-error the file is uploaded for one number, so `from` is required
void bird.whatsapp.files.create({ file: new File([bytes], "invoice-4821.pdf") });

void bird.whatsapp.send({
  from: "+13124495648",
  to: "+15551234567",
  image: { file_id: "waf_01kyb2m4xq7whs0d8n3prv6tez" },
});
