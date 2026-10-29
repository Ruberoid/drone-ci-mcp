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

  // Drone pages with `page` + `per_page` (1..100, anything else falls back to
  // 25) and ignores any status filter.
  async listBuilds(
    repoSlug: string,
    options?: { branch?: string; tag?: string; perPage?: number; page?: number },
  ) {
    const params: Record<string, string | number> = {};
    if (options?.branch) params.branch = options.branch;
    if (options?.tag) params.tag = options.tag;
    if (options?.page) params.page = options.page;
    if (options?.perPage) params.per_page = options.perPage;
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
