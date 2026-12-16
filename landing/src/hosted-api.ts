const hostedApi = import.meta.env.VITE_TACIVORA_EDGE_URL as string | undefined;

export function hostedApiRequest(path: string) {
  if (!hostedApi) {
    return { url: '/api' + path, credentials: 'same-origin' as const };
  }
  const url = new URL(hostedApi + '/api' + path);
  url.searchParams.set('forceFunctionRegion', 'eu-west-3');
  return { url, credentials: 'omit' as const, redirect: 'error' as const };
}
