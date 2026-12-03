// Generates knowledge/*.md from the site's js/data.js so the assistant always matches the page.
// Usage: node scripts/build_knowledge.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const out = join(here, "..", "knowledge");
mkdirSync(out, { recursive: true });

const ctx = { window: {} };
vm.runInNewContext(readFileSync(join(root, "js", "data.js"), "utf8"), ctx);
const P = ctx.window.PORTFOLIO;
const list = (a) => a.map((x) => `- ${x}`).join("\n");
const certLabel = (c) => `${c.title} (${c.issuer}, ${c.status === "progress" ? "in progress" : c.date})`;

// Overview paragraphs: written between "# Title" and the first "## ", they become <file>#intro chunks.
// They answer list questions ("all his projects / certifications / skills") that need more than top_k detail chunks.
const overview = {
  profile: `Complete summary of everything about ${P.shortName} (${P.name}), ${P.headline}, student at ${P.school}.
Expertise (${P.pillars.length} areas): ${P.pillars.map((p) => p.title).join(", ")}.
Skills: ${P.skills.map((s) => `${s.group}: ${s.items.slice(0, 5).join(", ")}`).join(". ")}.
Personal projects (${P.projects.length}): ${P.projects.map((p) => p.name).join(", ")}.
Team projects and contributions (${P.contributions.length}): ${P.contributions.map((c) => c.name).join(", ")}.
Certifications and courses (${P.certifications.length}): ${P.certifications.map((c) => c.title).join("; ")}.
Open to freelance work, internships, and AI Engineer, Generative AI Engineer and MLOps Engineer roles.`,
  expertise: `All of Yassine's areas of expertise (${P.pillars.length}): ${P.pillars.map((p) => `${p.title}: ${p.claim}`).join(" ")}`,
  projects: `Overview of all of Yassine's personal projects (${P.projects.length} in total): ${P.projects.map((p) => `${p.name} (${p.tags.slice(0, 3).join(", ")})`).join("; ")}. Each project has its own section with details.`,
  contributions: `Overview of all team projects and contributions (${P.contributions.length} in total): ${P.contributions.map((c) => `${c.name} (${c.context})`).join("; ")}. Each one has its own section with details.`,
  certifications: `All of Yassine's certifications and courses (${P.certifications.length} in total):\n${list(P.certifications.map(certLabel))}`,
  skills: `Summary and overview of all of Yassine's skills (${P.skills.length} skill groups: ${P.skills.map((s) => s.group).join(", ")}). Complete skill list: ${P.skills.map((s) => `${s.group}: ${s.items.join(", ")}`).join(". ")}.`,
};

const profile = `# Profile

${overview.profile}

## Who is Yassine
${P.name} (goes by ${P.shortName}) is ${P.headline}. Based in ${P.location}. Studies at ${P.school}.
${P.bio.join("\n")}

## Education
Where Yassine studies: he is a student at ${P.school}, an engineering school in Tunis, Tunisia. Alongside his degree he earned certifications from NVIDIA, DataCamp and Udemy.

## Roles he is looking for
He is open to freelance work, internships, and AI Engineer, Generative AI Engineer and MLOps Engineer roles.

## Contact and hiring
To hire or contact Yassine use LinkedIn (${P.links.linkedin}) or GitHub (${P.links.github})${P.links.email ? `, or email ${P.links.email}` : ""}${P.links.upwork ? `, or Upwork ${P.links.upwork}` : ""}. The contact section at the bottom of the portfolio has all links.
`;

const pillars = `# Expertise\n\n${overview.expertise}\n\n` + P.pillars.map((p) => `## ${p.title}
${p.claim}
Evidence:
${list(p.evidence)}
Tools: ${p.tools.join(", ")}.
`).join("\n");

const projects = `# Projects\n\n${overview.projects}\n\n` + P.projects.map((p) => `## ${p.name}
${p.summary}
Tech stack: ${p.tags.join(", ")}.
Repository: ${p.repo}
`).join("\n");

const contributions = `# Team work and contributions\n\n${overview.contributions}\n\n` + P.contributions.map((c) => `## ${c.name}
Context: ${c.context}.
${c.summary}
Tech: ${c.tags.join(", ")}. Repository: ${c.repo}
`).join("\n");

const groups = { genai: "Generative AI", ai: "AI and deep learning", mlops: "MLOps", azure: "Microsoft Azure", data: "Data analysis" };
const certs = `# Certifications\n\n${overview.certifications}\n\n` + Object.entries(groups).map(([k, label]) => {
  const items = P.certifications.filter((c) => c.pillar === k);
  if (!items.length) return "";
  return `## ${label} certifications
${list(items.map((c) => `${c.title}, issued by ${c.issuer} (${c.status === "progress" ? "in progress" : c.date})${c.detail ? `. Courses: ${c.detail}` : ""}`))}
`;
}).join("\n") + `
## NVIDIA certificates
Yassine completed three NVIDIA Deep Learning Institute (DLI) courses: ${P.certifications.filter((c) => c.issuer.includes("NVIDIA")).map((c) => c.title).join("; ")}.

## Learning path
${list(P.timeline.map((t) => `${t.when}: ${t.what}. ${t.note}`))}
`;

const skills = `# Skills\n\n${overview.skills}\n\n` + P.skills.map((s) => `## ${s.group} skills\n${s.items.join(", ")}.\n`).join("\n");

for (const [name, body] of Object.entries({ profile, expertise: pillars, projects, contributions, certifications: certs, skills })) {
  writeFileSync(join(out, `${name}.md`), body.trim() + "\n");
}
console.log("knowledge base written to", out);
