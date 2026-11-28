import { resourceSchema, type LearningResource } from "@/contracts/career";

/**
 * Approved resource list. Roadmaps may only link to these entries; AI output
 * can pick ids but can never introduce a URL.
 * `linkCheckedOn` records that the address responded on that date. The content
 * itself has NOT been independently reviewed.
 */
const CHECKED = "2026-11-28";
const r = (id: string, title: string, provider: string, url: string, linkCheckedOn: string | null = CHECKED): LearningResource =>
  resourceSchema.parse({ id, title, provider, url, linkCheckedOn });

export const RESOURCES: LearningResource[] = [
  r("ncert", "NCERT textbooks", "NCERT", "https://ncert.nic.in/textbook.php"),
  r("khan", "Khan Academy lessons", "Khan Academy", "https://www.khanacademy.org/"),
  r("scratch", "Scratch block coding", "Scratch Foundation", "https://scratch.mit.edu/"),
  r("python", "The Python tutorial", "Python Software Foundation", "https://docs.python.org/3/tutorial/"),
  r("fcc", "freeCodeCamp courses", "freeCodeCamp", "https://www.freecodecamp.org/"),
  r("mdn", "Learn web development", "MDN", "https://developer.mozilla.org/en-US/docs/Learn_web_development"),
  r("cs50", "CS50 introduction to computer science", "Harvard University", "https://cs50.harvard.edu/x/"),
  r("kaggle", "Kaggle Learn short courses", "Kaggle", "https://www.kaggle.com/learn"),
  r("owasp", "OWASP Top Ten (advanced reading)", "OWASP", "https://owasp.org/www-project-top-ten/"),
  r("arduino", "Arduino documentation", "Arduino", "https://docs.arduino.cc/"),
  r("tinkercad", "Tinkercad 3D design and circuits", "Autodesk", "https://www.tinkercad.com/"),
  r("phet", "PhET science simulations", "University of Colorado Boulder", "https://phet.colorado.edu/"),
  r("figma", "Figma help and learning", "Figma", "https://help.figma.com/"),
  r("inkscape", "Inkscape tutorials", "Inkscape", "https://inkscape.org/learn/"),
  r("blender", "Blender tutorials", "Blender Foundation", "https://www.blender.org/support/tutorials/", null),
  r("skillshop", "Skillshop training", "Google", "https://skillshop.withgoogle.com/"),
  r("mslearn", "Microsoft Learn training", "Microsoft", "https://learn.microsoft.com/en-us/training/"),
  r("startupindia", "Startup India portal", "Government of India", "https://www.startupindia.gov.in/"),
  r("swayam", "SWAYAM online courses", "Government of India", "https://swayam.gov.in/"),
  r("nptel", "NPTEL courses (advanced)", "NPTEL", "https://nptel.ac.in/"),
  r("ncs", "National Career Service", "Government of India", "https://www.ncs.gov.in/"),
  r("skillindia", "Skill India Digital Hub", "Government of India", "https://www.skillindiadigital.gov.in/"),
];

export const RESOURCE_BY_ID = new Map(RESOURCES.map((x) => [x.id, x]));
