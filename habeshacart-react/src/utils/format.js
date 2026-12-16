export function formatETB(amount) {
  const num = Number(amount) || 0;
  return `${num.toLocaleString('en-US')} ETB`;
}

export function resolveAssetUrl(path = '') {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('/')) {
    return path;
  }
  const base = import.meta.env.BASE_URL || '/';
  const clean = path.replace(/^\.\//, '');
  return `${base}${clean}`;
}
