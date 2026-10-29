import { z } from "zod";

export const ParamRepoSlug = z
  .string()
  .describe(
    "The slug of the repository in drone. Combination of owner/org and repository name seperated by '/', i.e. owner/repo"
  )
  .regex(/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/);

export const ParamBuildNumber = z
  .number()
  .describe(
    "The drone CI build number. Drone build links are of the format {host}/{owner}/{repo}/{build_number}. The build number is the last part of the link."
  )
  .gt(0);

export const ParamStageNumber = z
  .number()
  .describe(
    "The build stage number. Indicated by the field 'number' on a stage in response from the drone_build_info tool"
  )
  .gt(0);

export const ParamStepId = z
  .number()
  .describe(
    "The build step number. Indicated by the field 'number' on a step in response from the drone_build_info tool"
  )
  .gt(0);

export const ParamBranch = z
  .string()
  .optional()
  .describe("Filter builds by branch name (e.g. 'main', 'master')");

export const ParamTag = z
  .string()
  .optional()
  .describe("Filter builds by tag name (e.g. '1.2.0'). Cannot be combined with branch");

export const ParamBuildStatus = z
  .enum(["success", "failure", "error", "killed", "running", "pending", "blocked", "skipped", "declined", "waiting_on_dependencies"])
  .optional()
  .describe(
    "Filter builds by status. Drone cannot filter by status, so the tool scans the most recent builds (up to 500) and reports how many it scanned"
  );

export const ParamLimit = z
  .number()
  .int()
  .gt(0)
  .max(100)
  .optional()
  .describe("Page size: number of builds to return, 1-100 (default 25)");

export const ParamPage = z
  .number()
  .int()
  .gt(0)
  .optional()
  .describe("Page number, starts at 1. Pages are `limit` builds long; with `status`, pages of matching builds");
