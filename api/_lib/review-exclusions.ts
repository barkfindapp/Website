// Connected accounts whose reviews must never appear as independent reviews on
// the public venue pages. UK rules on consumer reviews (CMA guidance) treat the
// founder, family and in-house accounts as connected to the business, so their
// reviews are filtered out server-side before anything reaches the browser.
// Ids only, kept here so the list is easy to audit and extend.
export const REVIEW_EXCLUSIONS: readonly string[] = [
  "e1ed0254-bc12-42a3-ac68-d7d909f3e222",
  "c7fd2039-4e77-43b4-9c66-514c72c4004f",
  "691bb815-c9ef-4a6a-939c-1cf08af6658a",
  "29581344-5975-4f88-88ff-b00d70b34f71",
  "e515638e-85d7-4048-b21b-8597724de78c",
  "14dba76e-4e81-413e-98fb-b9c0cead45b9",
  "97d955f3-9e68-4db2-a314-a80775c5c2d0",
];
