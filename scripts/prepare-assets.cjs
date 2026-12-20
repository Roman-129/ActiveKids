const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const root = path.join(__dirname, '..');
const output = path.join(root, 'public', 'media');

async function prepare() {
  const files = (await fs.readdir(path.join(root, 'photos'))).filter((file) => /\.jpg$/i.test(file)).sort();
  const manifest = {};
  await fs.mkdir(output, { recursive: true });

  for (const file of files) {
    const basename = path.parse(file).name;
    const image = sharp(path.join(root, 'photos', file)).autoOrient();
    const full = await image.clone().resize({ width: 1280, withoutEnlargement: true })
      .webp({ quality: 82 }).toFile(path.join(output, basename + '.webp'));
    const small = await image.clone().resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 78 }).toFile(path.join(output, `${basename}-480.webp`));
    await image.clone().resize(1200, 630, { fit: 'cover', position: 'attention' })
      .jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(output, `${basename}-og.jpg`));
    manifest[`photos/${file}`] = { slug: basename, width: full.width, height: full.height, small: small.width };
  }
  await fs.writeFile(path.join(root, 'lib', 'image-sizes.json'), JSON.stringify(manifest, null, 2) + '\n');
}

prepare().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
