import {
  ParamRepoSlug,
  ParamBuildNumber,
  ParamStageNumber,
  ParamStepId,
  ParamBranch,
  ParamTag,
  ParamBuildStatus,
  ParamLimit,
  ParamPage,
} from "./schema";

export const TOOL_DEFINITIONS = [
  {
    name: "drone_build_info" as const,
    description: [
      "Look up information about a build on ${DRONE_SERVER_URL}. This includes the current status, stages and steps",
      "",
      "Use this tool when you need to:",
      "- Know the status of the build",
      "- Find information of the pipelines and steps and its status in the build",
    ].join("\n"),
    paramsSchema: {
      repoSlug: ParamRepoSlug,
      buildNumber: ParamBuildNumber,
    },
  },
  {
    name: "drone_build_list" as const,
    description: [
      "List recent builds for a repository on ${DRONE_SERVER_URL}.",
      "",
      "Use this tool when you need to:",
      "- Get a list of recent builds for a repository",
      "- Find the last successful (or failed) build",
      "- Check build history filtered by branch, tag or status",
      "",
      "Builds come newest first, `limit` per page (max 100); use `page` for older ones.",
    ].join("\n"),
    paramsSchema: {
      repoSlug: ParamRepoSlug,
      branch: ParamBranch,
      tag: ParamTag,
      status: ParamBuildStatus,
      limit: ParamLimit,
      page: ParamPage,
    },
  },
  {
    name: "drone_build_logs" as const,
    description: [
      "Look up logs for a drone CI build step",
      "",
      "Use this tool when you need to:",
      "- Find logs for a build step. Reveals commands run and its outputs",
    ].join("\n"),
    paramsSchema: {
      repoSlug: ParamRepoSlug,
      buildNumber: ParamBuildNumber,
      stageNumber: ParamStageNumber,
      stepId: ParamStepId,
    },
  },
];
