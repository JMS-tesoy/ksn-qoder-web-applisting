import fs from 'node:fs';
import path from 'node:path';

const roots = ['src/pages', 'src/components'];
const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (full.endsWith('.tsx')) files.push(full);
  }
};
roots.forEach(walk);

const replacements = [
  // Remove dark variants entirely; dark is derived from tokens.
  [/dark:[^\s"'\u0060]+/g, ''],

  // Controls / effects
  [/backdrop-blur(?:-(?:sm|md|lg|xl|2xl|3xl))?\b/g, ''],
  [/\bshadow-(?:sm|md|lg|xl|2xl|inner|soft|card|lift)\b/g, ''],
  [/animate-fade-up/g, 'animate-fade-in'],
  [/animate-scale-in/g, 'animate-fade-in'],
  [/\banimate-shimmer\b/g, ''],
  [/\btransition-all\b/g, 'transition-colors'],
  [/\b(?:hover|group-hover|active):-?translate-[xy]-(?:0\.5|1|2|3|4|6|8|full)\b/g, ''],
  [/\b(?:hover|group-hover|active):scale-(?:95|100|105|110|\[[^\]]+\])\b/g, ''],
  [/\bduration-300\b/g, 'duration-tap'],
  [/\bduration-500\b/g, 'duration-sheet'],
  [/\bduration-700\b/g, 'duration-sheet'],
  [/\bease-out\b/g, 'ease-stitch'],

  // Backgrounds (longest first)
  [/bg-canvas\/50\b/g, 'bg-surface-low'],
  [/bg-canvas\/95\b/g, 'bg-surface/95'],
  [/bg-canvas\/90\b/g, 'bg-surface/90'],
  [/bg-canvas\/80\b/g, 'bg-surface/80'],
  [/\bbg-canvas\b/g, 'bg-surface-container'],
  [/bg-white\/95\b/g, 'bg-surface/95'],
  [/bg-white\/90\b/g, 'bg-surface/90'],
  [/bg-white\/80\b/g, 'bg-surface/80'],
  [/bg-white\/70\b/g, 'bg-surface/70'],
  [/\bbg-white\b/g, 'bg-surface-low'],
  [/bg-forest-95[0-9]\b/g, 'bg-deep'],
  [/bg-forest-9[0-9]{2}\b/g, 'bg-deep'],
  [/bg-forest-8[0-9]{2}\b/g, 'bg-deep'],
  [/bg-forest\/\[0\.0[0-9]+\]/g, 'bg-primary-container'],
  [/bg-forest\/(?:5|10|15|20)\b/g, 'bg-primary-container'],
  [/\bbg-forest\b/g, 'bg-primary'],
  [/bg-ink\/\[0\.0[0-9]+\]/g, 'bg-surface-container'],
  [/bg-ink\/(?:5|10|15|20)\b/g, 'bg-surface-container'],
  [/\bbg-ink\b/g, 'bg-on-surface'],
  [/\bbg-sand\b/g, 'bg-surface-container'],
  [/\bbg-night-(?:card|raised|border)\b/g, 'bg-surface'],
  [/\bbg-night\b/g, 'bg-surface'],
  [/bg-sun\/\[0\.0[0-9]+\]/g, 'bg-secondary-container'],
  [/bg-sun\/(?:5|10|15)\b/g, 'bg-secondary-container'],
  [/\bbg-sun\b/g, 'bg-warm-sand'],
  [/bg-clay-dark\b/g, 'bg-tertiary'],
  [/bg-clay\/\[0\.0[0-9]+\]/g, 'bg-secondary-container'],
  [/bg-clay\/(?:5|10|15)\b/g, 'bg-secondary-container'],
  [/\bbg-clay\b/g, 'bg-secondary'],
  [/\bbg-sage\b/g, 'bg-primary-container'],
  [/\bbg-moss\b/g, 'bg-outline'],
  [/\bbg-ochre\b/g, 'bg-secondary'],

  // Text
  [/text-canvas\/(60|70|75|80|85)\b/g, 'text-white/$1'],
  [/\btext-canvas\b/g, 'text-white'],
  [/\btext-ink\/(50|60|65|70|75|80)\b/g, 'text-on-surface-variant'],
  [/\btext-ink\/20\b/g, 'text-outline'],
  [/\btext-ink\b/g, 'text-on-surface'],
  [/\btext-forest-7[0-9]{2}\b/g, 'text-primary'],
  [/\btext-forest-6[0-9]{2}\b/g, 'text-primary'],
  [/\btext-forest\b/g, 'text-primary'],
  [/\btext-moss\b/g, 'text-on-surface-variant'],
  [/\btext-sage\b/g, 'text-primary-container'],
  [/\btext-clay-dark\b/g, 'text-tertiary'],
  [/\btext-clay\b/g, 'text-secondary'],
  [/\btext-sun\b/g, 'text-warm-sand'],
  [/\btext-ochre\b/g, 'text-secondary'],
  [/\btext-micro\b/g, 'text-label-sm'],
  [/\btext-caption\b/g, 'text-label-md'],
  [/\btext-body-sm\b/g, 'text-body-md'],
  [/\btext-body\b/g, 'text-body-md'],
  [/\btext-sm\b/g, 'text-body-md'],

  // Borders / rings / dividers
  [/border-ink\/\[0\.0[0-9]+\]/g, 'border-outline-variant'],
  [/border-ink\/(?:10|12|15|20)\b/g, 'border-outline-variant'],
  [/\bborder-ink\b/g, 'border-outline'],
  [/border-forest\/\[0\.0[0-9]+\]/g, 'border-primary/30'],
  [/border-forest\/(?:20|25|30)\b/g, 'border-primary/30'],
  [/\bborder-forest\b/g, 'border-primary'],
  [/border-sun\/(?:25|30|40|50)\b/g, 'border-warm-sand/60'],
  [/\bborder-sun\b/g, 'border-warm-sand'],
  [/border-clay\/(?:20|25|30)\b/g, 'border-secondary/40'],
  [/divide-ink\/\[0\.0[0-9]+\]/g, 'divide-outline-variant'],
  [/divide-ink\/(?:5|6|10|15)\b/g, 'divide-outline-variant'],
  [/\bring-forest\b/g, 'ring-primary'],

  // Radii
  [/rounded-\[2(?:\.\d+)?rem\]/g, 'rounded-3xl'],
  [/rounded-\[1\.(?:75|6|5|45|4|3|25|2)rem\]/g, 'rounded-2xl'],
  [/rounded-\[(?:1\.(?:15|1|05|1)|0\.\d+)rem\]/g, 'rounded-xl'],

  // Arbitrary type
  [/\btext-\[2\.(?:2|1|0)rem\]/g, 'text-headline-lg'],
  [/\btext-\[1\.9rem\]/g, 'text-headline-lg'],
  [/\btext-\[1\.(?:65|55)rem\]/g, 'text-headline-md'],
  [/\btext-\[1\.35rem\]/g, 'text-headline-sm'],
  [/\btext-\[19px\]/g, 'text-headline-sm'],
  [/\btext-\[17px\]/g, 'text-title-md'],
  [/\btext-\[15px\]/g, 'text-label-lg'],
  [/\btext-\[13px\]/g, 'text-label-md'],
  [/\btext-\[(?:11|12)px\]/g, 'text-label-sm'],
  [/\btracking-\[-?[0-9.]+em\]/g, ''],
  [/\bleading-\[[0-9.]+\]/g, ''],
];

let changed = 0;
for (const file of files) {
  const original = fs.readFileSync(file, 'utf8');
  let next = original;
  for (const [pattern, value] of replacements) next = next.replace(pattern, value);
  next = next
    .replace(/[ \t]{2,}(?=["'`])/g, ' ')
    .replace(/class(?:Name)?="\s+/g, (m) => m.replace(/\s+$/, ''));
  if (next !== original) {
    fs.writeFileSync(file, next);
    changed += 1;
  }
}
console.log(`Updated ${changed} of ${files.length} files.`);
