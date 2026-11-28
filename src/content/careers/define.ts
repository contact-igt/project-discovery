import { careerProfileSchema, type CareerProfile } from "@/contracts/career";

type Input = Omit<CareerProfile, "verificationStatus" | "sourceReferences"> & { references?: ReferenceKey[] };

const REFERENCES = {
  ncs: { title: "National Career Service", url: "https://www.ncs.gov.in/" },
  ugc: { title: "University Grants Commission", url: "https://www.ugc.gov.in/" },
  jee: { title: "JEE (Main), National Testing Agency", url: "https://jeemain.nta.nic.in/" },
  neet: { title: "NEET (UG), National Testing Agency", url: "https://neet.nta.nic.in/" },
  nmc: { title: "National Medical Commission", url: "https://www.nmc.org.in/" },
  inc: { title: "Indian Nursing Council", url: "https://www.indiannursingcouncil.org/" },
  pci: { title: "Pharmacy Council of India", url: "https://pci.nic.in/" },
  ncahp: { title: "National Commission for Allied and Healthcare Professions", url: "https://ncahp.abdm.gov.in/" },
  coa: { title: "Council of Architecture", url: "https://www.coa.gov.in/" },
  icai: { title: "Institute of Chartered Accountants of India", url: "https://www.icai.org/" },
  bci: { title: "Bar Council of India", url: "https://www.barcouncilofindia.org/" },
  clat: { title: "Consortium of National Law Universities", url: "https://consortiumofnlus.ac.in/" },
  ncte: { title: "National Council for Teacher Education", url: "https://ncte.gov.in/" },
  nid: { title: "National Institute of Design", url: "https://www.nid.edu/" },
} as const;
export type ReferenceKey = keyof typeof REFERENCES;

/** Every seed profile is provisional until a human reviewer marks it otherwise. */
export function defineCareer({ references = [], ...input }: Input): CareerProfile {
  return careerProfileSchema.parse({
    ...input,
    sourceReferences: (["ncs", ...references] as ReferenceKey[]).map((key) => ({
      ...REFERENCES[key],
      status: "suggested_for_review",
    })),
    verificationStatus: "provisional",
  });
}
