async function getMetrics(limit) {
  const response = await fetch("/metrics?limit=" + limit, {
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Falha na coleta");
  return response.json();
}
