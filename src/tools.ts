import yaml from "js-yaml";
import type { ToolHandlers } from "./types";
import { ApiError, DroneClient } from "./droneClient";

function formatDuration(started: number, finished: number): string {
  if (!started || !finished) return "-";
  const secs = finished - started;
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

// A request the tool refuses before calling Drone; its message reaches the user as is.
export class InvalidParamsError extends Error {}

const DEFAULT_PAGE_SIZE = 25;
// Drone's maximum per_page.
const SCAN_PAGE_SIZE = 100;
// How far back a status filter looks; each scanned page is one API request.
const SCAN_MAX_BUILDS = 500;

export const TOOL_HANDLERS = {
  drone_build_list: async (context, { repoSlug, branch, tag, status, limit, page }) => {
    // Drone silently prefers branch over tag; refuse rather than drop the tag.
    if (branch && tag) throw new InvalidParamsError("Use either branch or tag, not both");
    const droneClient = new DroneClient(context.serverUrl, context.accessToken);
    const pageSize = limit ?? DEFAULT_PAGE_SIZE;
    const pageNumber = page ?? 1;
    try {
      let builds: Array<any>;
      let scanNote = "";
      if (!status) {
        builds = (await droneClient.listBuilds(repoSlug, {
          branch,
          tag,
          perPage: pageSize,
          page: pageNumber,
        })) as Array<any>;
      } else {
        // Status is filtered here, so `page` counts pages of matching builds.
        const skip = (pageNumber - 1) * pageSize;
        const matches: Array<any> = [];
        let scanned = 0;
        let oldest: number | undefined;
        let exhausted = false;
        for (let p = 1; scanned < SCAN_MAX_BUILDS && matches.length < skip + pageSize; p++) {
          const chunk = (await droneClient.listBuilds(repoSlug, {
            branch,
          tag,
            perPage: SCAN_PAGE_SIZE,
            page: p,
          })) as Array<any>;
          scanned += chunk.length;
          if (chunk.length) oldest = chunk[chunk.length - 1].number;
          matches.push(...chunk.filter((b) => b.status === status));
          if (chunk.length < SCAN_PAGE_SIZE) {
            exhausted = true;
            break;
          }
        }
        builds = matches.slice(skip, skip + pageSize);
        const range = exhausted
          ? `all ${scanned} builds`
          : `the ${scanned} most recent builds (back to #${oldest})`;
        scanNote = `\nStatus is filtered by this tool, not by Drone: scanned ${range}.\n`;
      }

      if (builds.length === 0) {
        return `# Builds in **${repoSlug}**\n\nNo builds found.\n${scanNote}`;
      }

      const filters: string[] = [];
      if (branch) filters.push(`branch: \`${branch}\``);
      if (tag) filters.push(`tag: \`${tag}\``);
      if (status) filters.push(`status: \`${status}\``);
      const filterLine = filters.length ? `\nFilters: ${filters.join(", ")}\n` : "\n";

      const header = `# Builds in **${repoSlug}**\n${filterLine}\n`;
      const tableHeader = "| # | Status | Event | Ref | Message | Author | Duration |\n|---|--------|-------|-----|---------|--------|----------|\n";
      const rows = builds.map((b) => {
        const msg = (b.message ?? "").replace(/\n.*/s, "").slice(0, 60);
        const duration = formatDuration(b.started, b.finished);
        const ref = b.target || b.ref || "-";
        const author = b.author_login || b.sender || "-";
        return `| ${b.number} | ${b.status} | ${b.event} | ${ref} | ${msg} | ${author} | ${duration} |`;
      });

      return header + tableHeader + rows.join("\n") + "\n" + scanNote;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        throw new ApiError(
          "Request failed with status code 404, this could indicate that the reposlug is invalid." +
            " Drone build links are of the format {host}/{owner}/{repo}/{build_number}." +
            " The reposlug is of the format {owner}/{repo}.",
          404
        );
      }
      throw error;
    }
  },
  drone_build_info: async (context, { repoSlug, buildNumber }) => {
    let output = `# Build **${buildNumber}** in **${repoSlug}**\n\n`;
    const droneClient = new DroneClient(context.serverUrl, context.accessToken);
    try {
      const buildInfo = await droneClient.getBuild(repoSlug, buildNumber);
      return output + "```yaml\n" + yaml.dump(buildInfo) + "\n```";
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        throw new ApiError(
          "Request failed with status code 404, this could indicate that the reposlug or build number is invalid." +
            " Drone build links are of the format {host}/{owner}/{repo}/{build_number}." +
            " The input for tool is of the format {owner}/{repo}/{build_number}.",
          404
        );
      }
      throw error;
    }
  },
  drone_build_logs: async (
    context,
    { repoSlug, buildNumber, stageNumber, stepId }
  ) => {
    const droneClient = new DroneClient(context.serverUrl, context.accessToken);
    try {
      const logs = await droneClient.getStepLogs(
        repoSlug,
        buildNumber,
        stageNumber,
        stepId
      );
      let output = `# Logs for step ${stepId} in ${stageNumber} stage of **${buildNumber}** build in **${repoSlug}** repository\n\n`;
      const formattedLogs = (<Array<any>>logs).map((line) => line.out);
      return output + "```shell\n" + formattedLogs + "\n```";
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        throw new ApiError(
          "Request failed with status code 404, this could indicate that one of reposlug, buildNumber, stageNumber or stepNumber is invalid." +
            " Build number is indicated by 'number' on the build in response from the drone_build_info tool." +
            " Stage number is indicated by 'number' on the stage in response from the drone_build_info tool." +
            " Step number is indicated by 'number' on the step in response from the drone_build_info tool.",
          404
        );
      }
      throw error;
    }
  },
} satisfies ToolHandlers;
