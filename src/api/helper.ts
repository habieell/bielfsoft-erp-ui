export const buildQuery = (params: Record<string, any>) => {
  const q = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value) q.append(key, value);
  });

  const qs = q.toString();
  return qs ? `?${qs}` : '';
};
