// Town-to-county labels for the /dog-friendly/ guide index.
//
// The database has no county data, so this static map is the only source of
// county labels on the website. The build (scripts/build-resources.mjs) finds
// each published town's most common postcode district from the venue data,
// then looks it up here: a district entry wins, otherwise the area entry.
//
// Postcode areas do not follow county lines, so where an area straddles two
// counties we add a district entry for each town actually in use and no
// area-wide entry. That way a future town in an unmapped district of that area
// lands under "More towns" with a build warning, rather than under a wrong
// county. Areas that sit inside one county (BS, TA) keep a single area entry.
//
// When the lookup needs to move to the planned content_town_areas database
// view, this is the one function to change: keep the source behind
// countyForDistrict so the swap stays a one-file change.
//
// A town whose postcode matches nothing here is listed under "More towns" and
// the build prints a warning naming it, so a gap is visible rather than guessed.

// Postcode area (letters only) -> county label.
// Only for areas that sit wholly inside one county. BS and TA cover the nine
// guides that were live before UK-wide guides began, and must not change.
export const AREA_COUNTIES = {
  BS: "Bristol and North Somerset",
  TA: "Somerset",
  // Added for UK-wide guides. Each of these areas sits wholly inside one county:
  TR: "Cornwall", // Newquay, Truro, Penzance (TR is Cornwall throughout; the
                  // Isles of Scilly, TR21-25, are conventionally Cornwall too)
  TQ: "Devon", // Newton Abbot (TQ is all South Devon / Torbay)
  GL: "Gloucestershire", // Cheltenham
  SO: "Hampshire", // Southampton
};

// Postcode district -> county label. Overrides the area label for that district.
// Used for areas that cross a county line (EX, PL, BA, BL, YO, and the others
// below), so only the districts actually in use are mapped, one per guide town
// (its dominant venue district). Each entry notes the guide town it serves;
// districts were taken from each town's dominant venue district in the
// production data (launch-area towns on 28 October 2026, UK-wide towns on
// 2 December 2026), counties from Office for National Statistics ceremonial
// county data (via postcodes.io).
export const DISTRICT_COUNTIES = {
  // Devon (EX also reaches into Cornwall; PL is split across Devon and Cornwall)
  EX20: "Devon", // Okehampton
  EX12: "Devon", // Seaton
  EX10: "Devon", // Sidmouth
  EX33: "Devon", // Braunton
  EX34: "Devon", // Woolacombe
  EX5: "Devon", // Exeter
  PL4: "Devon", // Plymouth
  // Cornwall (EX and PL both reach into Cornwall)
  EX23: "Cornwall", // Bude
  PL31: "Cornwall", // Bodmin
  PL27: "Cornwall", // Wadebridge
  // Somerset (BA also covers Wiltshire; Bath's venues split evenly across BA1
  // and BA2, so both are mapped to avoid a tie falling through to "More towns")
  BA1: "Somerset", // Bath
  BA2: "Somerset", // Bath
  // Greater Manchester (BL0 also reaches into Lancashire, so it stays unmapped)
  BL9: "Greater Manchester", // Bury
  // North Yorkshire (YO also covers East Yorkshire)
  YO11: "North Yorkshire", // Scarborough
  YO62: "North Yorkshire", // York
  // Essex (CO also reaches into Suffolk; CM also reaches into Hertfordshire)
  CO5: "Essex", // Colchester
  CM3: "Essex", // Chelmsford
  // South Yorkshire (DN also covers Lincolnshire; S also covers Derbyshire)
  DN6: "South Yorkshire", // Doncaster
  S36: "South Yorkshire", // Sheffield
  // Nottinghamshire (NG also reaches into Lincolnshire and Derbyshire)
  NG12: "Nottinghamshire", // Nottingham
  // Norfolk (NR also covers Suffolk around Lowestoft and Beccles)
  NR11: "Norfolk", // Norwich
  // Staffordshire (ST7 also reaches into Cheshire around Alsager)
  ST7: "Staffordshire", // Stoke-on-Trent
  // Lancashire (PR also covers Merseyside around Southport)
  PR3: "Lancashire", // Preston
  // Leicestershire (LE also covers Rutland)
  LE9: "Leicestershire", // Leicester
  // Bedfordshire (MK also covers Buckinghamshire around Milton Keynes)
  MK45: "Bedfordshire", // Bedford
};

export const UNMAPPED_COUNTY = "More towns";

export function countyForDistrict(district) {
  if (!district) return null;
  const d = String(district).toUpperCase();
  if (DISTRICT_COUNTIES[d]) return DISTRICT_COUNTIES[d];
  const area = (d.match(/^[A-Z]{1,2}/) || [])[0];
  return (area && AREA_COUNTIES[area]) || null;
}
