export function appPath(baseURL: string, path: string) {
  const base = baseURL.endsWith('/') ? baseURL : `${baseURL}/`
  return `${base}${path.replace(/^\/+/, '')}`
}
