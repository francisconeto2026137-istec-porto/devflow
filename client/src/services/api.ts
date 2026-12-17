export interface HealthResponse {
  status: string;
  service: string;
}

export async function getApiHealth(): Promise<HealthResponse> {
  const response = await fetch("/api/health");

  if (!response.ok) {
    throw new Error("Não foi possível contactar a API.");
  }

  return response.json() as Promise<HealthResponse>;
}