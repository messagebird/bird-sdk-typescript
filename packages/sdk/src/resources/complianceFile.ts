/**
 * A file downloaded from the compliance API: an uploaded attachment or a blank
 * form. `contentType` and `filename` are what the server declared for it.
 */
export interface ComplianceFile {
  data: Uint8Array;
  contentType: string;
  filename?: string;
}
