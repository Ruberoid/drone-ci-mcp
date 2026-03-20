import axios from "axios";
import type { AxiosInstance } from "axios";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export class DroneClient {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly _axios: AxiosInstance;

  constructor(url: string, token: string) {
    this.baseUrl = url;
    this.token = token;
    this._axios = axios.create({
      baseURL: this.baseUrl,
      headers: { Authorization: `Bearer ${this.token}` },
      allowAbsoluteUrls: false,
    });
  }

  private async request(
    path: string,
    method = "GET",
    params?: Record<string, string | number>,
  ): Promise<object> {
    try {
      const { data } = await this._axios.request({
        method,
        url: path,
        params,
      });
      return data;
    } catch (error) {
      console.error(error);
      if (axios.isAxiosError(error)) {
        throw new ApiError(error.message, error.response?.status || 500);
      }
      throw error;
    }
  }

  async getBuild(repoSlug: string, buildNumber: number) {
    return await this.request(`api/repos/${repoSlug}/builds/${buildNumber}`);
  }

  async listBuilds(
    repoSlug: string,
    options?: { branch?: string; status?: string; limit?: number; page?: number },
  ) {
    const params: Record<string, string | number> = {};
    if (options?.branch) params.branch = options.branch;
    if (options?.page) params.page = options.page;
    // When filtering by status, fetch more from server to have enough after client-side filtering
    params.limit = options?.status
      ? Math.max((options.limit ?? 25) * 5, 50)
      : (options?.limit ?? 25);
    return await this.request(`api/repos/${repoSlug}/builds`, "GET", params);
  }

  async getStepLogs(
    repoSlug: string,
    buildNumber: number,
    stageNumber: number,
    stepId: number,
  ) {
    return await this.request(
      `api/repos/${repoSlug}/builds/${buildNumber}/logs/${stageNumber}/${stepId}`,
    );
  }
}
