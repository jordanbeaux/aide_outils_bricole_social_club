import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDirectory = path.join(projectRoot, "data", "machines");
const templateDirectory = path.join(projectRoot, "templates");
const outputDirectory = path.join(projectRoot, "dist");

function assertString(value, field, { required = false } = {}) {
  if (typeof value !== "string") {
    throw new Error(`${field} must be a string`);
  }
  if (required && !value.trim()) {
    throw new Error(`${field} is required`);
  }
}

function assertStringArray(value, field) {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string" || !entry.trim())) {
    throw new Error(`${field} must be an array of strings`);
  }
}

function assertObject(value, field) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${field} must be an object`);
  }
}

function validateMachine(machine, sourceName) {
  assertObject(machine, sourceName);
  const label = `${sourceName}:`;
  assertString(machine.slug, `${label} slug`, { required: true });
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(machine.slug)) {
    throw new Error(`${label} slug must contain lowercase letters, digits and hyphens only`);
  }
  assertString(machine.name, `${label} name`, { required: true });
  assertString(machine.brand, `${label} brand`);
  assertString(machine.model, `${label} model`);
  assertString(machine.summary, `${label} summary`);
  assertString(machine.manualUrl, `${label} manualUrl`);

  assertObject(machine.photo, `${label} photo`);
  assertString(machine.photo.src, `${label} photo.src`);
  assertString(machine.photo.alt, `${label} photo.alt`);
  if (machine.photo.src) {
    const imagePath = machine.photo.src.replaceAll("\\", "/");
    if (!imagePath.startsWith("assets/") || imagePath.split("/").includes("..")) {
      throw new Error(`${label} photo.src must point to a file inside assets/`);
    }
    if (!machine.photo.alt.trim()) {
      throw new Error(`${label} photo.alt is required when a photo is provided`);
    }
  }

  assertObject(machine.uses, `${label} uses`);
  assertString(machine.uses.description, `${label} uses.description`);
  assertStringArray(machine.uses.examples, `${label} uses.examples`);
  assertObject(machine.limits, `${label} limits`);
  assertStringArray(machine.limits.cannotDo, `${label} limits.cannotDo`);
  assertStringArray(machine.beforeStart, `${label} beforeStart`);
  assertStringArray(machine.operationSteps, `${label} operationSteps`);
  assertStringArray(machine.ppe, `${label} ppe`);

  if (!Array.isArray(machine.practicalGuides)) {
    throw new Error(`${label} practicalGuides must be an array`);
  }
  machine.practicalGuides.forEach((guide, index) => {
    const guideLabel = `${label} practicalGuides[${index}]`;
    assertObject(guide, guideLabel);
    assertString(guide.title, `${guideLabel}.title`, { required: true });
    for (const field of ["preparation", "precautions", "steps", "checks"]) {
      assertStringArray(guide[field], `${guideLabel}.${field}`);
    }
  });

  if (machine.manualUrl) {
    let url;
    try {
      url = new URL(machine.manualUrl);
    } catch {
      throw new Error(`${label} manualUrl must be an absolute HTTP(S) URL`);
    }
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error(`${label} manualUrl must use HTTP or HTTPS`);
    }
  }

  return machine;
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function text(value) {
  return escapeHtml(value.trim()).replace(/\r?\n/g, "<br>");
}

function paragraph(value, placeholder) {
  return value.trim()
    ? `<p>${text(value)}</p>`
    : `<p class="placeholder">${escapeHtml(placeholder)}</p>`;
}

function list(values, placeholder, ordered = false) {
  if (values.length === 0) {
    return `<p class="placeholder">${escapeHtml(placeholder)}</p>`;
  }
  const tag = ordered ? "ol" : "ul";
  return `<${tag}>${values.map((value) => `<li>${text(value)}</li>`).join("")}</${tag}>`;
}

function details(title, body) {
  return `<details class="info-section"><summary>${escapeHtml(title)}</summary><div class="section-body">${body}</div></details>`;
}

function missingRequiredContent(machine) {
  const required = [
    ["marque", machine.brand],
    ["modèle", machine.model],
    ["photo", machine.photo.src],
    ["résumé", machine.summary],
    ["description des usages", machine.uses.description],
    ["exemples d’utilisation", machine.uses.examples],
    ["limites d’utilisation", machine.limits.cannotDo],
    ["vérifications avant utilisation", machine.beforeStart],
    ["étapes d’utilisation", machine.operationSteps],
    ["EPI", machine.ppe],
  ];
  const missing = required
    .filter(([, value]) => Array.isArray(value) ? value.length === 0 : !value.trim())
    .map(([label]) => label);
  const guideFields = [
    ["preparation", "préparation"],
    ["precautions", "précautions"],
    ["steps", "étapes"],
    ["checks", "vérifications"],
  ];
  for (const guide of machine.practicalGuides) {
    for (const [field, label] of guideFields) {
      if (guide[field].length === 0) missing.push(`${guide.title} : ${label}`);
    }
  }
  return missing;
}

function renderMachineSections(machine) {
  const examples = machine.uses.examples.length
    ? `<h3>Exemples</h3>${list(machine.uses.examples, "")}`
    : `<p class="placeholder">Exemples adaptés à ce modèle à renseigner.</p>`;
  const limits = list(machine.limits.cannotDo, "À compléter à partir de la notice du modèle exact.");
  const guides = machine.practicalGuides.length
    ? machine.practicalGuides.map((guide) => `
      <article class="guide">
        <h3>${escapeHtml(guide.title)}</h3>
        <h4>Préparation</h4>${list(guide.preparation, "À préciser pour ce geste.")}
        <h4>Précautions</h4>${list(guide.precautions, "À préciser pour ce geste.")}
        <h4>Étapes</h4>${list(guide.steps, "À documenter d’après la notice.", true)}
        <h4>Vérifications avant réutilisation</h4>${list(guide.checks, "À préciser pour ce geste.")}
      </article>`).join("")
    : `<p class="placeholder">Aucun geste pratique n’est renseigné. Ajouter ceux qui sont utiles à cette machine, à partir de sa notice.</p>`;
  const manual = machine.manualUrl
    ? `<p><a href="${escapeHtml(machine.manualUrl)}" target="_blank" rel="noopener noreferrer">Consulter la notice du fabricant <span aria-hidden="true">↗</span></a></p>`
    : `<p class="placeholder">Lien vers la notice fabricant à ajouter s’il est disponible pour le modèle exact.</p>`;

  return [
    details("À quoi sert cette machine ?", `${paragraph(machine.uses.description, "À compléter avec une description adaptée au modèle exact.")}${examples}`),
    details("Limites d’utilisation", limits),
    details("Avant de commencer", list(machine.beforeStart, "Vérifications propres à la machine à renseigner.")),
    details("Comment l’utiliser ?", list(machine.operationSteps, "Étapes à documenter d’après la notice du modèle exact.", true)),
    details("EPI nécessaires", list(machine.ppe, "Équipements à préciser pour le modèle et l’opération concernés, selon la notice et les consignes de l’atelier.")),
    details("Petits gestes pratiques", guides),
    details("Notice complète", manual),
  ].join("\n");
}

function replaceTokens(template, values, sourceName) {
  const result = template.replace(/\{\{([A-Z_]+)\}\}/g, (token, key) => {
    if (!(key in values)) {
      throw new Error(`${sourceName}: no value supplied for ${token}`);
    }
    return values[key];
  });
  if (/\{\{[A-Z_]+\}\}/.test(result)) {
    throw new Error(`${sourceName}: unexpanded template token`);
  }
  return result;
}

function renderCard(machine, index) {
  const missing = missingRequiredContent(machine);
  const status = missing.length ? "Contenu à compléter" : "Contenu renseigné";
  const statusClass = missing.length ? "" : " is-complete";
  return `<a class="machine-card" href="machines/${machine.slug}/">
    <span class="machine-number">${String(index + 1).padStart(2, "0")}</span>
    <span class="machine-card-body">
      <span class="machine-name">${escapeHtml(machine.name)}</span>
      <span class="machine-status${statusClass}">${status}</span>
    </span>
    <span class="card-arrow" aria-hidden="true">↗</span>
  </a>`;
}

function renderMachinePage(template, machine, index) {
  const missing = missingRequiredContent(machine);
  const draftBanner = missing.length
    ? `<div class="draft-banner" role="status">
        <span aria-hidden="true">!</span>
        <div><strong>Fiche à compléter</strong><p>Informations manquantes : ${escapeHtml(missing.join(", "))}. Ne pas utiliser cette page comme mode d’emploi avant complétion et relecture par une personne connaissant la machine.</p></div>
      </div>`
    : "";
  const photo = machine.photo.src
    ? `<figure class="machine-photo"><img src="../../${escapeHtml(machine.photo.src)}" alt="${escapeHtml(machine.photo.alt)}"></figure>`
    : `<div class="empty-photo">Photo de la machine à ajouter</div>`;
  const summary = paragraph(machine.summary, "Description courte à compléter pour cette machine.");
  return replaceTokens(template, {
    META_DESCRIPTION: escapeHtml(`Fiche pratique de ${machine.name} — atelier associatif.`),
    PAGE_TITLE: escapeHtml(`${machine.name} — Fiches machines`),
    MACHINE_NAME: escapeHtml(machine.name),
    MACHINE_NUMBER: String(index + 1).padStart(2, "0"),
    MACHINE_SUMMARY: summary,
    DRAFT_BANNER: draftBanner,
    MACHINE_SECTIONS: renderMachineSections(machine),
    MACHINE_PHOTO: photo,
    MACHINE_BRAND: escapeHtml(machine.brand || "À compléter"),
    MACHINE_MODEL: escapeHtml(machine.model || "À compléter"),
    MACHINE_SLUG: machine.slug,
  }, `${machine.slug} template`);
}

async function loadMachines() {
  const files = (await readdir(dataDirectory)).filter((name) => name.endsWith(".json")).sort();
  if (files.length === 0) {
    throw new Error(`No machine JSON files found in ${dataDirectory}`);
  }
  const machines = [];
  for (const file of files) {
    const sourcePath = path.join(dataDirectory, file);
    let machine;
    try {
      machine = JSON.parse(await readFile(sourcePath, "utf8"));
    } catch (error) {
      throw new Error(`Cannot read ${file}: ${error.message}`);
    }
    machines.push(validateMachine(machine, file));
  }
  const slugs = new Set();
  for (const machine of machines) {
    if (slugs.has(machine.slug)) {
      throw new Error(`Duplicate machine slug: ${machine.slug}`);
    }
    slugs.add(machine.slug);
  }
  return machines;
}

async function ensurePhotoExists(machine) {
  if (!machine.photo.src) return;
  const imagePath = path.resolve(projectRoot, machine.photo.src);
  const assetsRoot = path.resolve(projectRoot, "assets") + path.sep;
  if (!imagePath.startsWith(assetsRoot)) {
    throw new Error(`${machine.slug}: photo path must stay inside assets/`);
  }
  try {
    if (!(await stat(imagePath)).isFile()) {
      throw new Error(`${machine.slug}: photo is not a file: ${machine.photo.src}`);
    }
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(`${machine.slug}: photo file not found: ${machine.photo.src}`);
    }
    throw error;
  }
}

async function build() {
  const machines = await loadMachines();
  for (const machine of machines) await ensurePhotoExists(machine);
  const [homeTemplate, machineTemplate] = await Promise.all([
    readFile(path.join(templateDirectory, "index.html"), "utf8"),
    readFile(path.join(templateDirectory, "machine.html"), "utf8"),
  ]);
  const safeOutputDirectory = path.resolve(projectRoot, "dist");
  if (safeOutputDirectory !== outputDirectory || !safeOutputDirectory.startsWith(`${projectRoot}${path.sep}`)) {
    throw new Error("Refusing to clean an output directory outside the project");
  }

  await rm(outputDirectory, { recursive: true, force: true });
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(
    path.join(outputDirectory, "index.html"),
    replaceTokens(homeTemplate, {
      MACHINE_CARDS: machines.map(renderCard).join("\n"),
    }, "home template"),
  );
  await cp(path.join(projectRoot, "styles.css"), path.join(outputDirectory, "styles.css"));
  await cp(path.join(projectRoot, ".nojekyll"), path.join(outputDirectory, ".nojekyll"));
  try {
    await cp(path.join(projectRoot, "assets"), path.join(outputDirectory, "assets"), { recursive: true });
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  for (const [index, machine] of machines.entries()) {
    const machineDirectory = path.join(outputDirectory, "machines", machine.slug);
    await mkdir(machineDirectory, { recursive: true });
    await writeFile(
      path.join(machineDirectory, "index.html"),
      renderMachinePage(machineTemplate, machine, index),
    );
  }
  console.log(`Generated ${machines.length} machine pages in dist/.`);
}

build().catch((error) => {
  console.error(`Build failed: ${error.message}`);
  process.exitCode = 1;
});
