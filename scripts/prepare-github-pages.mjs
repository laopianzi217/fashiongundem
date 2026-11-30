import fs from 'node:fs';
import path from 'node:path';

const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] || process.argv[2];
if (!repoName || !/^[A-Za-z0-9_.-]+$/.test(repoName)) {
  throw new Error('Could not determine a valid GitHub repository name.');
}

const dist = path.resolve('dist');
const prefix = `/${repoName}`;
const githubPagesOrigin = `https://laopianzi217.github.io/${repoName}`;
const cloudflareOrigin = 'https://turkiye-yasam.pages.dev';
const textExtensions = new Set(['.html', '.xml', '.txt', '.css', '.js', '.json', '.webmanifest']);

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(file);
      continue;
    }
    if (!textExtensions.has(path.extname(entry.name).toLowerCase())) continue;
    let content = fs.readFileSync(file, 'utf8');
    content = content.replaceAll(cloudflareOrigin, githubPagesOrigin);
    if (path.extname(entry.name).toLowerCase() === '.html') {
      content = content.replace(
        /(\b(?:href|src|action|poster|data-src)=["'])(\/(?!\/)[^"']*)/gi,
        (match, attribute, value) => {
          if (value === prefix || value.startsWith(prefix + '/')) return match;
          return attribute + prefix + (value === '/' ? '/' : value);
        }
      );
    }
    fs.writeFileSync(file, content);
  }
}

if (!fs.existsSync(dist)) throw new Error('Astro output directory "dist" was not found.');
walk(dist);
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
console.log(`Prepared GitHub Pages paths for ${repoName} (${prefix}/).`);
